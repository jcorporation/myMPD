/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Unified overview items API
 */

#include "compile_time.h"
#include "src/mympd_api/overview.h"

#include "src/config/state_files.h"
#include "src/lib/api/notify.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_query.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/lib/sds/sds_json.h"
#include "src/lib/validate.h"

#include <errno.h>

/**
 * Validates a page id used to scope overview item collections.
 * @param page_id page id
 * @return true if it is a valid page id
 */
bool vcb_isoverviewpageid(sds page_id) {
    size_t len = sdslen(page_id);
    if (len == 0 || len > OVERVIEW_PAGE_ID_MAX) {
        return false;
    }
    char first = page_id[0];
    if ((first < 'A' || first > 'Z') && (first < 'a' || first > 'z') &&
        (first < '0' || first > '9'))
    {
        return false;
    }
    for (size_t i = 0; i < len; i++) {
        char c = page_id[i];
        if ((c < 'A' || c > 'Z') && (c < 'a' || c > 'z') &&
            (c < '0' || c > '9') && c != '-' && c != '_')
        {
            return false;
        }
    }
    return true;
}

/**
 * Gets an overview collection by page id and optionally creates it.
 * @param pages list of page collections
 * @param page_id page id
 * @param create create the collection when absent
 * @return page item list or NULL
 */
struct t_list *mympd_api_overview_page_get(struct t_list *pages, const char *page_id, bool create) {
    struct t_list_node *page = list_get_node(pages, page_id);
    if (page != NULL) {
        return page->user_data;
    }
    if (create == false) {
        return NULL;
    }
    struct t_list *items = list_new();
    if (list_push(pages, page_id, 0, NULL, items) == false) {
        list_free(items);
        return NULL;
    }
    return items;
}

/**
 * Frees all page item lists and their page nodes.
 * @param pages list of page collections
 */
void mympd_api_overview_pages_clear(struct t_list *pages) {
    struct t_list_node *page = pages->head;
    while (page != NULL) {
        list_free(page->user_data);
        page = page->next;
    }
    list_clear(pages);
}

/**
 * Validates a generic overview item object. The backend only interprets its type discriminator.
 * @param item serialized item
 * @return true if it is a valid item
 */
static bool overview_item_valid(sds item) {
    sds type = NULL;
    struct t_json_parse_error error;
    json_parse_error_init(&error);
    bool valid = sdslen(item) <= LINE_LENGTH_MAX - 128 &&
        validate_json_object(item) == true &&
        json_get_string(item, "$.type", 1, JSONRPC_STR_MAX, &type, vcb_istext, &error) == true;
    FREE_SDS(type);
    json_parse_error_clear(&error);
    return valid;
}

/**
 * Adds or replaces an overview item.
 * @param pages list of page collections
 * @param page_id page id
 * @param replace replace an existing item
 * @param oldpos position of the item to replace
 * @param item serialized JSON item
 * @return true on success
 */
bool mympd_api_overview_item_save(struct t_list *pages, const char *page_id, bool replace,
        unsigned oldpos, sds item)
{
    if (overview_item_valid(item) == false) {
        return false;
    }
    struct t_list *items = mympd_api_overview_page_get(pages, page_id, replace == false);
    if (items == NULL || (replace == false && items->length >= OVERVIEW_ITEMS_MAX)) {
        return false;
    }
    return replace == true
        ? list_replace(items, oldpos, item, 0, NULL, NULL)
        : list_push(items, item, 0, NULL, NULL);
}

/**
 * Moves an item within its page collection.
 * @param pages list of page collections
 * @param page_id page id
 * @param from source position
 * @param to destination position
 * @return true on success
 */
bool mympd_api_overview_item_move(struct t_list *pages, const char *page_id, unsigned from, unsigned to) {
    struct t_list *items = mympd_api_overview_page_get(pages, page_id, false);
    return items != NULL && from == to && from < items->length
        ? true
        : items != NULL && list_move_node(items, from, to);
}

/**
 * Removes an item from its page collection.
 * @param pages list of page collections
 * @param page_id page id
 * @param pos item position
 * @return true on success
 */
bool mympd_api_overview_item_delete(struct t_list *pages, const char *page_id, unsigned pos) {
    struct t_list *items = mympd_api_overview_page_get(pages, page_id, false);
    return items != NULL && list_remove_node(items, pos);
}

/**
 * Parses and validates one generic page-init item.
 * @param path JSON path
 * @param key JSON array key
 * @param value JSON value
 * @param vtype JSON value type
 * @param vcb validation callback
 * @param userdata pointer to temporary item list
 * @param error JSON parse error
 * @return true on success
 */
