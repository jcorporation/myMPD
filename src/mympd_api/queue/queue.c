/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD queue API
 */

#include "src/mympd_api/queue/queue.h"

#include "src/lib/json/json_print.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/mympd_api/queue/common.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/queue.h"
#include "src/mympd_client/search.h"
#include "src/mympd_client/shortcuts.h"
#include "src/mympd_client/stickerdb/connection.h"
#include "src/mympd_client/stickerdb/stickerdb.h"
#include "src/mympd_client/tags.h"

#include <limits.h>
#include <string.h>

/**
 * Saves the queue as a playlist
 * @param partition_state
 * @param name pointer to partition state
 * @param mode mpd queue save mode
 * @param error pointer to an already allocated sds string for the error message
 * @return bool true on success, else false
 */
bool mympd_api_queue_save(struct t_partition_state *partition_state, sds name, sds mode, sds *error) {
    if (partition_state->mpd_state->feat.advqueue == true) {
        enum mpd_queue_save_mode save_mode = mpd_parse_queue_save_mode(mode);
        if (save_mode == MPD_QUEUE_SAVE_MODE_UNKNOWN) {
            *error = sdscat(*error, "Unknown queue save mode");
            return false;
        }
        mpd_run_save_queue(partition_state->conn, name, save_mode);
        return mympd_check_error_and_recover(partition_state, error, "mpd_run_save_queue");

    }
    mpd_run_save(partition_state->conn, name);
    return mympd_check_error_and_recover(partition_state, error, "mpd_run_save");
}

/**
 * Crops (removes all but playing song) or clears the queue if no song is playing
 * @param partition_state pointer to partition state
 * @param buffer already allocated sds string to append the response
 * @param cmd_id jsonrpc method
 * @param request_id jsonrpc id
 * @param or_clear if true: clears the queue if there is no current playing or paused song
 * @return pointer to buffer
 */
sds mympd_api_queue_crop(struct t_partition_state *partition_state, sds buffer, enum mympd_cmd_ids cmd_id, unsigned request_id, bool or_clear) {
    struct mpd_status *status = mpd_run_status(partition_state->conn);
    unsigned length = 0;
    int playing_song_pos = -1;
    if (status != NULL) {
        length = mpd_status_get_queue_length(status);
        playing_song_pos = mpd_status_get_song_pos(status);
        mpd_status_free(status);
        if (length == 0) {
            buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
                JSONRPC_FACILITY_QUEUE, JSONRPC_SEVERITY_ERROR, "Can not crop the queue");
            MYMPD_LOG_ERROR(partition_state->name, "Can not crop the queue");
            return buffer;
        }
    }
    if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_run_status") == false) {
        return buffer;
    }

    if (playing_song_pos >= 0) {
        //there is a current song, crop the queue
        if (length > 1) {
            if (mpd_command_list_begin(partition_state->conn, false)) {
                //remove all songs behind current song
                unsigned pos_after = (unsigned)playing_song_pos + 1;
                if (pos_after < length) {
                    if (mpd_send_delete_range(partition_state->conn, pos_after, UINT_MAX) == false) {
                        mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_delete_range");
                    }
                }
                //remove all songs before current song
                if (playing_song_pos > 0) {
                    if (mpd_send_delete_range(partition_state->conn, 0, (unsigned)playing_song_pos) == false) {
                        mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_delete_range");
                    }
                }
                mympd_client_command_list_end_check(partition_state);
            }
            else {
                MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
            }
            if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_send_delete_range") == false) {
                return buffer;
            }
        }
        buffer = jsonrpc_respond_ok(buffer, cmd_id, request_id, JSONRPC_FACILITY_QUEUE);
    }
    else if (or_clear == true) {
        //no current song
        mpd_run_clear(partition_state->conn);
        if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_run_clear") == true) {
            buffer = jsonrpc_respond_ok(buffer, cmd_id, request_id, JSONRPC_FACILITY_QUEUE);
        }
    }
    else {
        //queue can not be cropped
        buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
            JSONRPC_FACILITY_QUEUE, JSONRPC_SEVERITY_ERROR, "Can not crop the queue");
        MYMPD_LOG_ERROR(partition_state->name, "Can not crop the queue");
    }

    return buffer;
}

/**
 * Lists the queue, this is faster for older MPD servers than the search function below.
 * @param mympd_state pointer to mympd_state
 * @param partition_state pointer to partition state
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc id
 * @param offset offset for the list
 * @param limit maximum entries to print
 * @param tagcols columns to print
 * @return pointer to buffer
 */
