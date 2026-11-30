/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD API playlists common functions
 */

#ifndef MYMPD_API_PLAYLISTS_COMMON_H
#define MYMPD_API_PLAYLISTS_COMMON_H

#include "dist/sds/sds.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep

struct t_partition_state;
struct t_stickerdb_state;
struct t_fields;

/**
 * Playlist copy mode
 */
enum plist_copy_modes {
    PLAYLIST_COPY_APPEND = 0,
    PLAYLIST_COPY_INSERT,
    PLAYLIST_COPY_REPLACE,
    PLAYLIST_MOVE_APPEND,
    PLAYLIST_MOVE_INSERT,
};

sds print_plist_entry(sds buffer, struct mpd_song *song, unsigned pos, bool stickers,
        struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        const struct t_fields *tagcols, time_t *last_played_max, sds *last_played_song_uri,
        unsigned *last_played_pos, sds *last_played_song_title);

#endif
