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

#include <stdbool.h>

const char *mympd_api_statefile_name(const char *key);
bool mympd_api_settings_statefile_write(sds workdir, const char *dir, const char *filename, sds value, const char *partition);
void set_invalid_value(struct t_json_parse_error *error, const char *path, sds key, sds value, const char *message);
void set_invalid_field(struct t_json_parse_error *error, const char *path, sds key);
void enable_set_conn_options(struct t_mympd_state *mympd_state);

#endif
