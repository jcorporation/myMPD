/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlists contents API
 */

#include "src/mympd_api/playlists/content.h"

#include "src/config/partition_state.h"
#include "src/lib/filehandler.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/number/int_array.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/search/search.h"
#include "src/lib/smartpls.h"
#include "src/mympd_api/playlists/playlists.h"
#include "src/mympd_api/sticker.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/playlists.h"
#include "src/mympd_client/search.h"
#include "src/mympd_client/shortcuts.h"
#include "src/mympd_client/stickerdb/connection.h"
#include "src/mympd_client/stickerdb/stickerdb.h"

#include <string.h>

/**
 * Moves entries from one playlist to another.
 * @param partition_state pointer to partition state
 * @param src_plist source playlist
 * @param dst_plist destination playlist
 * @param positions source playlist positions to move
 * @param mode 0=append, 1=insert to destination playlist
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_move_to_playlist(struct t_partition_state *partition_state, sds src_plist, sds dst_plist,
        struct t_int_array *positions, unsigned mode, sds *error)
{
    if (positions->length == 0) {
        *error = sdscat(*error, "No song positions provided");
        return false;
    }
    if (strcmp(src_plist, dst_plist) == 0) {
        *error = sdscat(*error, "Source and destination playlists are the same");
        return false;
    }
    struct t_sds_array *src = mympd_client_playlist_get_array(partition_state, src_plist, error);
    if (src == NULL) {
        return false;
    }
    int_array_sort(positions, false);
    if (mpd_command_list_begin(partition_state->conn, false)) {
        unsigned i = 0;
        bool rc = true;

        for (; i < positions->length; i++) {
            int64_t position = positions->items[i];
            const char *uri = NULL;
            if (position >= 0 &&
                (uint64_t)position < src->length)
            {
                uri = src->items[(unsigned)position];
            }
            if (uri == NULL) {
                MYMPD_LOG_WARN(partition_state->name, "Song at pos %u not found in src playlist %s", (unsigned)position, src_plist);
                mympd_set_mpd_failure(partition_state, "Can not find source song");
                rc = false;
                break;
            }

            rc = mode == 0
                ? mpd_send_playlist_add(partition_state->conn, dst_plist, uri)
                : mpd_send_playlist_add_to(partition_state->conn, dst_plist, uri, i);
            if (rc == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_playlist_add");
                break;
            }
        }
        // Remove songs in reverse order
        if (rc == true) {
            for (unsigned j = positions->length; j > 0; j--) {
                if (mpd_send_playlist_delete(partition_state->conn, src_plist, (unsigned)positions->items[j - 1]) == false) {
                    mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_playlist_delete");
                    break;
                }
            }
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    sds_array_free(src);
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_playlist_add");
}

/**
 * Copies or moves source playlists to a destination playlist.
 * @param partition_state pointer to partition state
 * @param src_plists playlists to copy
 * @param dst_plist destination playlist
 * @param mode copy mode enum
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_copy(struct t_partition_state *partition_state,
        struct t_sds_array *src_plists, sds dst_plist, enum plist_copy_modes mode, sds *error)
{
    if (src_plists->length == 0) {
        *error = sdscat(*error, "No playlists provided");
        return false;
    }

    //copy sources in a temporary array
    struct t_sds_array *src = sds_array_new(0);
    for (unsigned i = 0; i < src_plists->length; i++) {
        if (strcmp(src_plists->items[i], dst_plist) == 0) {
            MYMPD_LOG_ERROR(partition_state->name, "Can not copy playlist into itself");
            sds_array_free(src);
            *error = sdscat(*error, "Can not copy playlist into itself");
            return false;
        }
        if (mympd_client_playlist_get_array_append(partition_state, src_plists->items[i], src, error) == false) {
            sds_array_free(src);
            *error = sdscat(*error, "Failure getting playlist");
            return false;
        }
    }

    if (mode == PLAYLIST_COPY_REPLACE) {
        //clear dst playlist
        mpd_run_playlist_clear(partition_state->conn, dst_plist);
        if (mympd_check_error_and_recover(partition_state, error, "mpd_run_playlist_clear") == false) {
            sds_array_free(src);
            *error = sdscat(*error, "Failure clearing destination playlist");
            return false;
        }
    }

    //insert or append to dst playlist
    bool rc = true;
    unsigned next = 0;
    unsigned insert_position = 0;
    while (next < src->length) {
        if (mpd_command_list_begin(partition_state->conn, false)) {
            unsigned commands = 0;
            while (next < src->length && commands < MPD_COMMANDS_MAX) {
                switch(mode) {
                    case PLAYLIST_COPY_INSERT:
                    case PLAYLIST_MOVE_INSERT:
                        rc = mpd_send_playlist_add_to(partition_state->conn, dst_plist, src->items[next], insert_position);
                        break;
                    default:
                        rc = mpd_send_playlist_add(partition_state->conn, dst_plist, src->items[next]);
                }
                if (rc == false) {
                    mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_playlist_add");
                    break;
                }
                next++;
                insert_position++;
                commands++;
            }
            mympd_client_command_list_end_check(partition_state);
        }
        else {
            MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
        }
        rc = mympd_check_error_and_recover(partition_state, error, "mpd_send_playlist_add");
        if (rc == false) {
            break;
        }
    }
    sds_array_free(src);

    if (rc == true &&
        (mode == PLAYLIST_MOVE_APPEND || mode == PLAYLIST_MOVE_INSERT))
    {
        return mympd_api_playlist_delete(partition_state, src_plists, error);
    }
    return rc;
}

/**
 * Moves a song inside a playlist
 * @param partition_state pointer to partition state
 * @param plist stored playlist name
 * @param from from position
 * @param to to position
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_move(struct t_partition_state *partition_state, sds plist, unsigned from, unsigned to, sds *error) {
    mpd_run_playlist_move(partition_state->conn, plist, from, to);
    return mympd_check_error_and_recover(partition_state, error, "mpd_run_playlist_move");
}

/**
 * Removes a range of songs in a playlist
 * @param partition_state pointer to partition state
 * @param plist stored playlist name
 * @param start start position (including)
 * @param end end position (excluded), -1 for open ended range
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_rm_range(struct t_partition_state *partition_state, sds plist, unsigned start, int end, sds *error) {
    //map -1 to UINT_MAX for open ended range
    unsigned end_u = end < 0
        ? UINT_MAX
        : (unsigned)end;
    mpd_run_playlist_delete_range(partition_state->conn, plist, start, end_u);
    return mympd_check_error_and_recover(partition_state, error, "mpd_run_playlist_delete_range");
}

/**
 * Removes entries defined by positions from the stored playlist
 * @param partition_state pointer to partition state
 * @param plist stored playlist name
 * @param positions list of positions to remove
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_rm_positions(struct t_partition_state *partition_state, sds plist, struct t_int_array *positions, sds *error) {
    if (positions->length == 0) {
        *error = sdscat(*error, "No song positions provided");
        return false;
    }
    int_array_sort(positions, true);
    if (mpd_command_list_begin(partition_state->conn, false)) {
        for (unsigned i = 0; i < positions->length; i++) {
            if (mpd_send_playlist_delete(partition_state->conn, plist, (unsigned)positions->items[i]) == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_playlist_delete");
                break;
            }
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_playlist_delete");
}

/**
 * Lists the content of a mpd playlist
 * @param partition_state pointer to partition state
 * @param stickerdb pointer to stickerdb state
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc request id
 * @param plist playlist name to list contents
 * @param offset list offset
 * @param limit maximum number of entries to print
 * @param expression mpd search expression
 * @param tagcols columns to print
 * @return pointer to buffer
 */
