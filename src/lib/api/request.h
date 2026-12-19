/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD API request handling
 */

#ifndef MYMPD_API_REQUEST_H
#define MYMPD_API_REQUEST_H

#include "dist/sds/sds.h"
#include "src/lib/api/api.h"
#include "src/lib/sticker.h"
#include "src/lib/validate.h"

#include <stdbool.h>
#include <stddef.h>

/**
 * Request types
 */
enum work_request_types {
    REQUEST_TYPE_DEFAULT = 0,       //!< Request is from a mongoose connection
    REQUEST_TYPE_SCRIPT,            //!< Request is from the script thread
    REQUEST_TYPE_NOTIFY_PARTITION,  //!< Send message to all clients in a specific partition
    REQUEST_TYPE_DISCARD,           //!< Response will be discarded
};

/**
 * Struct for work request in the queue
 */
struct t_work_request {
    enum work_request_types type;  //!< request type
    unsigned long conn_id;         //!< mongoose connection id
    unsigned id;                   //!< the jsonrpc id
    enum mympd_cmd_ids cmd_id;     //!< the jsonrpc method as enum
    sds data;                      //!< full jsonrpc request
    sds partition;                 //!< mpd partition
    void *extra;                   //!< extra data for the request
    void (*extra_free)(void *);    //!< Function pointer to free extra data
};

struct t_json_parse_error;

struct t_work_request *create_request(enum work_request_types type, unsigned long conn_id,
        unsigned request_id, enum mympd_cmd_ids cmd_id, const char *data, const char *partition);
bool push_request(struct t_work_request *request, unsigned id);
void free_request(struct t_work_request *request);

bool parse_request_sort(sds request, size_t sort_min, validate_callback vcb, sds *sort,
        bool *sortdesc, struct t_json_parse_error *parse_error);
bool parse_request_pagination(sds request, unsigned *offset, unsigned *limit,
        struct t_json_parse_error *parse_error);
bool parse_sticker_uri_type(sds request, size_t uri_min, sds *uri, sds *type_name,
        enum mympd_sticker_type *type, struct t_json_parse_error *parse_error);
bool parse_queue_position(sds request, unsigned *to, unsigned *whence,
        struct t_json_parse_error *parse_error);
bool parse_home_item_save_common(sds request, bool *replace, unsigned *oldpos, sds *item,
        const char *type, struct t_json_parse_error *parse_error);

#endif
