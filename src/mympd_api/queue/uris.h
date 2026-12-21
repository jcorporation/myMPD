/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD queue API for albums
 */

#ifndef MYMPD_API_QUEUE_URIS_H
#define MYMPD_API_QUEUE_URIS_H

#include "dist/sds/sds.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep"

#include <stdbool.h>

struct t_partition_state;
struct t_cache;
struct t_list;
struct t_sds_array;
struct t_stickerdb_state;

bool mympd_api_queue_append_uri_tags(struct t_partition_state *partition_state, sds uri, struct t_list *tags, sds *error);
bool mympd_api_queue_insert_uri_tags(struct t_partition_state *partition_state, sds uri,
        struct t_list *tags, unsigned to, unsigned whence, sds *error);

bool mympd_api_queue_insert_uri_resume(struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        sds uri, unsigned to, unsigned whence, sds *error);
bool mympd_api_queue_append_uri_resume(struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        sds uri, sds *error);
bool mympd_api_queue_replace_uri_resume(struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        sds uri, sds *error);
bool mympd_api_queue_replace_uri_tags(struct t_partition_state *partition_state, sds uri, struct t_list *tags, sds *error);

bool mympd_api_queue_append(struct t_partition_state *partition_state, struct t_sds_array *uris, sds *error);
bool mympd_api_queue_insert(struct t_partition_state *partition_state, struct t_sds_array *uris, unsigned to, unsigned whence, sds *error);
bool mympd_api_queue_replace(struct t_partition_state *partition_state, struct t_sds_array *uris, sds *error);

#endif
