/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD queue API for albums
 */

#ifndef MYMPD_API_QUEUE_ALBUM_H
#define MYMPD_API_QUEUE_ALBUM_H

#include "dist/sds/sds.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep"

#include <stdbool.h>

struct t_fields;
struct t_mympd_state;
struct t_partition_state;

bool add_queue_search_adv_params(struct t_partition_state *partition_state,
        sds sort, bool sortdesc, unsigned offset, unsigned limit);
sds print_queue_entry(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state,
        sds buffer, const struct t_fields *tagcols, bool print_stickers, struct mpd_song *song);

#endif
