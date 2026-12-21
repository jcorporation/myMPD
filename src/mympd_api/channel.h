/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD channel API
 */

#ifndef MYMPD_API_CHANNEL_H
#define MYMPD_API_CHANNEL_H

#include "dist/sds/sds.h"

struct t_partition_state;

sds mympd_api_channel_list(struct t_partition_state *partition_state, sds buffer, unsigned request_id, unsigned offset, unsigned limit);
sds mympd_api_channel_messages_read(struct t_partition_state *partition_state, sds buffer, unsigned request_id);

#endif
