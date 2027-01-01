/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD browse database API
 */

#include "compile_time.h"
#include "src/mympd_api/albums.h"

#include "dist/sds/sds.h"
#include "src/lib/album.h"
#include "src/lib/api/api.h"
#include "src/lib/array/array.h"
#include "src/lib/array/array_sort.h"
#include "src/lib/cache/cache_rax_album.h"
#include "src/lib/fields.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/search/search.h"
#include "src/lib/sticker.h"
#include "src/mympd_api/extra_media.h"
#include "src/mympd_api/sticker.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/search.h"
#include "src/mympd_client/stickerdb/connection.h"
#include "src/mympd_client/stickerdb/stickerdb.h"
#include "src/mympd_client/tags.h"

#include <mpd/song.h>
#include <mpd/tag.h>
#include <string.h>

// private definitions
static bool check_album_sort_tag(enum sort_by_type sort_by, enum mpd_tag_type sort_tag,
        struct t_albums_config *album_config);

static void array_free_cb_mpd_song(struct t_array_node *node);

// public functions

/**
 * Lists album details
 * @param mympd_state pointer to mympd state
 * @param partition_state pointer to partition specific states
 * @param buffer sds string to append response
 * @param request_id jsonrpc request id
 * @param albumid id of the album (key in the album_cache)
 * @param sort MPD tag to sort songs by
 * @param sortdesc true to sort descending
 * @param tagcols t_fields struct of song tags to print
 * @return pointer to buffer
 */
