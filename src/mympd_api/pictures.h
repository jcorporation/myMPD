/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD pictures API
 */

#ifndef MYMPD_API_PICTURES_H
#define MYMPD_API_PICTURES_H

#include "dist/sds/sds.h"

sds mympd_api_settings_picture_list(sds workdir, sds buffer, unsigned request_id, sds subdir, unsigned offset, unsigned limit);

#endif
