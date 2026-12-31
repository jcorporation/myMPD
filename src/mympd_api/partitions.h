/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD partitions API
 */

#ifndef MYMPD_API_PARTITIONS_H
#define MYMPD_API_PARTITIONS_H

#include "src/config/mympd_state.h"
#include "src/lib/sds/sds_array.h"

bool mympd_api_partition_cleanup(struct t_mympd_state *mympd_state);
sds mympd_api_partition_list(struct t_mympd_state *mympd_state, sds buffer, unsigned request_id, unsigned offset, unsigned limit);
bool mympd_api_partition_new(struct t_partition_state *partition_state, sds partition, sds *error);
bool mympd_api_partition_outputs_move(struct t_partition_state *partition_state, struct t_sds_array *outputs, sds *error);
sds mympd_api_partition_rm(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state, sds buffer, unsigned request_id, sds partition);

#endif
