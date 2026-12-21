/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlists API for albums
 */

#ifndef MYMPD_API_PLAYLISTS_ALBUMS_H
#define MYMPD_API_PLAYLISTS_ALBUMS_H

#include "dist/sds/sds.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep

#include <stdbool.h>

struct t_cache;
struct t_partition_state;
struct t_sds_array;

bool mympd_api_playlist_content_append_albums(struct t_partition_state *partition_state, struct t_cache *album_cache,
                sds plist, struct t_sds_array *albumids, sds *error);
bool mympd_api_playlist_content_insert_albums(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds plist, struct t_sds_array *albumids, unsigned to, sds *error);
bool mympd_api_playlist_content_replace_albums(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds plist, struct t_sds_array *albumids, sds *error);
bool mympd_api_playlist_content_append_album_tag(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds plist, sds albumid, enum mpd_tag_type tag, sds value, sds *error);
bool mympd_api_playlist_content_insert_album_tag(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds plist, sds albumid, enum mpd_tag_type tag, sds value, unsigned to, sds *error);
bool mympd_api_playlist_content_replace_album_tag(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds plist, sds albumid, enum mpd_tag_type tag, sds value, sds *error);

#endif
