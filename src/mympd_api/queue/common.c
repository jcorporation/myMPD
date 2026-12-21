/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD queue API
 */

#include "src/mympd_api/queue/common.h"

#include "src/config/partition_state.h"
#include "src/lib/json/json_print.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/utility.h"
#include "src/mympd_api/sticker.h"
#include "src/mympd_api/webradio.h"
#include "src/mympd_client/search.h"
#include "src/mympd_client/tags.h"

#include <string.h>

/**
 * Adds sort and window parameter to queue search, if feat_advqueue is true
 * @param partition_state pointer to partition state
 * @param sort tag to sort
 * @param sortdesc sort descending?
 * @param offset offset for the list - only relevant for feat_advqueue
 * @param limit maximum entries to print - only relevant for feat_advqueue
 * @return true on success, else false
 */
bool add_queue_search_adv_params(struct t_partition_state *partition_state,
        sds sort, bool sortdesc, unsigned offset, unsigned limit)
{
    if (partition_state->mpd_state->feat.advqueue == false) {
        return true;
    }

    enum mpd_tag_type sort_tag = mpd_tag_name_parse(sort);
    if (sort_tag != MPD_TAG_UNKNOWN) {
        sort_tag = get_sort_tag(sort_tag, &partition_state->mpd_state->tags_mpd);
        if (mpd_search_add_sort_tag(partition_state->conn, sort_tag, sortdesc) == false) {
            return false;
        }
    }
    else if (strcmp(sort, "Last-Modified") == 0) {
        //swap order
        sortdesc = sortdesc == false
            ? true
            : false;
        if (mpd_search_add_sort_name(partition_state->conn, "Last-Modified", sortdesc) == false) {
            return false;
        }
    }
    else if (strcmp(sort, "Added") == 0) {
        //swap order
        sortdesc = sortdesc == false
            ? true
            : false;
        if (mpd_search_add_sort_name(partition_state->conn, "Added", sortdesc) == false) {
            return false;
        }
    }
    else if (strcmp(sort, "Priority") == 0) {
        if (mpd_search_add_sort_name(partition_state->conn, "prio", sortdesc) == false) {
            return false;
        }
    }
    else {
        MYMPD_LOG_WARN(partition_state->name, "Unknown sort tag: %s", sort);
    }

    unsigned real_limit = limit == 0 ? offset + MPD_QUEUE_LENGTH_MAX : offset + limit;
    if (mympd_client_add_search_window(partition_state->conn, offset, real_limit) == false) {
        return false;
    }
    return true;
}

/**
 * Prints a queue entry as an json object string
 * @param mympd_state pointer to mympd_state
 * @param partition_state pointer to partition state
 * @param buffer already allocated sds string to append the response
 * @param tagcols columns to print
 * @param print_stickers Print stickers?
 * @param song pointer to mpd song struct
 * @return pointer to buffer
 */
sds print_queue_entry(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state,
        sds buffer, const struct t_fields *tagcols, bool print_stickers, struct mpd_song *song)
{
    buffer = sdscatlen(buffer, "{", 1);
    buffer = tojson_uint(buffer, "id", mpd_song_get_id(song), true);
    buffer = tojson_uint(buffer, "Pos", mpd_song_get_pos(song), true);
    buffer = tojson_uint(buffer, "Priority", mpd_song_get_prio(song), true);
    const struct mpd_audio_format *audioformat = mpd_song_get_audio_format(song);
    buffer = printAudioFormat(buffer, audioformat);
    buffer = sdscatlen(buffer, ",", 1);
    buffer = print_song_tags(buffer, partition_state->mpd_state, &tagcols->mpd_tags, song);
    const char *uri = mpd_song_get_uri(song);
    buffer = sdscatlen(buffer, ",", 1);
    if (is_streamuri(uri) == true) {
        sds webradio = mympd_api_webradio_from_uri_tojson(mympd_state, uri);
        if (sdslen(webradio) > 0) {
            buffer = sdscat(buffer, "\"webradio\":");
            buffer = sdscatsds(buffer, webradio);
            buffer = sdscatlen(buffer, ",", 1);
            buffer = tojson_char(buffer, "Type", "webradio", false);
        }
        else {
            buffer = tojson_char(buffer, "Type", "stream", false);
        }
        FREE_SDS(webradio);
    }
    else {
        buffer = tojson_char(buffer, "Type", "song", false);
    }
    if (print_stickers == true) {
        buffer = mympd_api_sticker_get_print_batch(buffer, mympd_state->stickerdb, STICKER_TYPE_SONG, uri, &tagcols->stickers);
    }
    buffer = sdscatlen(buffer, "}", 1);
    return buffer;
}
