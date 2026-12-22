/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD API handler
 */

#ifndef MYMPD_API_HANDLER_H
#define MYMPD_API_HANDLER_H

#include "src/config/mympd_state.h"
#include "src/lib/api/request.h"

void mympd_api_handler(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state, struct t_work_request *request);
#endif
