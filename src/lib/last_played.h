/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Last played implementation
 */

#ifndef MYMPD_LAST_PLAYED_H
#define MYMPD_LAST_PLAYED_H

#include <stdbool.h>

struct t_partition_state;

bool last_played_file_save(struct t_partition_state *partition_state);
bool last_played_file_read(struct t_partition_state *partition_state);

#endif
