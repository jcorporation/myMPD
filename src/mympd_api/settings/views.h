/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD views settings API
 */

#ifndef MYMPD_API_SETTINGS_VIEWS_H
#define MYMPD_API_SETTINGS_VIEWS_H

#include "dist/sds/sds.h"
#include "src/lib/config/mympd_state.h"

bool mympd_api_settings_view_save(struct t_mympd_state *mympd_state, sds view, sds mode, sds cols);

#endif
