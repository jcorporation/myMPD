/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Embedded image functions for ID3
 */

#ifndef MYMPD_WEB_SERVER_ALBUMART_ID3_H
#define MYMPD_WEB_SERVER_ALBUMART_ID3_H

#include "dist/sds/sds.h"
#include <stdbool.h>

bool handle_coverextract_id3(sds cachedir, const char *uri, const char *media_file, sds *binary, bool covercache, int offset);

#endif
