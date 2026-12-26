/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD home icons API
 */

#include "compile_time.h"
#include "src/mympd_api/home.h"

#include "src/lib/json/json_print.h"
#include "src/lib/json/json_query.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"

#include "src/lib/validate.h"

#include "dist/mongoose/mongoose.h"

#include <errno.h>
#include <string.h>

/** A home item placement in the responsive grid. */
struct t_home_item_position {
    unsigned pos;      /**< Item index in the home list. */
    unsigned column;  /**< One-based grid column. */
    unsigned row;     /**< One-based grid row. */
    unsigned columns; /**< Grid column count used when saving. */
};

/** Parsed and validated placements for a complete home list. */
struct t_home_layout_positions {
    struct t_home_item_position positions[LIST_HOME_ICONS_MAX]; /**< Parsed placements. */
    bool seen[LIST_HOME_ICONS_MAX]; /**< Tracks unique, contiguous item indexes. */
    unsigned count; /**< Number of parsed placements. */
};

/**
 * Parses one home item position from the positions array
 * @param path JSON path
 * @param key JSON array key
 * @param value JSON value
 * @param vtype JSON value type
 * @param vcb validation callback
 * @param userdata pointer to position storage
 * @param error pointer to JSON parse error
 * @return true on success, else false
 */
static bool home_layout_position_parse_cb(const char *path, sds key, sds value,
        enum json_vtype vtype, validate_callback vcb, void *userdata,
        struct t_json_parse_error *error)
{
    (void) path;
    (void) key;
    (void) vcb;
    if (vtype != JSON_TOK_OBJECT) {
        return false;
    }

    struct t_home_layout_positions *layout = userdata;
    if (layout->count == LIST_HOME_ICONS_MAX) {
        return false;
    }

    struct t_home_item_position position;
    if (json_get_uint(value, "$.pos", 0, LIST_HOME_ICONS_MAX - 1, &position.pos, error) == false ||
        json_get_uint(value, "$.column", 1, LIST_HOME_ICONS_MAX, &position.column, error) == false ||
        json_get_uint(value, "$.row", 1, LIST_HOME_ICONS_MAX * 4, &position.row, error) == false ||
        json_get_uint(value, "$.columns", 1, LIST_HOME_ICONS_MAX, &position.columns, error) == false ||
        position.column > position.columns ||
        layout->seen[position.pos] == true)
    {
        return false;
    }

    layout->seen[position.pos] = true;
    layout->positions[layout->count++] = position;
    return true;
}

/**
 * Replaces the position property of a home item while preserving its other fields
 * @param item serialized home item
 * @param column grid column
 * @param row grid row
 * @param columns number of columns in the current grid
 * @return serialized home item with its updated position
 */
static sds home_item_set_position(const char *item, unsigned column, unsigned row,
        unsigned columns)
{
    struct mg_str item_json = mg_str_n(item, strlen(item));
    struct mg_str key;
    struct mg_str value;
    size_t offset = 0;
    bool first = true;
    sds updated_item = sdsnew("{");

    while ((offset = mg_json_next(item_json, offset, &key, &value)) != 0) {
        if (key.len == 10 && memcmp(key.buf, "\"position\"", 10) == 0) {
            continue;
        }
        if (first == false) {
            updated_item = sdscatlen(updated_item, ",", 1);
        }
        updated_item = sdscatlen(updated_item, key.buf, key.len);
        updated_item = sdscatlen(updated_item, ":", 1);
        updated_item = sdscatlen(updated_item, value.buf, value.len);
        first = false;
    }
    if (first == false) {
        updated_item = sdscatlen(updated_item, ",", 1);
    }
    updated_item = sdscatfmt(updated_item,
        "\"position\":{\"column\":%u,\"row\":%u,\"columns\":%u}}",
        column, row, columns);
    return updated_item;
}

/**
 * Saves positions for the complete home item list
 * @param home_list pointer to home list
 * @param request JSON-RPC request
 * @param parse_error pointer to JSON parse error
 * @return true on success, else false
 */
bool mympd_api_home_layout_save(struct t_list *home_list, sds request,
        struct t_json_parse_error *parse_error)
{
    struct t_home_layout_positions layout = {0};
    if (json_iterate_object(request, "$.params.positions", home_layout_position_parse_cb,
            &layout, NULL, NULL, LIST_HOME_ICONS_MAX + 1, parse_error) == false ||
        layout.count != home_list->length)
    {
        return false;
    }

    for (unsigned i = 0; i < layout.count; i++) {
        if (layout.seen[i] == false) {
            return false;
        }
    }

    for (unsigned i = 0; i < layout.count; i++) {
        struct t_home_item_position *position = &layout.positions[i];
        struct t_list_node *item = list_node_at(home_list, position->pos);
        if (item == NULL) {
            return false;
        }
        sds updated_item = home_item_set_position(item->key, position->column,
            position->row, position->columns);
        bool replaced = list_replace(home_list, position->pos, updated_item, 0, NULL, NULL);
        FREE_SDS(updated_item);
        if (replaced == false) {
            return false;
        }
    }
    return true;
}

// Public functions

/**
 * Moves a home icon in the list
 * @param home_list pointer to home list
 * @param from from pos
 * @param to to pos
 * @return true on success, else false
 */
bool mympd_api_home_icon_move(struct t_list *home_list, unsigned from, unsigned to) {
    return list_move_node(home_list, from, to);
}

/**
 * Deletes a home icon in the list
 * @param home_list pointer to home list
 * @param pos position to remove
 * @return true on success, else false
 */
