/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD partition settings API
 */

#ifndef MYMPD_API_SETTINGS_PARTITIONS_H
#define MYMPD_API_SETTINGS_PARTITIONS_H

#include "dist/sds/sds.h"
#include "src/config/partition_state.h"
#include "src/lib/json/json_query.h"
#include "src/lib/validate.h"

/**
 * Reads scalar partition settings from their state files.
 * @param partition_state partition state to update
 */
void mympd_api_settings_statefiles_partition_read(struct t_partition_state *partition_state);
bool mympd_api_settings_partition_set(const char *path, sds key, sds value, enum json_vtype vtype, validate_callback vcb, void *userdata, struct t_json_parse_error *error);

#endif