static bool overview_page_init_item_parse_cb(const char *path, sds key, sds value,
        enum json_vtype vtype, validate_callback vcb, void *userdata,
        struct t_json_parse_error *error)
{
    (void) path;
    (void) key;
    (void) vcb;
    (void) error;
    struct t_list *items = userdata;
    if (vtype != JSON_TOK_OBJECT || items->length >= OVERVIEW_ITEMS_MAX ||
        overview_item_valid(value) == false)
    {
        return false;
    }
    return list_push(items, value, 0, NULL, NULL);
}

/**
 * Initializes a page collection only if it does not already exist.
 * All input items are validated before the collection is added, so failure leaves page state unchanged.
 * @param pages list of page collections
 * @param page_id page id
 * @param request JSON-RPC request
 * @param parse_error JSON parse error
 * @param created true when a new collection was created
 * @return true on successful initialization or when the page already exists
 */
bool mympd_api_overview_page_init(struct t_list *pages, const char *page_id, sds request,
        struct t_json_parse_error *parse_error, bool *created)
{
    *created = false;
    struct t_list *initial_items = list_new();
    bool valid = json_iterate_object(request, "$.params.items", overview_page_init_item_parse_cb,
        initial_items, NULL, NULL, OVERVIEW_ITEMS_MAX + 1, parse_error);
    if (valid == false) {
        list_free(initial_items);
        return false;
    }

    if (mympd_api_overview_page_get(pages, page_id, false) != NULL) {
        list_free(initial_items);
        return true;
    }
    if (list_push(pages, page_id, 0, NULL, initial_items) == false) {
        list_free(initial_items);
        return false;
    }
    *created = true;
    return true;
}

/**
 * Builds the authoritative result for a page-init request.
 * @param pages list of page collections
 * @param page_id page id
 * @param buffer response buffer
 * @param request_id JSON-RPC request id
 * @return response buffer
 */
sds mympd_api_overview_page_init_response(struct t_list *pages, const char *page_id, sds buffer,
        unsigned request_id)
{
    struct t_list *items = mympd_api_overview_page_get(pages, page_id, false);
    buffer = jsonrpc_respond_start(buffer, MYMPD_API_OVERVIEW_PAGE_INIT, request_id);
    buffer = tojson_char(buffer, "pageId", page_id, true);
    buffer = tojson_bool(buffer, "initialized", items != NULL, true);
    buffer = sdscat(buffer, "\"data\":[");
    unsigned returned = 0;
    struct t_list_node *item = items == NULL ? NULL : items->head;
    while (item != NULL) {
        if (returned++ > 0) {
            buffer = sdscatlen(buffer, ",", 1);
        }
        buffer = sdscatsds(buffer, item->key);
        item = item->next;
    }
    buffer = sdscatlen(buffer, "],", 2);
    buffer = tojson_uint(buffer, "returnedEntities", returned, false);
    return jsonrpc_end(buffer);
}

/**
 * Returns a page's items as a paginated JSON-RPC response.
 * @param pages list of page collections
 * @param page_id page id
 * @param buffer response buffer
 * @param request_id request id
 * @param offset first item
 * @param limit maximum number of items
 * @return response buffer
 */
sds mympd_api_overview_item_list(struct t_list *pages, const char *page_id, sds buffer,
        unsigned request_id, unsigned offset, unsigned limit)
{
    struct t_list *items = mympd_api_overview_page_get(pages, page_id, false);
    buffer = jsonrpc_respond_start(buffer, MYMPD_API_OVERVIEW_ITEM_LIST, request_id);
    buffer = tojson_char(buffer, "pageId", page_id, true);
    buffer = tojson_bool(buffer, "initialized", items != NULL, true);
    buffer = sdscat(buffer, "\"data\":[");
    unsigned returned = 0;
    struct t_list_node *item = items == NULL ? NULL : items->head;
    for (unsigned index = 0; item != NULL; index++, item = item->next) {
        if (index >= offset && index - offset < limit) {
            if (returned++ > 0) {
                buffer = sdscatlen(buffer, ",", 1);
            }
            buffer = sdscatsds(buffer, item->key);
        }
    }
    buffer = sdscatlen(buffer, "],", 2);
    buffer = tojson_uint(buffer, "returnedEntities", returned, true);
    buffer = tojson_uint(buffer, "offset", offset, true);
    buffer = tojson_uint(buffer, "limit", limit, false);
    return jsonrpc_end(buffer);
}

