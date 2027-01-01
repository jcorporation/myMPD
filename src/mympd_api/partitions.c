/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD partitions API
 */

#include "compile_time.h"
#include "src/mympd_api/partitions.h"

#include "src/config/mympd_state.h"
#include "src/config/partition_state.h"
#include "src/lib/api/api.h"
#include "src/lib/filehandler.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_array.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/timer.h"
#include "src/lib/utility.h"
#include "src/mympd_client/connection.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/partitions.h"
#include "src/mympd_client/shortcuts.h"

#include <dirent.h>
#include <errno.h>
#include <string.h>

/**
 * Removes state directories for partitions that are no longer present in MPD.
 * @param mympd_state pointer to central myMPD state
 * @return true on success, else false
 */
bool mympd_api_partition_cleanup(struct t_mympd_state *mympd_state) {
    sds partitions_dir = sdscatfmt(sdsempty(), "%S/%s", mympd_state->config->workdir, DIR_WORK_STATE_PARTITIONS);
    errno = 0;
    DIR *directory = opendir(partitions_dir);
    if (directory == NULL) {
        MYMPD_LOG_ERROR(MPD_PARTITION_DEFAULT, "Error opening partition state directory \"%s\"", partitions_dir);
        MYMPD_LOG_ERRNO(MPD_PARTITION_DEFAULT, errno);
        FREE_SDS(partitions_dir);
        return false;
    }

    bool rc = true;
    struct dirent *entry;
    while (true) {
        errno = 0;
        entry = readdir(directory);
        if (entry == NULL) {
            if (errno != 0) {
                MYMPD_LOG_ERROR(MPD_PARTITION_DEFAULT, "Error reading partition state directory \"%s\"", partitions_dir);
                MYMPD_LOG_ERRNO(MPD_PARTITION_DEFAULT, errno);
                rc = false;
            }
            break;
        }
        if (strcmp(entry->d_name, ".") == 0 || strcmp(entry->d_name, "..") == 0 ||
            partitions_get_by_name(mympd_state, entry->d_name) != NULL)
        {
            continue;
        }
        sds partition_dir = sdscatfmt(sdsempty(), "%S/%s", partitions_dir, entry->d_name);
        if (is_dir(partition_dir, false) == true && clean_rm_directory(partition_dir) == false) {
            rc = false;
        }
        FREE_SDS(partition_dir);
    }
    closedir(directory);
    FREE_SDS(partitions_dir);
    return rc;
}

/**
 * Lists partitions
 * @param mympd_state pointer to central myMPD state
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc request id
 * @param offset offset for paging
 * @param limit limit for paging
 * @return pointer to buffer
 */
sds mympd_api_partition_list(struct t_mympd_state *mympd_state, sds buffer, unsigned request_id, unsigned offset, unsigned limit) {
    enum mympd_cmd_ids cmd_id = MYMPD_API_PARTITION_LIST;
    struct t_partition_state *partition_state = mympd_state->partition_state;
    buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
    buffer = sdscat(buffer, "\"data\":[");
    unsigned total_entities = 0;
    unsigned returned_entities = 0;
    while (partition_state != NULL) {
        if (total_entities >= offset && returned_entities < limit) {
            if (returned_entities > 0) {
                buffer = sdscatlen(buffer, ",", 1);
            }
            buffer = sdscatlen(buffer, "{", 1);
            buffer = tojson_sds(buffer, "name", partition_state->name, true);
            buffer = tojson_sds(buffer, "highlightColor", partition_state->highlight_color, false);
            buffer = sdscatlen(buffer, "}", 1);
            returned_entities++;
        }
        total_entities++;
        partition_state = partition_state->next;
    }

    buffer = sdscatlen(buffer, "],", 2);
    buffer = tojson_uint(buffer, "totalEntities", total_entities, true);
    buffer = tojson_uint(buffer, "returnedEntities", returned_entities, true);
    buffer = tojson_uint(buffer, "offset", offset, true);
    buffer = tojson_uint(buffer, "limit", limit, false);
    buffer = jsonrpc_end(buffer);
    return buffer;
}

/**
 * Creates a new mpd partition
 * @param partition_state pointer to partition state
 * @param partition new partition name
 * @param error pointer to already allocated sds string to append the error message
 * @return true on success, else false
 */
bool mympd_api_partition_new(struct t_partition_state *partition_state, sds partition, sds *error) {
    if (strcmp(partition, MPD_PARTITION_ALL) == 0 ||
        strcmp(partition, MPD_PARTITION_DEFAULT) == 0)
    {
        *error = sdscat(*error, "Partition name is reserved");
        return false;
    }
    mpd_run_newpartition(partition_state->conn, partition);
    return mympd_check_error_and_recover(partition_state, error, "mpd_run_newpartition");
}

/**
 * Moves outputs to the partition
 * @param partition_state pointer to partition state
 * @param outputs array of outputs to move
 * @param error pointer to already allocated sds string to append the error message
 * @return true on success, else false
 */
bool mympd_api_partition_outputs_move(struct t_partition_state *partition_state, struct t_sds_array *outputs, sds *error) {
    for (unsigned i = 0; i < outputs->length; i++) {
        mpd_run_move_output(partition_state->conn, outputs->items[i]);
        bool rc = mympd_check_error_and_recover(partition_state, error, "mpd_run_move_output");
        if (rc == false) {
            return false;
        }
    }
    return true;
}

