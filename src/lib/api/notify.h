/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD API broadcast handling
 */

#ifndef MYMPD_API_NOTIFY_H
#define MYMPD_API_NOTIFY_H

#include "dist/sds/sds.h"

void ws_notify(sds message, const char *partition);
void ws_notify_client(sds message, unsigned request_id);
void ws_script_dialog(sds message, unsigned request_id);

#endif
