/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD partitions specific functions
 */

#include "compile_time.h"
#include "src/mympd_client/partitions.h"

#include "src/config/mympd_state.h"
#include "src/config/partition_state.h"
#include "src/lib/last_played.h"
#include "src/lib/log.h"
#include "src/lib/mem.h"
#include "src/lib/sds/sds_array.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/signal.h"
#include "src/lib/timer.h"
#include "src/lib/validate.h"
#include "src/mympd_api/settings/partitions.h"
#include "src/mympd_api/settings/webserver.h"
#include "src/mympd_api/status.h"
#include "src/mympd_api/timer.h"
#include "src/mympd_api/timer_handlers.h"
#include "src/mympd_api/trigger.h"
#include "src/mympd_client/connection.h"
#include "src/mympd_client/database.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/features.h"
#include "src/mympd_client/jukebox.h"

#include <assert.h>
#include <string.h>

// Private definitions

static void partitions_add(struct t_mympd_state *mympd_state, const char *name);
static bool partitions_connect_finish(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state);

// Public functions

/**
 * Connects to MPD and switches to the defined partition
 * @param mympd_state Pointer to mympd_state
 * @param partition_state Pointer to partition state
 * @return true on success, else false
 */
bool partitions_connect(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state) {
    MYMPD_LOG_INFO(partition_state->name, "Creating mpd connection for partition \"%s\"", partition_state->name);
    if (mympd_client_connect(partition_state) == false) {
        return false;
    }
    // we are connected
    if (partition_state->is_default == true) {
        // check version
        if (mpd_connection_cmp_server_version(partition_state->conn, MPD_VERSION_MIN_MAJOR, MPD_VERSION_MIN_MINOR, MPD_VERSION_MIN_PATCH) < 0) {
            MYMPD_LOG_EMERG(partition_state->name, MPD_TOO_OLD_MSG);
            // Signal myMPD to shutdown
            signal_eventfd_request_shutdown();
            return false;
        }
        mympd_client_mpd_features(mympd_state, partition_state);
        if (partition_state->conn_state != MPD_CONNECTED) {
            return false;
        }
        // initiate cache updates
        if (mympd_state->mpd_state->feat.tags == true) {
            time_t db_mtime = mympd_client_get_db_mtime(partition_state);
            if (partition_state->conn_state != MPD_CONNECTED) {
                return false;
            }
            // If album cache is older than the MPD database, update the cache
            if (db_mtime > mympd_state->album_cache.mtime) {
                if (mympd_api_timer_replace(&mympd_state->timer_list, 2, TIMER_ONE_SHOT_REMOVE,
                        timer_handler_by_id, TIMER_ID_CACHES_CREATE, NULL) == false)
                {
                    MYMPD_LOG_WARN(partition_state->name, "Could not schedule album cache update");
                }
                else {
                    MYMPD_LOG_INFO(partition_state->name, "Album cache update scheduled");
                }
            }
            else {
                MYMPD_LOG_INFO(partition_state->name, "Album cache is up-to-date");
            }
        }
        // set timer for smart playlist update
        if (mympd_state->smartpls_interval > 0) {
            MYMPD_LOG_DEBUG(partition_state->name, "Adding timer to update the smart playlists");
            if (mympd_api_timer_replace(&mympd_state->timer_list, TIMER_SMARTPLS_UPDATE_OFFSET, mympd_state->smartpls_interval,
                    timer_handler_by_id, TIMER_ID_SMARTPLS_UPDATE, NULL) == false)
            {
                MYMPD_LOG_WARN(partition_state->name, "Could not schedule smart playlist update");
            }
        }
        // Partition discovery and idle entry are deferred to partitions_connect_default_finish().
    }
    else {
        // change partition
        MYMPD_LOG_INFO(partition_state->name, "Switching to partition \"%s\"", partition_state->name);
        mpd_run_switch_partition(partition_state->conn, partition_state->name);
        if (mympd_check_error_and_recover(partition_state, NULL, "mpd_run_switch_partition") == false) {
            MYMPD_LOG_ERROR(partition_state->name, "Could not switch to partition \"%s\"", partition_state->name);
            mympd_client_disconnect(partition_state);
            return false;
        }
    }

    // update state
    sds buffer = sdsempty();
    buffer = mympd_api_status_get(partition_state, &mympd_state->album_cache, buffer, 0, RESPONSE_TYPE_JSONRPC_RESPONSE);
    FREE_SDS(buffer);
    if (partition_state->conn_state != MPD_CONNECTED) {
        return false;
    }

    // disarm connect timer
    mympd_timer_set(partition_state->timer_fd_mpd_connect, 0, 0);

    // jukebox
    if (partition_state->jukebox.autostart == true &&
        partition_state->jukebox.mode != JUKEBOX_OFF &&
        partition_state->queue_length == 0)
    {
        MYMPD_LOG_INFO(partition_state->name, "MPD queue is empty and jukebox is enabled, starting it");
        jukebox_run(mympd_state, partition_state, &mympd_state->album_cache);
    }
    // Jukebox commands can drop the connection.
    if (partition_state->conn_state != MPD_CONNECTED) {
        return false;
    }

    if (partition_state->is_default == false) {
        // Non-default partitions need no reconciliation, so enter idle immediately.
        return partitions_connect_finish(mympd_state, partition_state);
    }
    return true;
}

