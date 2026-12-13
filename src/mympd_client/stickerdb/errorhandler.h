/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD sticker functions
 */

#ifndef MYMPD_MPD_CLIENT_STICKERDB_ERRORHANDLER_H
#define MYMPD_MPD_CLIENT_STICKERDB_ERRORHANDLER_H

#include "src/lib/mpdclient.h"  // IWYU pragma: keep

#include <stdbool.h>

struct t_stickerdb_state;

bool stickerdb_check_error_and_recover(struct t_stickerdb_state *stickerdb, const char *command);

#endif
