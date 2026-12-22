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
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/lib/sds/sds_json.h"
#include "src/lib/validate.h"

#include <errno.h>

// Private definitions

static const char *home_type_name(enum home_type type);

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
 * Adds/replaces a home icon in the list
 * @param home_list pointer to home list
 * @param replace true to replace the icon at oldpos
 * @param oldpos original pos of the icon
 * @param name name
 * @param ligature ligature
 * @param bgcolor background color
 * @param color color
 * @param image image
 * @param cmd command
 * @param option_array options for the command
 * @return true on success, else false
 */
bool mympd_api_home_icon_save(struct t_list *home_list, bool replace, unsigned oldpos,
    sds name, sds ligature, sds bgcolor, sds color, sds image, sds cmd, struct t_sds_array *option_array)
{
    sds key = sdsnewlen("{", 1);
    key = tojson_char(key, "type", home_type_name(HOME_ICON), true);
    key = tojson_sds(key, "name", name, true);
    key = tojson_sds(key, "ligature", ligature, true);
    key = tojson_sds(key, "bgcolor", bgcolor, true);
    key = tojson_sds(key, "color", color, true);
    key = tojson_sds(key, "image", image, true);
    key = tojson_sds(key, "cmd", cmd, true);
    key = sdscat(key, "\"options\":[");
    for (unsigned i = 0; i < option_array->length; i++) {
        if (i > 0) {
            key = sdscatlen(key, ",", 1);
        }
        key = sds_catjson(key, option_array->items[i], sdslen(option_array->items[i]));
    }
    key = sdscatlen(key, "]}", 2);
    bool rc = replace == true
        ? list_replace(home_list, oldpos, key, 0, NULL, NULL)
        : list_push(home_list, key, 0, NULL, NULL);
    FREE_SDS(key);
    return rc;
}

/**
 * Adds/replaces a home widget in the list
 * @param home_list Pointer to home list
 * @param replace Replace the icon at oldpos?
 * @param oldpos Original pos of the widget
 * @param type Type of the home widget
 * @param name Widget name
 * @param refresh Refresh interval
 * @param size Widget size
 * @param ref Name of script or link for iframe
 * @param arguments Script arguments
 * @return true on success, else false
 */
bool mympd_api_home_widget_save(struct t_list *home_list, bool replace, unsigned oldpos,
    enum home_type type, sds name, unsigned refresh, sds size, sds ref, struct t_list *arguments)
{
    sds key = sdsnewlen("{", 1);
    key = tojson_char(key, "type", home_type_name(type), true);
    key = tojson_sds(key, "name", name, true);
    key = tojson_uint(key, "refresh", refresh, true);
    key = tojson_sds(key, "size", size, true);
    if (type == HOME_WIDGET_SCRIPT) {
        key = tojson_sds(key, "script", ref, true);
        key = sdscat(key, "\"arguments\":{");
        struct t_list_node *current = arguments->head;
        int i = 0;
        while (current != NULL) {
            if (i++) {
                key = sdscatlen(key, ",", 1);
            }
            key = tojson_sds(key, current->key, current->value_p, false);
            current = current->next;
        }
        key = sdscatlen(key, "}", 1);
    }
    else if (type == HOME_WIDGET_IFRAME) {
        key = tojson_sds(key, "uri", ref, false);
    }
    key = sdscatlen(key, "}", 1);
    bool rc = replace == true
        ? list_replace(home_list, oldpos, key, 0, NULL, NULL)
        : list_push(home_list, key, 0, NULL, NULL);
    FREE_SDS(key);
    return rc;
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

// Private functions

/**
 * Returns the string representation for the home element type
 * @param type Home element type
 * @return const char* 
 */
static const char *home_type_name(enum home_type type) {
    switch(type) {
        case HOME_ICON:          return "icon";
        case HOME_WIDGET_SCRIPT: return "widget_script";
        case HOME_WIDGET_IFRAME: return "widget_iframe";
    }
    return NULL;
}
