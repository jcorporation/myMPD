/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Unified overview items API
 */

#ifndef MYMPD_API_OVERVIEW_H
#define MYMPD_API_OVERVIEW_H

#include "dist/sds/sds.h"
#include "src/lib/list/list.h"

#include <stdbool.h>

struct t_json_parse_error;

/** Limits for overview page identifiers and collections. */
enum overview_limits {
    OVERVIEW_PAGE_ID_MAX = 64, //!< Maximum validated page identifier length.
    OVERVIEW_ITEMS_MAX = 99,   //!< Maximum number of generic items stored for one page.
};

void mympd_api_overview_pages_clear(struct t_list *pages);
struct t_list *mympd_api_overview_page_get(struct t_list *pages, const char *page_id, bool create);
bool mympd_api_overview_item_save(struct t_list *pages, const char *page_id, bool replace,
        unsigned pos, sds item);
bool mympd_api_overview_item_move(struct t_list *pages, const char *page_id, unsigned from, unsigned to);
bool mympd_api_overview_item_delete(struct t_list *pages, const char *page_id, unsigned pos);
bool mympd_api_overview_page_init(struct t_list *pages, const char *page_id, sds request,
        struct t_json_parse_error *parse_error, bool *created);
void mympd_api_overview_page_remove(struct t_list *pages, const char *page_id);
sds mympd_api_overview_page_init_response(struct t_list *pages, const char *page_id, sds buffer,
        unsigned request_id);
sds mympd_api_overview_item_list(struct t_list *pages, const char *page_id, sds buffer,
        unsigned request_id, unsigned offset, unsigned limit);
sds mympd_api_overview_item_get(struct t_list *pages, const char *page_id, sds buffer,
        unsigned request_id, unsigned pos);
bool mympd_api_overview_file_read(struct t_list *pages, sds workdir);
bool mympd_api_overview_file_save(struct t_list *pages, sds workdir);
void mympd_api_overview_notify(const char *page_id);

#endif
