/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD database helper functions
 */

#ifndef MYMPD_MPD_CLIENT_DATABASE_H
#define MYMPD_MPD_CLIENT_DATABASE_H

#include <stdbool.h>
#include <time.h>

struct t_partition_state;

/** Result of checking whether an MPD song URI exists. */
enum mympd_song_exists_result {
    MPD_SONG_EXISTS,
    MPD_SONG_NOT_FOUND,
    MPD_SONG_CHECK_ERROR,
};

time_t mympd_client_get_db_mtime(struct t_partition_state *partition_state);
enum mympd_song_exists_result mympd_client_song_exists(struct t_partition_state *partition_state, const char *uri);

#endif
