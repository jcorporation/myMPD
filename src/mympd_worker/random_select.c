/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Add random functions
 */

#include "src/mympd_worker/random_select.h"

#include "dist/sds/sds.h"
#include "src/lib/cache/cache_rax.h"
#include "src/lib/cache/cache_rax_album.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/queue.h"
#include "src/mympd_client/random_select.h"
#include "src/mympd_client/shortcuts.h"
#include "src/mympd_client/tags.h"

#include <stdbool.h>
#include <string.h>

/**
 * Adds randoms songs or albums to the queue
 * @param mympd_worker_state pointer to mympd_worker_state
 * @param add number of songs/albums to add
 * @param mode 1 = add songs, 2 = add albums
 * @param plist playlist to select songs from
 * @param play Play the inserted songs?
 * @param partition partition to add the selection
 * @return true on success, else false
 */
bool mympd_worker_add_random_to_queue(struct t_mympd_worker_state *mympd_worker_state,
        unsigned add, unsigned mode, sds plist, bool play, sds partition)
{
    struct t_random_add_constraints constraints = {
        .filter_include = NULL,
        .filter_exclude = NULL,
        .uniq_tag = MPD_TAG_UNKNOWN,
        .last_played = 0,
        .ignore_hated = false,
        .min_song_duration = 0,
        .max_song_duration = UINT_MAX,
    };

    struct t_list add_list;
    list_init(&add_list);

    unsigned new_length = 0;
    bool add_success = true;
    bool selection_success = true;
    sds error = sdsempty();
    if (mode == JUKEBOX_ADD_ALBUM) {
        if (cache_get_read_lock(mympd_worker_state->album_cache) == true) {
            new_length = random_select_albums(mympd_worker_state->partition_state, mympd_worker_state->stickerdb,
                mympd_worker_state->album_cache, add, NULL, &add_list, &constraints, &selection_success);
            if (selection_success == true && new_length > 0) {
                add_success = mympd_client_add_album_list_to_queue(mympd_worker_state->partition_state,
                    mympd_worker_state->album_cache, &add_list, UINT_MAX, MPD_POSITION_ABSOLUTE, &error);
            }
            else if (selection_success == false) {
                add_success = false;
                error = sdscat(error, "Random selection failed");
            }
            cache_release_lock(mympd_worker_state->album_cache);
        }
        else {
            MYMPD_LOG_WARN(partition, "Could not acquire album cache lock for random selection");
            add_success = false;
            error = sdscat(error, "Can not get lock for album cache");
        }
    }
    else if  (mode == JUKEBOX_ADD_SONG){
        new_length = random_select_songs(mympd_worker_state->partition_state, mympd_worker_state->stickerdb,
            add, plist, NULL, &add_list, &constraints, &selection_success);
        if (selection_success == false) {
            add_success = false;
            error = sdscat(error, "Random selection failed");
        }
        else if (new_length > 0) {
            add_success = mympd_client_add_uri_list_to_queue(mympd_worker_state->partition_state,
                &add_list, UINT_MAX, MPD_POSITION_ABSOLUTE, &error);
        }
    }
    else {
        MYMPD_LOG_WARN(partition, "Invalid jukebox mode");
        FREE_SDS(error);
        list_clear(&add_list);
        return false;
    }
    list_clear(&add_list);

    if (add_success == false || new_length < add) {
        if (sdslen(error) == 0) {
            MYMPD_LOG_WARN(partition, "Could not add %u random entries to the queue", add);
        }
        else {
            MYMPD_LOG_WARN(partition, "Could not add %u random entries to the queue: %s", add, error);
        }
        FREE_SDS(error);
        return false;
    }

    if (mympd_client_queue_check_start_play(mympd_worker_state->partition_state, play, &error) == false) {
        MYMPD_LOG_WARN(partition, "Could not start playback after random selection: %s", error);
        FREE_SDS(error);
        return false;
    }
    FREE_SDS(error);
    return true;
}

/**
 * Lists randoms songs or albums
 * @param mympd_worker_state pointer to mympd_worker_state
 * @param buffer Already allocated sds string to append the response
 * @param request_id Jsonrpc id
 * @param quantity number of songs/albums to add
 * @param mode 1 = add songs, 2 = add albums
 * @param plist playlist to select songs from
 * @return Pointer to buffer
 */
