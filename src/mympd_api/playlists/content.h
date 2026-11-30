/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlist contents API
 */

#ifndef MYMPD_API_PLAYLISTS_CONTENT_H
#define MYMPD_API_PLAYLISTS_CONTENT_H

#include "dist/sds/sds.h"
#include "src/lib/sds/sds_array.h"
#include "src/mympd_api/playlists/common.h"

#include <stdbool.h>

struct t_partition_state;
struct t_stickerdb_state;
struct t_cache;
struct t_fields;
struct t_int_array;
struct t_sds_array;

bool mympd_api_playlist_content_move_to_playlist(struct t_partition_state *partition_state, sds src_plist, sds dst_plist,
        struct t_int_array *positions, unsigned mode, sds *error);
bool mympd_api_playlist_copy(struct t_partition_state *partition_state,
        struct t_sds_array *src_plists, sds dst_plist, enum plist_copy_modes mode, sds *error);
sds mympd_api_playlist_content_search(struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        sds buffer, unsigned request_id, sds plist, unsigned offset, unsigned limit, sds expression, const struct t_fields *tagcols);
bool mympd_api_playlist_content_move(struct t_partition_state *partition_state, sds plist, unsigned from, unsigned to, sds *error);
bool mympd_api_playlist_content_rm_range(struct t_partition_state *partition_state, sds plist, unsigned start, int end, sds *error);
bool mympd_api_playlist_content_rm_positions(struct t_partition_state *partition_state, sds plist, struct t_int_array *positions, sds *error);

#endif
