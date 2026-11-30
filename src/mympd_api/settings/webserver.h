/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD settings pushed to webserver
 */

#ifndef MYMPD_API_SETTINGS_WEBSERVER_H
#define MYMPD_API_SETTINGS_WEBSERVER_H

#include "src/lib/config/mympd_state.h"

bool settings_to_webserver(struct t_mympd_state *mympd_state);

#endif