/**
 * Completes the connection of the default partition: reconciles the partition list
 * and enters idle mode. partitions_connect() leaves the default partition in command
 * mode, this function must be called afterwards and outside of the poll event batch,
 * because partitions_populate() can free partitions referenced by the poll array.
 * @param mympd_state pointer to central myMPD state
 * @return true on success, else false
 */
bool partitions_connect_default_finish(struct t_mympd_state *mympd_state) {
    struct t_partition_state *default_partition = mympd_state->partition_state;
    // Later events in the poll batch can drop the default connection.
    if (default_partition->conn_state != MPD_CONNECTED) {
        return false;
    }
    // A failed reconciliation is not fatal, it is repeated on the next partition idle event.
    partitions_populate(mympd_state);
    if (default_partition->conn_state != MPD_CONNECTED) {
        return false;
    }
    return partitions_connect_finish(mympd_state, default_partition);
}

/**
 * Get the partition state struct by partition name
 * @param mympd_state pointer to central myMPD state
 * @param name mpd partition name
 * @return pointer to partition_state, NULL if partition is not found
 */
struct t_partition_state *partitions_get_by_name(struct t_mympd_state *mympd_state, const char *name) {
    struct t_partition_state *partition_state = mympd_state->partition_state;
    while (partition_state != NULL) {
        if (strcmp(partition_state->name, name) == 0) {
            return partition_state;
        }
        partition_state = partition_state->next;
    }
    return NULL;
}

/**
 * Removes all but default partition from the list
 * @param mympd_state pointer to central myMPD state
 */
void partitions_list_clear(struct t_mympd_state *mympd_state) {
    assert(mympd_state->partition_state);

    struct t_partition_state *current = mympd_state->partition_state->next;
    while (current != NULL) {
        MYMPD_LOG_INFO(MPD_PARTITION_DEFAULT, "Removing partition \"%s\" from the partition list", current->name);
        struct t_partition_state *next = current->next;
        mympd_partition_state_save(current);
        //free partition state
        partition_state_free(current);
        current = next;
    }
    mympd_state->partition_state->next = NULL;
}

/**
 * Populates the partition list: removes and adds partitions according to mpd
 * The default partition connection must be in command mode.
 * @param mympd_state pointer to t_mympd_state struct
 * @return true on success, else false
 */