sds mympd_api_album_detail(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state,
        sds buffer, unsigned request_id, sds albumid, sds sort, bool sortdesc, const struct t_fields *tagcols)
{
    enum mympd_cmd_ids cmd_id = MYMPD_API_DATABASE_ALBUM_DETAIL;

    if (mympd_state->album_cache.cache == NULL) {
        buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
            JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_WARN, "Albumcache not ready");
        return buffer;
    }

    struct t_album *mpd_album = album_cache_get_album(&mympd_state->album_cache, albumid);
    if (mpd_album == NULL) {
        return jsonrpc_respond_message(buffer, cmd_id, request_id,
            JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, "Album not found");
    }

    enum mpd_tag_type sort_tag;
    enum sort_by_type sort_by = parse_sort(sort, &sort_tag);
    if (sort_by == SORT_BY_UNKNOWN) {
        return jsonrpc_respond_message(buffer, cmd_id, request_id,
            JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, "Invalid sort tag");
    }

    sds expression = get_search_expression_album(sdsempty(), partition_state->mpd_state->tag_albumartist, mpd_album,
        &partition_state->config->albums);

    if (mpd_search_db_songs(partition_state->conn, true) == false ||
        mpd_search_add_expression(partition_state->conn, expression) == false ||
        mympd_client_add_search_window(partition_state->conn, 0, MPD_RESULTS_MAX) == false)
    {
        mpd_search_cancel(partition_state->conn);
        FREE_SDS(expression);
        return jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_DATABASE,
            JSONRPC_SEVERITY_ERROR, "Error creating MPD search command");
    }

    struct t_array *songs = array_new();
    sds key = sdsempty();
    if (mpd_search_commit(partition_state->conn)) {
        struct mpd_song *song;
        while ((song = mpd_recv_song(partition_state->conn)) != NULL) {
            // Sort always by disc number and then by the sort tag
            key = mympd_client_get_tag_value_padded(song, MPD_TAG_DISC, '0', 2, key);
            key = get_sort_key(key, sort_by, sort_tag, song);
            array_push(songs, key, NULL, 0, song);
            sdsclear(key);
        }
    }
    FREE_SDS(key);
    if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_search_commit") == false) {
        array_free(songs, array_free_cb_mpd_song);
        FREE_SDS(expression);
        return buffer;
    }
    array_sort_by_key(songs, sortdesc);

    time_t last_played_max = 0;
    sds first_song_uri = sdsempty();
    sds last_played_song_uri = sdsempty();
    sds last_played_song_title = sdsempty();
    unsigned last_played_song_pos = 0;
    if (partition_state->config->albums.mode == ALBUM_MODE_SIMPLE) {
        // reset album values for simple album mode
        album_set_total_time(mpd_album, 0);
        album_set_disc_count(mpd_album, 0);
        album_set_song_count(mpd_album, 0);
    }
    bool print_stickers = stickerdb_check_get_sticker(partition_state->mpd_state->feat.stickers, &tagcols->stickers);
    if (print_stickers == true) {
        stickerdb_exit_idle(mympd_state->stickerdb);
    }

    buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
    buffer = sdscat(buffer, "\"data\":[");
    for (unsigned i = 0; i < songs->length; i++) {
        struct mpd_song *song = (struct mpd_song *)songs->nodes[i].user_data;
        const char *song_uri = mpd_song_get_uri(song);
        if (i > 0) {
            buffer = sdscatlen(buffer, ",", 1);
        }
        else {
            first_song_uri = sdscat(first_song_uri, song_uri);
        }
        buffer = sdscat(buffer, "{\"Type\": \"song\",");
        buffer = print_song_tags(buffer, partition_state->mpd_state, &tagcols->mpd_tags, song);
        if (print_stickers == true) {
            struct t_sticker sticker;
            if (stickerdb_get_all_batch(mympd_state->stickerdb, STICKER_TYPE_SONG, song_uri, &sticker, false) != NULL) {
                buffer = mympd_api_sticker_print(buffer, &sticker, &tagcols->stickers);

                if (sticker.mympd[STICKER_LAST_PLAYED] > last_played_max) {
                    last_played_max = (time_t)sticker.mympd[STICKER_LAST_PLAYED];
                    last_played_song_uri = sds_replace(last_played_song_uri, song_uri);
                    sdsclear(last_played_song_title);
                    last_played_song_title = mympd_client_get_tag_value_string(song, MPD_TAG_TITLE, last_played_song_title);
                    last_played_song_pos = i - 1;
                }
                sticker_struct_clear(&sticker);
            }
            else {
                buffer = mympd_api_sticker_print_error(buffer, song_uri);
            }
        }
        buffer = sdscatlen(buffer, "}", 1);
        if (partition_state->config->albums.mode == ALBUM_MODE_SIMPLE) {
            // calculate some album values for simple album mode
            album_inc_total_time(mpd_album, mpd_song_get_duration(song));
            album_set_discs(mpd_album, mpd_song_get_tag(song, MPD_TAG_DISC, 0));
            album_inc_song_count(mpd_album);
        }
        mpd_song_free(song);
        songs->nodes[i].user_data = NULL;
    }
    if (print_stickers == true) {
        stickerdb_enter_idle(mympd_state->stickerdb);
    }

    buffer = sdscatlen(buffer, "],", 2);
    buffer = mympd_api_get_extra_media(buffer, partition_state->mpd_state, mympd_state->booklet_name, mympd_state->info_txt_name, first_song_uri, false);
    buffer = sdscatlen(buffer, ",", 1);
    buffer = tojson_uint(buffer, "totalEntities", songs->length, true);
    buffer = tojson_uint(buffer, "returnedEntities", songs->length, true);
    buffer = tojson_uint(buffer, "offset", 0, true);
    buffer = tojson_uint(buffer, "limit", MPD_RESULTS_MAX, true);
    buffer = tojson_sds(buffer, "AlbumId", albumid, true);
    buffer = print_album_tags(buffer, &partition_state->mpd_state->config->albums, &partition_state->mpd_state->tags_album, mpd_album);
    buffer = sdscat(buffer, ",\"lastPlayedSong\":{");
    buffer = tojson_time(buffer, "time", last_played_max, true);
    buffer = tojson_uint(buffer, "pos", last_played_song_pos, true);
    buffer = tojson_sds(buffer, "title", last_played_song_title, true);
    buffer = tojson_sds(buffer, "uri", last_played_song_uri, false);
    buffer = sdscatlen(buffer, "}", 1);
    if (partition_state->mpd_state->feat.stickers == true) {
        struct t_stickers sticker;
        stickers_reset(&sticker);
        stickers_enable_all(&sticker, STICKER_TYPE_FILTER);
        buffer = mympd_api_sticker_get_print(buffer, mympd_state->stickerdb, STICKER_TYPE_FILTER, expression, &sticker);
    }
    buffer = jsonrpc_end(buffer);
    array_free(songs, NULL);
    FREE_SDS(expression);
    FREE_SDS(first_song_uri);
    FREE_SDS(last_played_song_uri);
    FREE_SDS(last_played_song_title);
    return buffer;
}