sds mympd_worker_list_random(struct t_mympd_worker_state *mympd_worker_state, sds buffer, unsigned request_id,
        unsigned quantity, unsigned mode, sds plist)
{
    bool selection_success = true;
    struct t_random_add_constraints constraints = {
        .filter_include = NULL,
        .filter_exclude = NULL,
        .uniq_tag = MPD_TAG_UNKNOWN,
        .last_played = 0,
        .ignore_hated = false,
        .min_song_duration = 0,
        .max_song_duration = UINT_MAX,
    };

    struct t_list add_list;
    list_init(&add_list);

    if (mode == JUKEBOX_ADD_ALBUM) {
        if (cache_get_read_lock(mympd_worker_state->album_cache) == true) {
            random_select_albums(mympd_worker_state->partition_state, mympd_worker_state->stickerdb,
                mympd_worker_state->album_cache, quantity, NULL, &add_list, &constraints, &selection_success);
            if (selection_success == false) {
                cache_release_lock(mympd_worker_state->album_cache);
                list_clear(&add_list);
                buffer = jsonrpc_respond_message_phrase(buffer, MYMPD_API_DATABASE_LIST_RANDOM, request_id,
                    JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, "Random selection failed", 0);
                return buffer;
            }
            buffer = jsonrpc_respond_start(buffer, MYMPD_API_DATABASE_LIST_RANDOM, request_id);
            buffer = sdscat(buffer, "\"data\":[");
            struct t_list_node *current = add_list.head;
            unsigned serialized = 0;
            while (current != NULL) {
                struct t_album *album = album_cache_get_album(mympd_worker_state->album_cache, current->key);
                if (album != NULL) {
                    if (serialized > 0) {
                        buffer = sdscatlen(buffer, ",", 1);
                    }
                    buffer = sdscat(buffer, "{\"Type\":\"album\",");
                    buffer = print_album_tags(buffer, &mympd_worker_state->partition_state->mpd_state->config->albums,
                        &mympd_worker_state->partition_state->mpd_state->tags_album, album);
                    buffer = sdscatlen(buffer, "}", 1);
                    serialized++;
                }
                current = current->next;
            }
            buffer = sdscatlen(buffer, "],", 2);
            buffer = tojson_uint64(buffer, "totalEntities", add_list.length, true);
            buffer = tojson_uint(buffer, "returnedEntities", serialized, false);
            buffer = jsonrpc_end(buffer);
            cache_release_lock(mympd_worker_state->album_cache);
        }
        else {
            MYMPD_LOG_ERROR(mympd_worker_state->partition_state->name, "Could not acquire album cache lock for random listing");
            buffer = jsonrpc_respond_message_phrase(buffer, MYMPD_API_DATABASE_LIST_RANDOM, request_id,
                JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, "Can not get lock for album cache", 0);
        }
    }
    else if (mode == JUKEBOX_ADD_SONG){
        random_select_songs(mympd_worker_state->partition_state, mympd_worker_state->stickerdb,
            quantity, plist, NULL, &add_list, &constraints, &selection_success);
        if (selection_success == false) {
            list_clear(&add_list);
            buffer = jsonrpc_respond_message_phrase(buffer, MYMPD_API_DATABASE_LIST_RANDOM, request_id,
                JSONRPC_FACILITY_MPD, JSONRPC_SEVERITY_ERROR, "Random selection failed", 0);
            return buffer;
        }
        buffer = jsonrpc_respond_start(buffer, MYMPD_API_DATABASE_LIST_RANDOM, request_id);
        buffer = sdscat(buffer, "\"data\":[");
        struct t_list_node *current = add_list.head;
        unsigned serialized = 0;
        while (current != NULL) {
            if (mpd_send_list_meta(mympd_worker_state->partition_state->conn, current->key)) {
                struct mpd_song *song = mpd_recv_song(mympd_worker_state->partition_state->conn);
                if (song != NULL) {
                    if (serialized > 0) {
                        buffer = sdscatlen(buffer, ",", 1);
                    }
                    buffer = sdscat(buffer, "{\"Type\":\"song\",");
                    buffer = print_song_tags(buffer, mympd_worker_state->partition_state->mpd_state,
                        &mympd_worker_state->partition_state->mpd_state->tags_mympd, song);
                    buffer = sdscatlen(buffer, "}", 1);
                    mpd_song_free(song);
                    serialized++;
                }
            }
            sds error_response = sdsempty();
            bool check_ok = mympd_check_error_and_recover_respond(mympd_worker_state->partition_state,
                &error_response, MYMPD_API_DATABASE_LIST_RANDOM, request_id, "mpd_send_list_meta");
            if (check_ok == false) {
                if (sdslen(error_response) == 0) {
                    error_response = jsonrpc_respond_message(error_response, MYMPD_API_DATABASE_LIST_RANDOM,
                        request_id, JSONRPC_FACILITY_MPD, JSONRPC_SEVERITY_ERROR, "Could not connect to MPD");
                }
                FREE_SDS(buffer);
                buffer = error_response;
                list_clear(&add_list);
                return buffer;
            }
            FREE_SDS(error_response);
            current = current->next;
        }
        buffer = sdscatlen(buffer, "],", 2);
        buffer = tojson_uint64(buffer, "totalEntities", add_list.length, true);
        buffer = tojson_uint(buffer, "returnedEntities", serialized, false);
        buffer = jsonrpc_end(buffer);
    }
    else {
        buffer = jsonrpc_respond_message(buffer, MYMPD_API_DATABASE_LIST_RANDOM, request_id,
            JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, "Invalid jukebox mode");
    }
    list_clear(&add_list);

    return buffer;
}
