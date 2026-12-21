/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD mounts API
 */

#ifndef MYMPD_API_MOUNTS_H
#define MYMPD_API_MOUNTS_H

#include "dist/sds/sds.h"

struct t_partition_state;

sds mympd_api_mounts_list(struct t_partition_state *partition_state, sds buffer, unsigned request_id, unsigned offset, unsigned limit);
sds mympd_api_mounts_neighbor_list(struct t_partition_state *partition_state, sds buffer, unsigned request_id, unsigned offset, unsigned limit);
sds mympd_api_mounts_urlhandler_list(struct t_partition_state *partition_state, sds buffer, unsigned request_id, unsigned offset, unsigned limit);

#endif