/**
 * Lists albums from the album_cache
 * @param mympd_state pointer to mympd_state
 * @param partition_state pointer to partition specific states
 * @param buffer sds string to append response
 * @param request_id jsonrpc request id
 * @param expression mpd search expression
 * @param sort tag to sort the result
 * @param sortdesc true to sort descending, false to sort ascending
 * @param offset offset of results to print
 * @param limit max number of results to print
 * @param tagcols tags to print
 * @return pointer to buffer
 */
sds mympd_api_album_list(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state,
        sds buffer, unsigned request_id, sds expression, sds sort, bool sortdesc, unsigned offset, unsigned limit,
        const struct t_fields *tagcols)
{
    if (mympd_state->album_cache.cache == NULL) {
        buffer = jsonrpc_respond_message(buffer, MYMPD_API_DATABASE_ALBUM_LIST, request_id,
            JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_WARN, "Albumcache not ready");
        return buffer;
    }

    buffer = jsonrpc_respond_start(buffer, MYMPD_API_DATABASE_ALBUM_LIST, request_id);
    buffer = sdscat(buffer, "\"data\":[");

    //parse sort tag
    enum mpd_tag_type sort_tag = MPD_TAG_ALBUM;
    enum sort_by_type sort_by = SORT_BY_TAG;

    if (sdslen(sort) > 0) {
        sort_tag = mpd_tag_name_parse(sort);
        if (sort_tag != MPD_TAG_UNKNOWN) {
            sort_tag = get_sort_tag(sort_tag, &partition_state->mpd_state->tags_mpd);
        }
        else if (strcmp(sort, "Added") == 0) {
            sort_by = SORT_BY_ADDED;
        }
        else if (strcmp(sort, "Last-Modified") == 0) {
            sort_by = SORT_BY_LAST_MODIFIED;
        }
        else {
            MYMPD_LOG_WARN(partition_state->name, "Unknown sort tag: %s", sort);
            sort_tag = MPD_TAG_ALBUM;
        }
    }

    if (check_album_sort_tag(sort_by, sort_tag, &partition_state->config->albums) == false) {
        buffer = jsonrpc_respond_message(buffer, MYMPD_API_DATABASE_ALBUM_LIST, request_id,
            JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_WARN, "Invalid sort tag");
        return buffer;
    }

    //parse mpd search expression
    struct t_list *expr_list = search_expression_parse(expression, SEARCH_TYPE_ALBUM);
    if (expr_list == NULL) {
        buffer = jsonrpc_respond_message(buffer, MYMPD_API_DATABASE_ALBUM_LIST, request_id,
            JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_WARN, "Invalid search expression");
        return buffer;
    }

    //search and sort albumlist
    unsigned real_limit = offset + limit;
    struct t_array *albums = array_new();
    raxIterator iter;
    raxStart(&iter, mympd_state->album_cache.cache);
    raxSeek(&iter, "^", NULL, 0);
    bool array_error = false;

    sds key = sdsempty();
    sds value = sdsempty();
    while (raxNext(&iter)) {
        struct t_album *album = (struct t_album *)iter.data;
        if (expr_list->length == 0 ||
            search_expression_album(album, expr_list, &partition_state->mpd_state->tags_browse) == true)
        {
            time_t ts;
            if (sort_by == SORT_BY_ADDED) {
                ts = album_get_added(album);
                key = album_get_tag_value_string(album, MPD_TAG_ALBUM, key);
                value = album_get_tag_value_string(album, MPD_TAG_ALBUM_ARTIST, value);
            }
            else if (sort_by == SORT_BY_LAST_MODIFIED) {
                ts = album_get_last_modified(album);
                key = album_get_tag_value_string(album, MPD_TAG_ALBUM, key);
                value = album_get_tag_value_string(album, MPD_TAG_ALBUM_ARTIST, value);
            }
            else {
                ts = album_get_last_modified(album);
                key = album_get_tag_value_string(album, sort_tag, key);
                if (sort_tag == MPD_TAG_ALBUM) {
                    value = album_get_tag_value_string(album, MPD_TAG_ALBUM_ARTIST, value);
                }
                else {
                    value = album_get_tag_value_string(album, MPD_TAG_ALBUM, value);
                }
            }

            if (array_push(albums, key, value, ts, album) == false) {
                array_error = true;
                break;
            }
            sdsclear(key);
            sdsclear(value);
        }
    }
    raxStop(&iter);
    search_expression_free(expr_list);
    FREE_SDS(key);
    FREE_SDS(value);

    bool sort_rc = sort_by == SORT_BY_ADDED || sort_by == SORT_BY_LAST_MODIFIED
        ? array_sort_by_value_i_key_value_p(albums, sortdesc == true ? ARRAY_SORT_DESC : ARRAY_SORT_ASC)
        : array_sort_by_key_value_p_value_i(albums, sortdesc == true ? ARRAY_SORT_DESC : ARRAY_SORT_ASC);

    if (array_error == true) {
        MYMPD_LOG_ERROR(partition_state->name, "Could not build album results");
        array_free(albums, NULL);
        return jsonrpc_respond_message_phrase(buffer, MYMPD_API_DATABASE_ALBUM_LIST, request_id,
            JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, "Could not build album results", 0);
    }
    if (sort_rc == false) {
        MYMPD_LOG_ERROR(partition_state->name, "Could not sort album results");
        array_free(albums, NULL);
        return jsonrpc_respond_message_phrase(buffer, MYMPD_API_DATABASE_ALBUM_LIST, request_id,
            JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, "Could not sort album results", 0);
    }

    //print album list
    bool print_stickers = stickerdb_check_get_sticker(partition_state->mpd_state->feat.stickers, &tagcols->stickers);
    if (print_stickers == true) {
        stickerdb_exit_idle(mympd_state->stickerdb);
    }
    unsigned entity_count = 0;
    unsigned entities_returned = 0;
    sds album_exp = sdsempty();
    while (entity_count < albums->length) {
        if (entity_count >= offset) {
            if (entities_returned++) {
                buffer = sdscatlen(buffer, ",", 1);
            }
            struct t_album *album = (struct t_album *)albums->nodes[entity_count].user_data;
            buffer = sdscat(buffer, "{\"Type\": \"album\",");
            buffer = print_album_tags(buffer, &partition_state->mpd_state->config->albums, &tagcols->mpd_tags, album);
            buffer = sdscatlen(buffer, ",", 1);
            buffer = tojson_char(buffer, "FirstSongUri", album_get_uri(album), false);
            if (print_stickers == true) {
                buffer = sdscatlen(buffer, ",", 1);
                album_exp = get_search_expression_album(album_exp, mympd_state->mpd_state->tag_albumartist, album, &mympd_state->config->albums);
                buffer = mympd_api_sticker_get_print_batch(buffer, mympd_state->stickerdb, STICKER_TYPE_FILTER, album_exp, &tagcols->stickers);
            }
            buffer = sds_catchar(buffer, '}');
        }
        entity_count++;
        if (entity_count == real_limit) {
            break;
        }
    }
    FREE_SDS(album_exp);
    if (print_stickers == true) {
        stickerdb_enter_idle(mympd_state->stickerdb);
    }
    buffer = sdscatlen(buffer, "],", 2);
    buffer = tojson_uint(buffer, "totalEntities", albums->length, true);
    buffer = tojson_uint(buffer, "returnedEntities", entities_returned, true);
    buffer = tojson_uint(buffer, "offset", offset, true);
    buffer = tojson_uint(buffer, "limit", limit, true);
    buffer = tojson_sds(buffer, "expression", expression, true);
    buffer = tojson_sds(buffer, "sort", sort, true);
    buffer = tojson_bool(buffer, "sortdesc", sortdesc, true);
    buffer = tojson_char(buffer, "tag", "Album", false);
    buffer = jsonrpc_end(buffer);
    array_free(albums, NULL);
    return buffer;
}

// private functions

/**
 * Frees a mpd_song node
 * @param node pointer to the node
 */
static void array_free_cb_mpd_song(struct t_array_node *node) {
    struct mpd_song *song = (struct mpd_song *)node->user_data;
    mpd_song_free(song);
    node->user_data = NULL;
}

/**
 * Validates the album sort tag
 * @param sort_by sort by type
 * @param sort_tag sort tag
 * @param album_config pointer to album config
 * @return true on valid tag, else false
 */
static bool check_album_sort_tag(enum sort_by_type sort_by, enum mpd_tag_type sort_tag,
        struct t_albums_config *album_config)
{
    if (album_config->mode == ALBUM_MODE_SIMPLE) {
        if (sort_by != SORT_BY_TAG) {
            return false;
        }
        if (album_config->group_tag != MPD_TAG_UNKNOWN &&
            sort_tag == album_config->group_tag)
        {
            return true;
        }
        switch(get_normal_tag(sort_tag)) {
            case MPD_TAG_ALBUM_ARTIST:
            case MPD_TAG_ALBUM:
                return true;
            default:
                return false;
        }
    }
    return true;
}