bool partitions_populate(struct t_mympd_state *mympd_state) {
    assert(mympd_state->partition_state);
    assert_partition_command_mode(mympd_state->partition_state);

    struct t_sds_array *mpd_partitions = sds_array_new(4);
    bool array_error = false;
    // First add all missing partitions to the list
    if (mpd_send_listpartitions(mympd_state->partition_state->conn)) {
        struct mpd_pair *partition;
        while ((partition = mpd_recv_partition_pair(mympd_state->partition_state->conn)) != NULL) {
            const char *name = partition->value;
            sds partition_name = sdsnew(name);
            bool valid_partition_name = vcb_isfilename(partition_name);
            FREE_SDS(partition_name);
            if (valid_partition_name == false) {
                MYMPD_LOG_WARN(MPD_PARTITION_DEFAULT, "Ignoring MPD partition with invalid name");
                mpd_return_pair(mympd_state->partition_state->conn, partition);
                continue;
            }
            if (sds_array_push_cstr(mpd_partitions, name) == false) {
                array_error = true;
                mpd_return_pair(mympd_state->partition_state->conn, partition);
                break;
            }
            if (partitions_get_by_name(mympd_state, name) == NULL) {
                MYMPD_LOG_INFO(MPD_PARTITION_DEFAULT, "Adding partition \"%s\" to the partition list", name);
                partitions_add(mympd_state, name);
            }
            mpd_return_pair(mympd_state->partition_state->conn, partition);
        }
    }
    if (mympd_check_error_and_recover(mympd_state->partition_state, NULL, "mpd_send_listpartitions") == false) {
        MYMPD_LOG_WARN(mympd_state->partition_state->name, "Partition list reconciliation skipped after MPD error");
        sds_array_free(mpd_partitions);
        return false;
    }
    if (array_error == true) {
        MYMPD_LOG_ERROR(MPD_PARTITION_DEFAULT, "Could not store MPD partition names");
        sds_array_free(mpd_partitions);
        return false;
    }
    // Remove obsolete partitions
    // Skip default partition (first entry)
    bool removed_partition = false;
    struct t_partition_state *current = mympd_state->partition_state->next;
    struct t_partition_state *previous = mympd_state->partition_state;
    for (; current != NULL; previous = current, current = current->next) {
        bool partition_found = false;
        for (unsigned i = 0; i < mpd_partitions->length; i++) {
            if (strcmp(mpd_partitions->items[i], current->name) == 0) {
                partition_found = true;
                break;
            }
        }
        if (partition_found == false) {
            MYMPD_LOG_INFO(MPD_PARTITION_DEFAULT, "Removing partition \"%s\" from the partition list", current->name);
            struct t_partition_state *next = current->next;
            // Remove user timers; partition_state_free() closes the partition's own timers.
            mympd_api_timer_remove_partition(&mympd_state->timer_list, current->name);
            // Remove all triggers that are associated with this partition  from the central trigger list
            mympd_api_trigger_delete_partition(&mympd_state->trigger_list, current->name);
            removed_partition = true;
            // Poll entries reference the partition and its timer fds.
            mympd_state->pfds.repopulate = true;
            // Free partition state
            partition_state_free(current);
            // Partition was removed from mpd
            previous->next = next;
            // Go back to previous node
            current = previous;
        }
    }
    if (removed_partition == true) {
        if (mympd_api_timer_file_save(&mympd_state->timer_list, mympd_state->config->workdir) == false) {
            MYMPD_LOG_ERROR(MPD_PARTITION_DEFAULT, "Could not save timers after partition removal");
        }
        if (mympd_api_trigger_file_save(&mympd_state->trigger_list, mympd_state->config->workdir) == false) {
            MYMPD_LOG_ERROR(MPD_PARTITION_DEFAULT, "Could not save triggers after partition removal");
        }
    }
    sds_array_free(mpd_partitions);
    return true;
}

// Private functions

/**
 * Enters idle and announces a newly connected partition.
 * @param mympd_state pointer to central myMPD state
 * @param partition_state connected partition in command mode
 * @return true on success, else false
 */
static bool partitions_connect_finish(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state) {
    assert_partition_command_mode(partition_state);
    if (mpd_send_idle_mask(partition_state->conn, partition_state->idle_mask) == false) {
        mympd_set_mpd_failure(partition_state, "Failure entering MPD idle mode");
        return false;
    }
#ifdef MYMPD_DEBUG
    partition_state->in_idle = true;
#endif
    send_jsonrpc_event(JSONRPC_EVENT_MPD_CONNECTED, partition_state->name);
    mympd_api_trigger_execute(&mympd_state->trigger_list, TRIGGER_MYMPD_CONNECTED, partition_state->name, NULL);
    return true;
}

/**
 * Adds a partition to the partition list
 * @param mympd_state pointer to t_mympd_state struct
 * @param name partition name
 */
static void partitions_add(struct t_mympd_state *mympd_state, const char *name) {
    assert(mympd_state->partition_state);

    struct t_partition_state *partition_state = mympd_state->partition_state;
    //goto end
    while (partition_state->next != NULL) {
        partition_state = partition_state->next;
    }
    //append new partition struct and set defaults
    //connection will be established through connect timer
    partition_state->next = malloc_assert(sizeof(struct t_partition_state));
    //set default partition state
    partition_state_default(partition_state->next, name, mympd_state->mpd_state, mympd_state->config);
    partition_state->next->repopulate_pfds = &mympd_state->pfds.repopulate;
    //read partition specific state from disc
    mympd_api_settings_statefiles_partition_read(partition_state->next);
    last_played_file_read(partition_state->next);
    jukebox_file_read(partition_state->next);
    //set connect timer
    mympd_timer_set(partition_state->next->timer_fd_mpd_connect, 0, 5);
    *partition_state->next->repopulate_pfds = true;
    //push settings to webserver_queue
    settings_to_webserver(mympd_state);
}