sds mympd_api_queue_list(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state,
        sds buffer, unsigned request_id, unsigned offset, unsigned limit, const struct t_fields *tagcols)
{
    enum mympd_cmd_ids cmd_id = MYMPD_API_QUEUE_SEARCH;
    //update the queue status
    mympd_client_queue_status_update(partition_state);
    //Check offset
    if (offset >= partition_state->queue_length) {
        buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
        buffer = sdscat(buffer, "\"data\":[");
        buffer = sdscatlen(buffer, "],", 2);
        buffer = tojson_uint(buffer, "totalTime", 0, true);
        buffer = tojson_uint(buffer, "totalEntities", partition_state->queue_length, true);
        buffer = tojson_uint(buffer, "offset", offset, true);
        buffer = tojson_uint(buffer, "returnedEntities", 0, false);
        buffer = jsonrpc_end(buffer);
        return buffer;
    }

    //list the queue
    bool print_stickers = stickerdb_check_get_sticker(partition_state->mpd_state->feat.stickers, &tagcols->stickers);
    if (print_stickers == true) {
        stickerdb_exit_idle(mympd_state->stickerdb);
    }
    unsigned real_limit = offset + limit;
    if (mpd_send_list_queue_range_meta(partition_state->conn, offset, real_limit) == true) {
        buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
        buffer = sdscat(buffer, "\"data\":[");
        unsigned total_time = 0;
        unsigned entities_returned = 0;
        struct mpd_song *song;
        while ((song = mpd_recv_song(partition_state->conn)) != NULL) {
            if (entities_returned++) {
                buffer = sdscatlen(buffer, ",", 1);
            }
            buffer = print_queue_entry(mympd_state, partition_state, buffer, tagcols, print_stickers, song);
            total_time += mpd_song_get_duration(song);
            mpd_song_free(song);
        }

        buffer = sdscatlen(buffer, "],", 2);
        buffer = tojson_uint(buffer, "totalTime", total_time, true);
        buffer = tojson_uint(buffer, "totalEntities", partition_state->queue_length, true);
        buffer = tojson_uint(buffer, "offset", offset, true);
        buffer = tojson_uint(buffer, "returnedEntities", entities_returned, false);
        buffer = jsonrpc_end(buffer);
    }
    if (print_stickers == true) {
        stickerdb_enter_idle(mympd_state->stickerdb);
    }
    mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_send_list_queue_range_meta");
    return buffer;
}

/**
 * Searches the queue
 * @param mympd_state pointer to mympd_state
 * @param partition_state pointer to partition state
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc id
 * @param expression mpd filter expression
 * @param sort tag to sort - only relevant for feat_advqueue
 * @param sortdesc false = ascending, true = descending sort - only relevant for feat_advqueue
 * @param offset offset for the list - only relevant for feat_advqueue
 * @param limit maximum entries to print - only relevant for feat_advqueue
 * @param tagcols columns to print
 * @return pointer to buffer
 */
sds mympd_api_queue_search(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state,
        sds buffer, unsigned request_id, sds expression, sds sort, bool sortdesc, unsigned offset, unsigned limit,
        const struct t_fields *tagcols)
{
    enum mympd_cmd_ids cmd_id = MYMPD_API_QUEUE_SEARCH;
    //update the queue status
    mympd_client_queue_status_update(partition_state);

    sds real_expression = sdslen(expression) == 0
        ? sdsnew("(base '')")
        : sdsdup(expression);

    if (mpd_search_queue_songs(partition_state->conn, false) == false ||
        mpd_search_add_expression(partition_state->conn, real_expression) == false ||
        add_queue_search_adv_params(partition_state, sort, sortdesc, offset, limit) == false)
    {
        mpd_search_cancel(partition_state->conn);
        FREE_SDS(real_expression);
        return jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_DATABASE,
            JSONRPC_SEVERITY_ERROR, "Error creating MPD search queue command");
    }
    FREE_SDS(real_expression);
    bool print_stickers = stickerdb_check_get_sticker(partition_state->mpd_state->feat.stickers, &tagcols->stickers);
    if (print_stickers == true) {
        stickerdb_exit_idle(mympd_state->stickerdb);
    }
    if (mpd_search_commit(partition_state->conn)) {
        buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
        buffer = sdscat(buffer, "\"data\":[");
        struct mpd_song *song;
        unsigned total_time = 0;
        const unsigned real_limit = offset + limit;
        unsigned entities_returned = 0;
        unsigned entity_count = 0;
        while ((song = mpd_recv_song(partition_state->conn)) != NULL) {
            if (partition_state->mpd_state->feat.advqueue == true ||
                entity_count >= offset)
            {
                if (entities_returned++) {
                    buffer= sdscatlen(buffer, ",", 1);
                }
                buffer = print_queue_entry(mympd_state, partition_state, buffer, tagcols, print_stickers, song);
                total_time += mpd_song_get_duration(song);
            }
            mpd_song_free(song);
            if (partition_state->mpd_state->feat.advqueue == false) {
                entity_count++;
                if (entity_count == real_limit) {
                    break;
                }
            }
        }
        buffer = sdscatlen(buffer, "],", 2);
        buffer = tojson_uint(buffer, "totalTime", total_time, true);
        if (sdslen(expression) == 0) {
            buffer = tojson_uint(buffer, "totalEntities", partition_state->queue_length, true);
        }
        if (entities_returned < limit) {
            buffer = tojson_uint(buffer, "totalEntities", (offset + entities_returned), true);
        }
        else {
            buffer = tojson_int(buffer, "totalEntities", -1, true);
        }
        buffer = tojson_uint(buffer, "offset", offset, true);
        buffer = tojson_uint(buffer, "returnedEntities", entities_returned, false);
        buffer = jsonrpc_end(buffer);
    }
    if (print_stickers == true) {
        stickerdb_enter_idle(mympd_state->stickerdb);
    }
    if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_search_queue_songs") == false) {
        return buffer;
    }
    return buffer;
}
