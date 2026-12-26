/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD settings common functions
 */

#ifndef MYMPD_API_SETTINGS_COMMON_H
#define MYMPD_API_SETTINGS_COMMON_H

#include "dist/sds/sds.h"
#include "src/config/mympd_state.h"
#include "src/lib/json/json_query.h"

const char *mympd_api_statefile_name(const char *key);
void set_invalid_value(struct t_json_parse_error *error, const char *path, sds key, sds value, const char *message);
void set_invalid_field(struct t_json_parse_error *error, const char *path, sds key);
void enable_set_conn_options(struct t_mympd_state *mympd_state);

#endif
