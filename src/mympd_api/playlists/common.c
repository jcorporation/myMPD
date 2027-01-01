/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlists API for albums
 */

#include "src/mympd_api/playlists/common.h"
#include "src/lib/json/json_print.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/utility.h"
#include "src/mympd_api/sticker.h"
#include "src/mympd_client/stickerdb/connection.h"
#include "src/mympd_client/stickerdb/stickerdb.h"
#include "src/mympd_client/tags.h"

/**
 * Appends a playlist entry to buffer
 * @param buffer already allocated sds string to append the response
 * @param song mpd song to print
 * @param pos position in playlist
 * @param stickers print stickers?
 * @param partition_state pointer to partition state
 * @param stickerdb pointer to stickerdb state
 * @param tagcols columns to print
 * @param last_played_max played time from last played song
 * @param last_played_song_uri last played song uri
 * @param last_played_pos last played position in playlist
 * @param last_played_song_title last played song title tag
 * @return pointer to buffer
 */
sds print_plist_entry(sds buffer, struct mpd_song *song, unsigned pos, bool stickers,
        struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        const struct t_fields *tagcols, time_t *last_played_max, sds *last_played_song_uri,
        unsigned *last_played_pos, sds *last_played_song_title)
{
    const char *uri = mpd_song_get_uri(song);
    buffer = sdscatlen(buffer, "{", 1);
    buffer = is_streamuri(uri) == true
        ? tojson_char(buffer, "Type", "stream", true)
        : tojson_char(buffer, "Type", "song", true);
    buffer = tojson_uint(buffer, "Pos", pos, true);
    buffer = print_song_tags(buffer, partition_state->mpd_state, &tagcols->mpd_tags, song);
    if (stickers == true) {
        struct t_sticker sticker;
        if (stickerdb_get_all_batch(stickerdb, STICKER_TYPE_SONG, uri, &sticker, false) != NULL) {
            buffer = mympd_api_sticker_print(buffer, &sticker, &tagcols->stickers);
            if (sticker.mympd[STICKER_LAST_PLAYED] > *last_played_max) {
                *last_played_max = (time_t)sticker.mympd[STICKER_LAST_PLAYED];
                *last_played_pos = pos;
                *last_played_song_uri = sds_replace(*last_played_song_uri, uri);
                sdsclear(*last_played_song_title);
                *last_played_song_title = mympd_client_get_tag_value_string(song, MPD_TAG_TITLE, *last_played_song_title);
            }
            sticker_struct_clear(&sticker);
        }
        else {
            buffer = mympd_api_sticker_print_error(buffer, uri);
        }
    }
    buffer = sdscatlen(buffer, "}", 1);
    return buffer;
}
