/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD settings printAPI
 */

#ifndef MYMPD_API_SETTINGS_PRINT_H
#define MYMPD_API_SETTINGS_PRINT_H

#include "dist/sds/sds.h"
#include "src/lib/config/mympd_state.h"

sds mympd_api_settings_get(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state, sds buffer, unsigned request_id);

#endif
