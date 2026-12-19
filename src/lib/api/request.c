/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD API request handling
 */

#include "compile_time.h"
#include "src/lib/api/request.h"

#include "src/lib/json/json_query.h"
#include "src/lib/log.h"
#include "src/lib/mem.h"
#include "src/lib/msg_queue.h"
#include "src/lib/sds/sds_extras.h"

#include <assert.h>
#include <string.h>

/**
 * Mallocs and initializes a t_work_request struct
 * @param type work request type
 * @param conn_id connection id (from webserver)
 * @param request_id id for the request
 * @param cmd_id myMPD API method
 * @param data jsonrpc request, if NULL the start of a jsonrpc request is added,
 *             use a empty string to assign NULL, else a sds string is malloced from data
 * @param partition mpd partition
 * @return the initialized t_work_request struct
 */
struct t_work_request *create_request(enum work_request_types type, unsigned long conn_id,
        unsigned request_id, enum mympd_cmd_ids cmd_id, const char *data, const char *partition)
{
    assert(partition);
    struct t_work_request *request = malloc_assert(sizeof(struct t_work_request));
    request->type = type;
    request->conn_id = conn_id;
    request->cmd_id = cmd_id;
    request->id = request_id;
    if (data == NULL) {
        request->data = sdscatfmt(sdsempty(), "{\"jsonrpc\":\"2.0\",\"id\":0,\"method\":\"%s\",\"params\":{", get_cmd_id_method_name(cmd_id));
    }
    else if (data[0] == '\0') {
        request->data = NULL;
    }
    else {
        request->data = sdsnew(data);
    }
    request->partition = sdsnew(partition);
    request->extra = NULL;
    request->extra_free = NULL;
    return request;
}

/**
 * Pushes the request to a queue
 * Frees the request on error
 * @param request pointer to request struct to push
 * @param id request id
 * @return true on success, else false
 */
bool push_request(struct t_work_request *request, unsigned id) {
    if (check_cmd_acl(request->cmd_id, API_SCRIPT_THREAD) == true) {
        #ifdef MYMPD_ENABLE_LUA
            //forward API request to script thread
            if (mympd_queue_push(script_queue, request, id) == false) {
                free_request(request);
                return false;
            }
            return true;
        #else
            free_request(request);
            return false;
        #endif
    }
    else {
        //forward API request to mympd_api thread
        if (mympd_queue_push(mympd_api_queue, request, id) == false) {
            free_request(request);
            return false;
        }
        return true;
    }
}

/**
 * Frees the request struct
 * @param request request struct to free
 */
void free_request(struct t_work_request *request) {
    if (request == NULL) {
        return;
    }
    FREE_SDS(request->data);
    FREE_SDS(request->partition);
    if (request->extra != NULL) {
        if (request->extra_free != NULL) {
            request->extra_free(request->extra);
        }
        else {
            MYMPD_LOG_WARN(NULL, "Extra data for request %s not freed", get_cmd_id_method_name(request->cmd_id));
        }
    }
    FREE_PTR(request);
}

/**
 * Parses the sort parameters from the jsonrpc request
 * @param request pointer to the jsonrpc request
 * @param sort_min minimum length of the sort value
 * @param vcb validation callback for sort
 * @param sort pointer to the sort variable
 * @param sortdesc pointer to the sortdesc variable
 * @param parse_error pointer to the parse error struct
 * @return true on success, false on error
 */
bool parse_request_sort(sds request, size_t sort_min, validate_callback vcb, sds *sort,
        bool *sortdesc, struct t_json_parse_error *parse_error)
{
    return json_get_string(request, "$.params.sort", sort_min, NAME_LEN_MAX, sort, vcb, parse_error) == true &&
            json_get_bool(request, "$.params.sortdesc", sortdesc, parse_error) == true;
}

/**
 * Parses the pagination parameters from the jsonrpc request
 * @param request pointer to the jsonrpc request
 * @param offset pointer to the offset variable
 * @param limit pointer to the limit variable
 * @param parse_error pointer to the parse error struct
 * @return true on success, false on error
 */
bool parse_request_pagination(sds request, unsigned *offset, unsigned *limit,
        struct t_json_parse_error *parse_error)
{
    return json_get_uint(request, "$.params.offset", 0, ENTITY_LIST_OFFSET_MAX, offset, parse_error) == true &&
        json_get_uint(request, "$.params.limit", 1, ENTITY_LIST_LIMIT_MAX, limit, parse_error) == true;
}

/**
 * Parses the sticker uri type from the jsonrpc request
 * @param request pointer to the jsonrpc request
 * @param uri_min the minimum length of the uri
 * @param uri pointer to the uri variable
 * @param type_name pointer to the type name variable
 * @param type pointer to the type variable
 * @param parse_error pointer to the parse error struct
 * @return true on success, false on error
 */
bool parse_sticker_uri_type(sds request, size_t uri_min, sds *uri, sds *type_name,
        enum mympd_sticker_type *type, struct t_json_parse_error *parse_error)
{
    if (json_get_string(request, "$.params.uri", uri_min, FILEPATH_LEN_MAX, uri, vcb_isuri, parse_error) == false ||
        json_get_string(request, "$.params.type", 1, NAME_LEN_MAX, type_name, vcb_ismpdstickertype, parse_error) == false)
    {
        return false;
    }
    *type = mympd_sticker_type_name_parse(*type_name);
    return true;
}

/**
 * Parses the queue position from the jsonrpc request
 * @param request pointer to the jsonrpc request
 * @param to pointer to the to variable
 * @param whence pointer to the whence variable
 * @param parse_error pointer to the parse error struct
 * @return true on success, false on error
 */
bool parse_queue_position(sds request, unsigned *to, unsigned *whence,
        struct t_json_parse_error *parse_error)
{
    return json_get_uint(request, "$.params.to", 0, MPD_QUEUE_LENGTH_MAX, to, parse_error) == true &&
        json_get_uint(request, "$.params.whence", 0, 2, whence, parse_error) == true;
}

/**
 * Parses the position and type of an opaque home item save request.
 * @param request pointer to the jsonrpc request
 * @param replace pointer to the replace variable
 * @param oldpos pointer to the oldpos variable
 * @param item pointer to the serialized home item
 * @param type expected home item type
 * @param parse_error pointer to the parse error struct
 * @return true on success, false on error
 */
bool parse_home_item_save_common(sds request, bool *replace, unsigned *oldpos, sds *item,
        const char *type, struct t_json_parse_error *parse_error)
{
    sds item_type = NULL;
    bool rc = json_get_bool(request, "$.params.replace", replace, parse_error) == true &&
        json_get_uint(request, "$.params.oldpos", 0, LIST_HOME_ICONS_MAX, oldpos, parse_error) == true &&
        json_get_string_cmp(request, "$.params.item.type", 1, 20, type, &item_type, parse_error) == true;
    if (rc == true) {
        *item = json_get_key_as_sds(request, "$.params.item");
        rc = *item != NULL;
    }
    FREE_SDS(item_type);
    return rc;
}