/**
 * Returns one item from a page collection.
 * @param pages list of page collections
 * @param page_id page id
 * @param buffer response buffer
 * @param request_id request id
 * @param pos item position
 * @return response buffer
 */
sds mympd_api_overview_item_get(struct t_list *pages, const char *page_id, sds buffer,
        unsigned request_id, unsigned pos)
{
    struct t_list *items = mympd_api_overview_page_get(pages, page_id, false);
    struct t_list_node *item = items == NULL ? NULL : list_node_at(items, pos);
    if (item == NULL) {
        return jsonrpc_respond_message(buffer, MYMPD_API_OVERVIEW_ITEM_GET, request_id,
            JSONRPC_FACILITY_GENERAL, JSONRPC_SEVERITY_ERROR, "Can not get overview item");
    }
    buffer = jsonrpc_respond_start(buffer, MYMPD_API_OVERVIEW_ITEM_GET, request_id);
    buffer = tojson_char(buffer, "pageId", page_id, true);
    buffer = sdscat(buffer, "\"data\":");
    buffer = sdscatsds(buffer, item->key);
    buffer = sdscatlen(buffer, ",", 1);
    buffer = tojson_uint(buffer, "returnedEntities", 1, false);
    return jsonrpc_end(buffer);
}

/**
 * Reads persisted page/item records.
 * @param pages list of page collections
 * @param workdir working directory
 * @return true when the state file was read
 */
bool mympd_api_overview_file_read(struct t_list *pages, sds workdir) {
    sds filepath = sdscatfmt(sdsempty(), "%S/%s/%s", workdir, DIR_WORK_STATE, FILENAME_OVERVIEW);
    errno = 0;
    FILE *fp = fopen(filepath, OPEN_FLAGS_READ);
    if (fp == NULL) {
        MYMPD_LOG_DEBUG(NULL, "Can not open file \"%s\"", filepath);
        if (errno != ENOENT) {
            MYMPD_LOG_ERRNO(NULL, errno);
        }
        FREE_SDS(filepath);
        return false;
    }
    sds line = sdsempty();
    while (sds_getline(fp, LINE_LENGTH_MAX, &line) >= 0) {
        sds page_id = NULL;
        sds item = NULL;
        struct t_json_parse_error error;
        json_parse_error_init(&error);
        bool valid = validate_json_object(line) == true &&
            json_get_string(line, "$.pageId", 1, OVERVIEW_PAGE_ID_MAX, &page_id,
                vcb_isoverviewpageid, &error) == true;
        if (valid == true) {
            item = json_get_key_as_sds(line, "$.item");
            valid = item != NULL && overview_item_valid(item);
        }
        if (valid == true) {
            struct t_list *items = mympd_api_overview_page_get(pages, page_id, true);
            valid = items != NULL && items->length < OVERVIEW_ITEMS_MAX &&
                list_push(items, item, 0, NULL, NULL);
        }
        if (valid == false) {
            MYMPD_LOG_WARN(NULL, "Skipping invalid overview item state record");
        }
        FREE_SDS(page_id);
        FREE_SDS(item);
        json_parse_error_clear(&error);
    }
    FREE_SDS(line);
    (void) fclose(fp);
    FREE_SDS(filepath);
    MYMPD_LOG_INFO(NULL, "Read overview items from disc");
    return true;
}

/**
 * Writes page/item records to the state file.
 * @param pages list of page collections
 * @param workdir working directory
 * @return true on success
 */
bool mympd_api_overview_file_save(struct t_list *pages, sds workdir) {
    sds data = sdsempty();
    for (struct t_list_node *page = pages->head; page != NULL; page = page->next) {
        struct t_list *items = page->user_data;
        for (struct t_list_node *item = items->head; item != NULL; item = item->next) {
            data = sdscat(data, "{\"pageId\":");
            data = sds_catjson(data, page->key, sdslen(page->key));
            data = sdscat(data, ",\"item\":");
            data = sdscatsds(data, item->key);
            data = sdscatlen(data, "}\n", 2);
        }
    }
    bool rc = state_file_write_sds(workdir, DIR_WORK_STATE, FILENAME_OVERVIEW, data);
    FREE_SDS(data);
    return rc;
}

/**
 * Sends the generic overview update event for one page.
 * @param page_id changed page id
 */
void mympd_api_overview_notify(const char *page_id) {
    sds message = jsonrpc_notify_start(sdsempty(), JSONRPC_EVENT_UPDATE_OVERVIEW);
    message = tojson_char(message, "pageId", page_id, false);
    message = sdscat(message, "}}");
    ws_notify(message, MPD_PARTITION_ALL);
    FREE_SDS(message);
}
