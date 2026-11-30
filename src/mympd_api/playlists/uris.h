/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlists API for uris
 */

#ifndef MYMPD_API_PLAYLISTS_URIS_H
#define MYMPD_API_PLAYLISTS_URIS_H

#include "dist/sds/sds.h"

#include <stdbool.h>

struct t_partition_state;
struct t_sds_array;

bool mympd_api_playlist_content_append(struct t_partition_state *partition_state, sds plist, struct t_sds_array *uris, sds *error);
bool mympd_api_playlist_content_insert(struct t_partition_state *partition_state, sds plist, struct t_sds_array *uris, unsigned to, sds *error);
bool mympd_api_playlist_content_replace(struct t_partition_state *partition_state, sds plist, struct t_sds_array *uris, sds *error);

#endif