bool mympd_api_home_icon_delete(struct t_list *home_list, unsigned pos) {
    return list_remove_node(home_list, pos);
}

/**
 * Adds or replaces a home item in the list.
 * @param home_list pointer to home list
 * @param replace true to replace the item at oldpos
 * @param oldpos original position of the item
 * @param item serialized home item JSON
 * @return true on success, else false
 */
bool mympd_api_home_item_save(struct t_list *home_list, bool replace, unsigned oldpos, sds item) {
    return replace == true
        ? list_replace(home_list, oldpos, item, 0, NULL, NULL)
        : list_push(home_list, item, 0, NULL, NULL);
}

/**
 * Reads the home icons from the filesystem
 * @param home_list pointer to home list
 * @param workdir working directory
 * @return true on success, else false
 */
bool mympd_api_home_file_read(struct t_list *home_list, sds workdir) {
    sds home_file = sdscatfmt(sdsempty(), "%S/%s/%s", workdir, DIR_WORK_STATE, FILENAME_HOME);
    errno = 0;
    FILE *fp = fopen(home_file, OPEN_FLAGS_READ);
    int i = 0;
    if (fp == NULL) {
        //ignore error
        MYMPD_LOG_DEBUG(NULL, "Can not open file \"%s\"", home_file);
        if (errno != ENOENT) {
            MYMPD_LOG_ERRNO(NULL, errno);
        }
        FREE_SDS(home_file);
        return false;
    }

    sds line = sdsempty();
    while (sds_getline(fp, LINE_LENGTH_MAX, &line) >= 0) {
        if (validate_json_object(line) == false) {
            MYMPD_LOG_ERROR(NULL, "Invalid line");
            break;
        }
        list_push(home_list, line, 0, NULL, NULL);
        i++;
        if (i == LIST_HOME_ICONS_MAX) {
            MYMPD_LOG_WARN(NULL, "Too many lines in home_list");
            break;
        }
    }
    FREE_SDS(line);
    (void) fclose(fp);
    FREE_SDS(home_file);
    MYMPD_LOG_INFO(NULL, "Read %u home icon(s) from disc", home_list->length);
    return true;
}

/**
 * Callback function for mympd_api_home_file_save
 * @param buffer buffer to append the line
 * @param current list node to print
 * @param newline append a newline char
 * @return pointer to buffer
 */
static sds homeicon_to_line_cb(sds buffer, struct t_list_node *current, bool newline) {
    buffer = sdscatsds(buffer, current->key);
    if (newline == true) {
        buffer = sdscatlen(buffer, "\n", 1);
    }
    return buffer;
}

/**
 * Writes the home icons to the filesystem
 * @param home_list pointer to home list
 * @param workdir working directory
 * @return true on success, else false
 */
bool mympd_api_home_file_save(struct t_list *home_list, sds workdir) {
    MYMPD_LOG_INFO(NULL, "Saving %u home icons to disc", home_list->length);
    sds filepath = sdscatfmt(sdsempty(), "%S/%s/%s", workdir, DIR_WORK_STATE, FILENAME_HOME);
    bool rc = list_write_to_disk(filepath, home_list, homeicon_to_line_cb);
    FREE_SDS(filepath);
    return rc;
}

/**
 * Returns a jsonrpc response with all home icons
 * @param home_list pointer to home list
 * @param buffer buffer to append the response
 * @param request_id jsonrpc request id
 * @param offset first home icon to return
 * @param limit maximum number of home icons to return
 * @return pointer to buffer
 */
sds mympd_api_home_icon_list(struct t_list *home_list, sds buffer, unsigned request_id,
        unsigned offset, unsigned limit)
{
    enum mympd_cmd_ids cmd_id = MYMPD_API_HOME_ICON_LIST;
    buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
    buffer = sdscat(buffer, "\"data\":[");
    unsigned returned_entities = 0;
    struct t_list_node *current = home_list->head;
    for (unsigned index = 0; current != NULL; index++, current = current->next) {
        if (index >= offset && index - offset < limit) {
            if (returned_entities++) {
                buffer = sdscatlen(buffer, ",", 1);
            }
            buffer = sdscat(buffer, current->key);
        }
    }
    buffer = sdscatlen(buffer, "],", 2);
    buffer = tojson_uint(buffer, "returnedEntities", returned_entities, true);
    buffer = tojson_uint(buffer, "offset", offset, true);
    buffer = tojson_uint(buffer, "limit", limit, false);
    buffer = jsonrpc_end(buffer);
    return buffer;
}


/**
 * Returns a jsonrpc response with the home icon details
 * @param home_list pointer to home list
 * @param buffer buffer to append the response
 * @param request_id jsonrpc request id
 * @param pos position of the home icon to get
 * @return pointer to buffer
 */
sds mympd_api_home_icon_get(struct t_list *home_list, sds buffer, unsigned request_id, unsigned pos) {
    enum mympd_cmd_ids cmd_id = MYMPD_API_HOME_ICON_GET;
    struct t_list_node *current = list_node_at(home_list, pos);
    if (current != NULL) {
        buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
        buffer = sdscat(buffer, "\"data\":");
        buffer = sdscat(buffer, current->key);
        buffer = sdscatlen(buffer, ",", 1);
        buffer = tojson_uint(buffer, "returnedEntities", 1, false);
        buffer = jsonrpc_end(buffer);
        return buffer;
    }

    MYMPD_LOG_ERROR(NULL, "Can not get home icon at pos %u", pos);
    buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
        JSONRPC_FACILITY_HOME, JSONRPC_SEVERITY_ERROR, "Can not get home icon");
    return buffer;
}
