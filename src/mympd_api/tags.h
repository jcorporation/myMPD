/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD browse database API
 */

#ifndef MYMPD_API_TAGS_H
#define MYMPD_API_TAGS_H

#include "dist/sds/sds.h"

#include <stdbool.h>

struct t_partition_state;

sds mympd_api_tag_list(struct t_partition_state *partition_state, sds buffer,
        unsigned request_id, sds searchstr, sds tag, unsigned offset, unsigned limit, bool sortdesc);

#endif
