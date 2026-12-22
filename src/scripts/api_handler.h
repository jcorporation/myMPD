/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Scripts thread API handler
 */

#ifndef MYMPD_SCRIPTS_API_HANDLER_H
#define MYMPD_SCRIPTS_API_HANDLER_H

#include "src/scripts/util.h"

struct t_work_request;

void scripts_api_handler(struct t_scripts_state *scripts_state, struct t_work_request *request);

#endif
