/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD queue functions.
 */

#ifndef MYMPD_MPD_CLIENT_QUEUE_H
#define MYMPD_MPD_CLIENT_QUEUE_H

#include "src/lib/config/mympd_state.h"

bool mympd_client_queue_play_newly_inserted(struct t_partition_state *partition_state, sds *error);
bool mympd_client_queue_check_start_play(struct t_partition_state *partition_state, bool play, sds *error);
bool mympd_client_queue_clear(struct t_partition_state *partition_state, sds *error);
void mympd_client_queue_status_update(struct t_partition_state *partition_state);
sds mympd_client_queue_status_print(struct t_partition_state *partition_state, struct t_cache *album_cache, sds buffer);

#endif
