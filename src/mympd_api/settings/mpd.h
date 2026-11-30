/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD MPD connection settings and options
 */

#ifndef MYMPD_API_SETTINGS_MPD_H
#define MYMPD_API_SETTINGS_MPD_H

#include "dist/sds/sds.h"
#include "src/lib/json/json_query.h"
#include "src/lib/validate.h"

bool mympd_api_settings_mpd_options_set(const char *path, sds key, sds value, enum json_vtype vtype, validate_callback vcb, void *userdata, struct t_json_parse_error *error);
bool mympd_api_settings_connection_save(const char *path, sds key, sds value, enum json_vtype vtype, validate_callback vcb, void *userdata, struct t_json_parse_error *error);

#endif
