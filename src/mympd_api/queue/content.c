/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD queue API for playlist content
 */

#include "src/mympd_api/queue/content.h"

#include "src/lib/log.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep"
#include "src/lib/number/int_array.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/shortcuts.h"

/**
 * Removes songs defined by id from the queue
 * @param partition_state pointer to partition state
 * @param song_ids list of song_ids to remove
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_rm_song_ids(struct t_partition_state *partition_state, struct t_int_array *song_ids, sds *error) {
    if (song_ids->length == 0) {
        *error = sdscat(*error, "No MPD queue song ids provided");
        return false;
    }
    if (mpd_command_list_begin(partition_state->conn, false)) {
        for (unsigned i = 0; i < song_ids->length; i++) {
            bool rc = mpd_send_delete_id(partition_state->conn, (unsigned)song_ids->items[i]);
            if (rc == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_delete_id");
                break;
            }
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_delete_id");
}

/**
 * Sets the priority of entries in the queue.
 * The priority has only an effect in random mode.
 * @param partition_state pointer to partition state
 * @param song_ids song ids in the queue
 * @param priority priority to set, max 255
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_prio_set(struct t_partition_state *partition_state, struct t_int_array *song_ids, unsigned priority, sds *error) {
    if (song_ids->length == 0) {
        *error = sdscat(*error, "No MPD queue song ids provided");
        return false;
    }
    if (mpd_command_list_begin(partition_state->conn, false)) {
        for (unsigned i = 0; i < song_ids->length; i++) {
            bool rc = mpd_send_prio_id(partition_state->conn, priority, (unsigned)song_ids->items[i]);
            if (rc == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_prio_id");
                break;
            }
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_prio_id");
}

/**
 * Sets the priority to the highest value of a song in the queue.
 * The priority has only an effect in random mode.
 * @param partition_state pointer to partition state
 * @param song_ids song ids in the queue
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_prio_set_highest(struct t_partition_state *partition_state, struct t_int_array *song_ids, sds *error) {
    if (song_ids->length == 0) {
        *error = sdscat(*error, "No MPD queue song ids provided");
        return false;
    }
    //default prio is 0
    unsigned priority = 1;
    int next_song_id = -1;
    //try to get prio of next song
    struct mpd_status *status = mpd_run_status(partition_state->conn);
    if (status != NULL) {
        next_song_id = mpd_status_get_next_song_id(status);
        mpd_status_free(status);
    }
    if (mympd_check_error_and_recover(partition_state, error, "mpd_run_status") == false) {
        return false;
    }

    if (next_song_id > -1 ) {
        bool rc = mpd_send_get_queue_song_id(partition_state->conn, (unsigned)next_song_id);
        if (rc == true) {
            struct mpd_song *song = mpd_recv_song(partition_state->conn);
            if (song != NULL) {
                priority = mpd_song_get_prio(song);
                priority++;
                mpd_song_free(song);
            }
        }
        if (mympd_check_error_and_recover(partition_state, error, "mpd_send_get_queue_song_id") == false) {
            return false;
        }
    }
    if (priority > MPD_QUEUE_PRIO_MAX) {
        MYMPD_LOG_WARN(partition_state->name, "MPD queue priority limit reached, setting it to max %d", MPD_QUEUE_PRIO_MAX);
        priority = MPD_QUEUE_PRIO_MAX;
    }
    return mympd_api_queue_prio_set(partition_state, song_ids, priority, error);
}

/**
 * Moves song ids to relative position after current song
 * @param partition_state pointer to partition state
 * @param song_ids song ids to move
 * @param to relative position
 * @param whence how to interpret the to parameter
 * @param error pointer to an already allocated sds string for the error message
 * @return bool true on success, else false
 */
bool mympd_api_queue_move_relative(struct t_partition_state *partition_state, struct t_int_array *song_ids, unsigned to, unsigned whence, sds *error) {
    if (song_ids->length == 0) {
        *error = sdscat(*error, "No MPD queue song ids provided");
        return false;
    }
    if (mpd_command_list_begin(partition_state->conn, false)) {
        for (unsigned i = 0; i < song_ids->length; i++) {
            if (mpd_send_move_id_whence(partition_state->conn, (unsigned)song_ids->items[i], to, whence) == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_move_id_whence");
                break;
            }
            to++;
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_move_id_whence");
}