/**
 * Disconnects and removes a partition.
 * Assigned outputs are moved to the default partition: https://github.com/MusicPlayerDaemon/MPD/discussions/1611
 * @param mympd_state pointer to mympd state
 * @param partition_state pointer to partition state for default partition
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc request id
 * @param partition partition to remove
 * @return pointer to buffer
 */
sds mympd_api_partition_rm(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state, sds buffer, unsigned request_id, sds partition) {
    enum mympd_cmd_ids cmd_id = MYMPD_API_PARTITION_RM;
    if (partition_state->is_default == false) {
        return jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_MPD,
                JSONRPC_SEVERITY_ERROR, "Partitions can only be deleted from default partition");
    }
    if (strcmp(partition, MPD_PARTITION_DEFAULT) == 0) {
        return jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_MPD,
                JSONRPC_SEVERITY_ERROR, "Default partition can not be deleted");
    }
    struct t_partition_state *partition_to_remove = partitions_get_by_name(mympd_state, partition);
    if (partition_to_remove == NULL) {
        buffer = jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_MPD, JSONRPC_SEVERITY_ERROR, "Partition not found");
        return buffer;
    }
    if (partition_to_remove->conn_state != MPD_CONNECTED) {
        buffer = jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_MPD, JSONRPC_SEVERITY_ERROR, "Partition must be connected");
        return buffer;
    }
    //get assigned outputs
    assert_partition_idle_mode(partition_to_remove);
    if (mpd_send_noidle(partition_to_remove->conn) == false) {
#ifdef MYMPD_DEBUG
        partition_to_remove->in_idle = false;
#endif
        mympd_check_error_and_recover_respond(partition_to_remove, &buffer, cmd_id, request_id, "mpd_send_noidle");
        if (partition_to_remove->conn_state == MPD_CONNECTED) {
            mympd_set_mpd_failure(partition_to_remove, "Failure leaving MPD idle mode during partition removal");
        }
        return buffer;
    }
#ifdef MYMPD_DEBUG
    partition_to_remove->in_idle = false;
#endif
    if (mympd_check_error_and_recover_respond(partition_to_remove, &buffer, cmd_id, request_id, "mpd_send_noidle") == false) {
        if (partition_to_remove->conn_state == MPD_CONNECTED) {
            mympd_set_mpd_failure(partition_to_remove, "Failure leaving MPD idle mode during partition removal");
        }
        return buffer;
    }
    struct t_sds_array *outputs = sds_array_new(4);
    bool output_error = false;
    if (mpd_send_outputs(partition_to_remove->conn)) {
        struct mpd_output *output;
        while ((output = mpd_recv_output(partition_to_remove->conn)) != NULL) {
            if (output_error == false &&
                sds_array_push_cstr(outputs, mpd_output_get_name(output)) == false)
            {
                output_error = true;
            }
            mpd_output_free(output);
        }
    }
    if (mympd_check_error_and_recover_respond(partition_to_remove, &buffer, cmd_id, request_id, "mpd_send_outputs") == false) {
        sds_array_free(outputs);
        if (partition_to_remove->conn_state == MPD_CONNECTED) {
            mympd_set_mpd_failure(partition_to_remove, "Failure during partition removal; reconnecting partition");
        }
        return buffer;
    }
    if (output_error == true) {
        sds_array_free(outputs);
        mympd_set_mpd_failure(partition_to_remove, "Could not store partition outputs; reconnecting partition");
        return jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_MPD,
                JSONRPC_SEVERITY_ERROR, "Could not store partition outputs");
    }
    //disconnect partition
    mympd_client_disconnect(partition_to_remove);
    //move outputs
    if (mpd_command_list_begin(partition_state->conn, false)) {
        for (unsigned i = 0; i < outputs->length; i++) {
            if (mpd_send_move_output(partition_state->conn, outputs->items[i]) == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_move_output");
                break;
            }
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    sds_array_free(outputs);
    if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_send_move_output") == false) {
        mympd_timer_set(partition_to_remove->timer_fd_mpd_connect, 0, 5);
        return buffer;
    }
    //wait
    my_msleep(100);
    //delete the partition
    mpd_run_delete_partition(partition_state->conn, partition);
    bool result = false;
    buffer = mympd_respond_with_error_or_ok(partition_state, buffer, cmd_id, request_id, "mpd_run_delete_partition", &result);
    if (result == true) {
        //partition was removed
        partition_to_remove->conn_state = MPD_DISCONNECTED;
        sds dirpath = sdscatfmt(sdsempty(), "%S/%S", partition_state->config->workdir, partition_to_remove->state_dir);
        if (clean_rm_directory(dirpath) == false) {
            MYMPD_LOG_WARN(partition_state->name, "Partition deleted, but failed to remove state directory \"%s\"", dirpath);
            sdsclear(buffer);
            buffer = jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_MPD,
                    JSONRPC_SEVERITY_ERROR, "Partition deleted, but failed to remove state directory");
        }
        FREE_SDS(dirpath);
    }
    else {
        // The partition still exists, so restore its connection after failed deletion.
        mympd_timer_set(partition_to_remove->timer_fd_mpd_connect, 0, 5);
    }
    return buffer;
}
