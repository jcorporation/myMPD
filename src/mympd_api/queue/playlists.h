/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD queue API for playlists
 */

#ifndef MYMPD_API_QUEUE_PLAYLIST_H
#define MYMPD_API_QUEUE_PLAYLIST_H

#include "dist/sds/sds.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep"

#include <stdbool.h>

struct t_partition_state;
struct t_cache;
struct t_sds_array;

bool mympd_api_queue_insert_plist_range(struct t_partition_state *partition_state, sds plist,
        unsigned to, unsigned whence, unsigned start, int end, sds *error);
bool mympd_api_queue_append_plist_range(struct t_partition_state *partition_state, sds plist,
        unsigned start, int end, sds *error);
bool mympd_api_queue_replace_plist_range(struct t_partition_state *partition_state, sds plist,
        unsigned start, int end, sds *error);
bool mympd_api_queue_append_plists(struct t_partition_state *partition_state, struct t_sds_array *plists, sds *error);
bool mympd_api_queue_insert_plists(struct t_partition_state *partition_state, struct t_sds_array *plists, unsigned to, unsigned whence, sds *error);
bool mympd_api_queue_replace_plists(struct t_partition_state *partition_state, struct t_sds_array *plists, sds *error);

#endif
