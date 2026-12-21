/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD folderart API
 */

#ifndef MYMPD_API_FOLDERART_H
#define MYMPD_API_FOLDERART_H

#include "dist/sds/sds.h"

struct t_mympd_state;
struct t_partition_state;

sds mympd_api_folderart(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state,
        sds buffer, unsigned request_id, unsigned long conn_id, sds path);

#endif
