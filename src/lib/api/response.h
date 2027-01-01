/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD API response handling
 */

#ifndef MYMPD_API_RESPONSE_H
#define MYMPD_API_RESPONSE_H

#include "dist/sds/sds.h"
#include "src/lib/api/api.h"
#include "src/lib/list/list.h"
#include "src/lib/lyrics.h"
#include "src/lib/webradio.h"

#include <stdbool.h>

struct t_work_request;

/**
 * Response types
 */
enum work_response_types {
    RESPONSE_TYPE_DEFAULT = 0,       //!< Send message back to the mongoose connection
    RESPONSE_TYPE_NOTIFY_CLIENT,     //!< Send message to client identified by jsonrpc id
    RESPONSE_TYPE_NOTIFY_PARTITION,  //!< Send message to all clients in a specific partition
    RESPONSE_TYPE_PUSH_CONFIG,       //!< Internal message from myMPD API thread to webserver thread to push the configuration
    RESPONSE_TYPE_SCRIPT,            //!< Response is for the script thread
    RESPONSE_TYPE_DISCARD,           //!< Response will be discarded
    RESPONSE_TYPE_RAW,               //!< Raw http message
    RESPONSE_TYPE_SCRIPT_DIALOG,     //!< Script dialog
    RESPONSE_TYPE_REDIRECT,          //!< Send a redirect
    RESPONSE_TYPE_PLACEHOLDER_NA,    //!< Send the not available placeholder image
};

/**
 * Struct for work responses in the queue
 */
struct t_work_response {
    enum work_response_types type;  //!< response type
    unsigned long conn_id;          //!< mongoose connection id
    unsigned id;                    //!< the jsonrpc id
    enum mympd_cmd_ids cmd_id;      //!< the jsonrpc method as enum
    sds data;                       //!< full jsonrpc response
    sds partition;                  //!< mpd partition
    void *extra;                    //!< extra data for the response
    void (*extra_free)(void *);     //!< Function pointer to free extra data
};

/**
 * Config data sent to webserver thread
 */
struct set_mg_user_data_request {
    sds music_directory;                     //!< Detected mpd music directory
    sds playlist_directory;                  //!< Configured mpd playlist directory
    sds image_names_sm;                      //!< Comma separated list of small coverimage names
    sds image_names_md;                      //!< Comma separated list of medium coverimage names
    sds image_names_lg;                      //!< Comma separated list of large coverimage names
    sds mpd_host;                            //!< Configured mpd host
    struct t_list partitions;                //!< Partition specific settings
    struct t_webradios *webradiodb;          //!< Pointer to webradiodb
    struct t_webradios *webradio_favorites;  //!< Pointer to webradio favorites
    struct t_lyrics lyrics;                  //!< Lyrics settings
};

struct t_work_response *create_response(struct t_work_request *request);
struct t_work_response *create_response_new(enum work_response_types type, unsigned long conn_id,
        unsigned request_id, enum mympd_cmd_ids cmd_id, const char *partition);
bool push_response(struct t_work_response *response);
void free_response(struct t_work_response *response);

#endif
