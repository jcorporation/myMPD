/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD sticker functions
 */

#ifndef MYMPD_MPD_CLIENT_STICKERDB_CONNECTION_H
#define MYMPD_MPD_CLIENT_STICKERDB_CONNECTION_H

#include "src/lib/mpdclient.h"  // IWYU pragma: keep

#include <stdbool.h>

struct t_stickerdb_state;

bool stickerdb_connect(struct t_stickerdb_state *stickerdb);
void stickerdb_disconnect(struct t_stickerdb_state *stickerdb);
bool stickerdb_idle(struct t_stickerdb_state *stickerdb);
bool stickerdb_enter_idle(struct t_stickerdb_state *stickerdb);
bool stickerdb_exit_idle(struct t_stickerdb_state *stickerdb);

#endif
