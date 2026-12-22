/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Some MPD shortcuts
 */

#ifndef MYMPD_MPD_CLIENT_SHORTCUTS_H
#define MYMPD_MPD_CLIENT_SHORTCUTS_H

#include "dist/sds/sds.h"

#include <stdbool.h>

struct t_cache;
struct t_list;
struct t_partition_state;
struct t_sds_array;

bool mympd_client_command_list_end_check(struct t_partition_state *partition_state);

bool mympd_client_add_album_to_queue(struct t_partition_state *partition_state, struct t_cache *album_cache,
    sds album_id, unsigned to, unsigned whence, sds *error);

bool mympd_client_add_uris_to_queue(struct t_partition_state *partition_state, struct t_sds_array *uris,
        unsigned to, unsigned whence, sds *error);
bool mympd_client_add_uri_list_to_queue(struct t_partition_state *partition_state, struct t_list *uris,
        unsigned to, unsigned whence, sds *error);

bool mympd_client_add_albums_to_queue(struct t_partition_state *partition_state, struct t_cache *album_cache,
    struct t_sds_array *albumids, unsigned to, unsigned whence, sds *error);
bool mympd_client_add_album_list_to_queue(struct t_partition_state *partition_state, struct t_cache *album_cache,
    struct t_list *albumids, unsigned to, unsigned whence, sds *error);

#endif
