/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD queue API for playlist content
 */

#ifndef MYMPD_API_QUEUE_CONTENT_H
#define MYMPD_API_QUEUE_CONTENT_H

#include "dist/sds/sds.h"

#include <stdbool.h>

struct t_partition_state;
struct t_int_array;

bool mympd_api_queue_prio_set(struct t_partition_state *partition_state, struct t_int_array *song_ids, unsigned priority, sds *error);
bool mympd_api_queue_prio_set_highest(struct t_partition_state *partition_state, struct t_int_array *song_ids, sds *error);
bool mympd_api_queue_rm_song_ids(struct t_partition_state *partition_state, struct t_int_array *song_ids, sds *error);
bool mympd_api_queue_move_relative(struct t_partition_state *partition_state, struct t_int_array *song_ids, unsigned to, unsigned whence, sds *error);

#endif
