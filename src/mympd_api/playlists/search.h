/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlists API for searches
 */

#ifndef MYMPD_API_PLAYLISTS_SEARCH_H
#define MYMPD_API_PLAYLISTS_SEARCH_H

#include "dist/sds/sds.h"

#include <stdbool.h>

struct t_partition_state;
struct t_stickerdb_state;
struct t_cache;
struct t_fields;
struct t_sds_array;

bool mympd_api_playlist_content_insert_search(struct t_partition_state *partition_state, sds expression, sds plist, unsigned to,
        const char *sort, bool sort_desc, sds *error);
bool mympd_api_playlist_content_append_search(struct t_partition_state *partition_state, sds expression, sds plist,
        const char *sort, bool sort_desc, sds *error);
bool mympd_api_playlist_content_replace_search(struct t_partition_state *partition_state, sds expression, sds plist,
        const char *sort, bool sort_desc, sds *error);

#endif