sds mympd_api_playlist_content_search(struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        sds buffer, unsigned request_id, sds plist, unsigned offset, unsigned limit, sds expression, const struct t_fields *tagcols)
{
    enum mympd_cmd_ids cmd_id = MYMPD_API_PLAYLIST_CONTENT_LIST;
    unsigned entities_returned = 0;
    unsigned entities_found = 0;
    unsigned entity_count = 0;
    unsigned total_time = 0;
    unsigned real_limit = offset + limit;
    time_t last_played_max = 0;
    struct mpd_song *song;
    sds last_played_song_uri = sdsempty();
    sds last_played_song_title = sdsempty();
    unsigned last_played_pos = 0;
    bool print_stickers = stickerdb_check_get_sticker(partition_state->mpd_state->feat.stickers, &tagcols->stickers);
    if (print_stickers == true) {
        stickerdb_exit_idle(stickerdb);
    }
    buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
    buffer = sdscat(buffer,"\"data\":[");
    if (partition_state->mpd_state->feat.listplaylist_range == true) {
        // MPD 0.24
        if (sdslen(expression) == 0) {
            entity_count = offset;
            if (mpd_send_list_playlist_range_meta(partition_state->conn, plist, offset, real_limit)) {
                while ((song = mpd_recv_song(partition_state->conn)) != NULL) {
                    total_time += mpd_song_get_duration(song);
                    if (entities_returned++) {
                        buffer= sdscatlen(buffer, ",", 1);
                    }
                    buffer = print_plist_entry(buffer, song, entity_count, print_stickers, partition_state, stickerdb, tagcols,
                        &last_played_max, &last_played_song_uri, &last_played_pos, &last_played_song_title);
                    mpd_song_free(song);
                    entity_count++;
                }
            }
            entities_found = entity_count;
        }
        else {
            if (mpd_playlist_search_begin(partition_state->conn, plist, expression) == false ||
                mympd_client_add_search_window(partition_state->conn, offset, real_limit) == false)
            {
                mpd_search_cancel(partition_state->conn);
                FREE_SDS(last_played_song_uri);
                FREE_SDS(last_played_song_title);
                if (print_stickers == true) {
                    stickerdb_enter_idle(stickerdb);
                }
                if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id,
                        "mpd_playlist_search_begin or mpd_search_add_window") == false)
                {
                    return buffer;
                }
                MYMPD_LOG_WARN(partition_state->name, "Could not create MPD playlist search command");
                sdsclear(buffer);
                return jsonrpc_respond_message(buffer, cmd_id, request_id,
                        JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, "Error creating MPD playlist search command");
            }
            if (mpd_search_commit(partition_state->conn) == true) {
                while ((song = mpd_recv_song(partition_state->conn)) != NULL) {
                    total_time += mpd_song_get_duration(song);
                    if (entities_returned++) {
                        buffer= sdscatlen(buffer, ",", 1);
                    }
                    buffer = print_plist_entry(buffer, song, mpd_song_get_pos(song), print_stickers, partition_state, stickerdb, tagcols,
                        &last_played_max, &last_played_song_uri, &last_played_pos, &last_played_song_title);
                    mpd_song_free(song);
                }
            }
            entities_found = entities_returned;
        }
    }
    else {
        // Manual window and search implementation for MPD < 0.24
        struct t_list *expr_list = search_expression_parse(expression, SEARCH_TYPE_SONG);
        if (expr_list == NULL) {
            FREE_SDS(last_played_song_uri);
            FREE_SDS(last_played_song_title);
            sdsclear(buffer);
            buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
                JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, "Invalid search expression");
            if (print_stickers == true) {
                stickerdb_enter_idle(stickerdb);
            }
            return buffer;
        }
        if (mpd_send_list_playlist_meta(partition_state->conn, plist)) {
            while ((song = mpd_recv_song(partition_state->conn)) != NULL) {
                if (search_expression_song(song, expr_list, &tagcols->mpd_tags) == true) {
                    total_time += mpd_song_get_duration(song);
                    if (entities_found >= offset) {
                        if (entities_returned++) {
                            buffer= sdscatlen(buffer, ",", 1);
                        }
                        buffer = print_plist_entry(buffer, song, entity_count, print_stickers, partition_state, stickerdb, tagcols,
                            &last_played_max, &last_played_song_uri, &last_played_pos, &last_played_song_title);
                    }
                    entities_found++;
                    if (entities_found == real_limit) {
                        mpd_song_free(song);
                        break;
                    }
                }
                entity_count++;
                mpd_song_free(song);
            }
        }
        search_expression_free(expr_list);
    }
    if (print_stickers == true) {
        stickerdb_enter_idle(stickerdb);
    }
    if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_send_list_playlist_meta") == false) {
        FREE_SDS(last_played_song_uri);
        FREE_SDS(last_played_song_title);
        return buffer;
    }

    bool smartpls = is_smartpls(partition_state->config->workdir, plist);

    buffer = sdscatlen(buffer, "],", 2);
    if (entities_found == real_limit) {
        buffer = tojson_int(buffer, "totalEntities", -1, true);
        buffer = tojson_int(buffer, "totalTime", 0, true);
    }
    else {
        buffer = tojson_uint(buffer, "totalEntities", entities_found, true);
        buffer = tojson_uint(buffer, "totalTime", total_time, true);
    }
    buffer = tojson_uint(buffer, "returnedEntities", entities_returned, true);
    buffer = tojson_uint(buffer, "offset", offset, true);
    buffer = tojson_uint(buffer, "limit", limit, true);
    buffer = tojson_sds(buffer, "expression", expression, true);
    buffer = tojson_sds(buffer, "plist", plist, true);
    buffer = tojson_bool(buffer, "smartpls", smartpls, true);
    sds pic_path = sdscatfmt(sdsempty(), "%S/%s", partition_state->config->workdir, DIR_WORK_PICS_PLAYLISTS);
    bool pic =  testdir("Playlists pics folder", pic_path, false, true) == DIR_EXISTS
        ? true
        : false;
    FREE_SDS(pic_path);
    buffer = tojson_bool(buffer, "pics", pic, true);
    buffer = sdscat(buffer, "\"lastPlayedSong\":{");
    buffer = tojson_sds(buffer, "uri", last_played_song_uri, true);
    buffer = tojson_sds(buffer, "title", last_played_song_title, true);
    buffer = tojson_uint(buffer, "pos", last_played_pos, true);
    buffer = tojson_time(buffer, "time", last_played_max, false);
    buffer = sdscatlen(buffer, "}", 1);
    if (partition_state->mpd_state->feat.advsticker == true) {
        struct t_stickers sticker;
        stickers_reset(&sticker);
        stickers_enable_all(&sticker, STICKER_TYPE_PLAYLIST);
        buffer = mympd_api_sticker_get_print(buffer, stickerdb, STICKER_TYPE_PLAYLIST, plist, &sticker);
    }
    buffer = jsonrpc_end(buffer);

    FREE_SDS(last_played_song_uri);
    FREE_SDS(last_played_song_title);
    return buffer;
}
