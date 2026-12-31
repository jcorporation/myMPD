/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Smart playlist generation
 */

#ifndef MYMPD_MPD_WORKER_SMARTPLS_H
#define MYMPD_MPD_WORKER_SMARTPLS_H

#include "dist/sds/sds.h"
#include "src/mympd_worker/state.h"

#include <stdbool.h>

bool mympd_worker_smartpls_update_all(struct t_mympd_worker_state *mympd_worker_state, bool force);
bool mympd_worker_smartpls_update(struct t_mympd_worker_state *mympd_worker_state, const char *playlist, sds *error);

#endif
