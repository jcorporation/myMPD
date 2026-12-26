/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD home screen API
 */

#ifndef MYMPD_API_HOME_H
#define MYMPD_API_HOME_H

#include "dist/sds/sds.h"
#include "src/lib/list/list.h"
#include <stdbool.h>

struct t_json_parse_error;

bool mympd_api_home_icon_move(struct t_list *home_list, unsigned from, unsigned to);
bool mympd_api_home_layout_save(struct t_list *home_list, sds request,
        struct t_json_parse_error *parse_error);
bool mympd_api_home_icon_delete(struct t_list *home_list, unsigned pos);
bool mympd_api_home_item_save(struct t_list *home_list, bool replace, unsigned oldpos, sds item);
sds mympd_api_home_icon_list(struct t_list *home_list, sds buffer, unsigned request_id,
        unsigned offset, unsigned limit);
sds mympd_api_home_icon_get(struct t_list *home_list, sds buffer, unsigned request_id, unsigned pos);
bool mympd_api_home_file_read(struct t_list *home_list, sds workdir);
bool mympd_api_home_file_save(struct t_list *home_list, sds workdir);

#endif
