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
#include "src/config/mympd_state.h"

bool mympd_api_settings_view_save(struct t_mympd_state *mympd_state, sds view, sds mode, sds fields);
/** Adds or updates a named layout profile. */
bool mympd_api_settings_view_profile_save(struct t_mympd_state *mympd_state, sds view, sds name, sds mode, sds fields);
/** Deletes a named layout profile. */
bool mympd_api_settings_view_profile_delete(struct t_mympd_state *mympd_state, sds view, sds name);
/** Appends saved profiles to the settings response. */
sds mympd_api_settings_view_profiles_print(struct t_mympd_state *mympd_state, sds buffer);
/** Loads named layout profiles from the state file. */
void mympd_api_settings_view_profiles_read(struct t_mympd_state *mympd_state);

#endif
