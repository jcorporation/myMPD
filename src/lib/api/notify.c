/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD API broadcast handling
 */

#include "compile_time.h"
#include "src/lib/api/notify.h"

#include "src/lib/api/response.h"
#include "src/lib/log.h"
#include "src/lib/msg_queue.h"
#include "src/lib/sds/sds_extras.h"

#include <assert.h>
#include <string.h>

/**
 * Sends a websocket message to all clients in a partition
 * @param message the message to send
 * @param partition mpd partition
 */
void ws_notify(sds message, const char *partition) {
    MYMPD_LOG_DEBUG(partition, "Push websocket notify to queue: \"%s\"", message);
    struct t_work_response *response = create_response_new(RESPONSE_TYPE_NOTIFY_PARTITION, 0, 0, INTERNAL_API_WEBSERVER_NOTIFY, partition);
    response->data = sds_replace(response->data, message);
    if (mympd_queue_push(webserver_queue, response, 0) == false) {
        MYMPD_LOG_ERROR(partition, "Failed to push websocket notify to queue: \"%s\"", message);
        free_response(response);
    }
}

/**
 * Sends a websocket message to a client
 * @param message the message to send
 * @param request_id the jsonrpc id of the client
 */
void ws_notify_client(sds message, unsigned request_id) {
    MYMPD_LOG_DEBUG(NULL, "Push websocket notify to queue: \"%s\"", message);
    struct t_work_response *response = create_response_new(RESPONSE_TYPE_NOTIFY_CLIENT, 0, request_id, INTERNAL_API_WEBSERVER_NOTIFY, MPD_PARTITION_ALL);
    response->data = sds_replace(response->data, message);
    if (mympd_queue_push(webserver_queue, response, 0) == false) {
        MYMPD_LOG_ERROR(NULL, "Failed to push websocket notify to queue: \"%s\"", message);
        free_response(response);
    }
}

/**
 * Sends a websocket message to a client to display a dialog.
 * @param message The message to send
 * @param request_id the jsonrpc id of the client
 */
void ws_script_dialog(sds message, unsigned request_id) {
    MYMPD_LOG_DEBUG(NULL, "Push websocket notify to queue: \"%s\"", message);
    struct t_work_response *response = create_response_new(RESPONSE_TYPE_SCRIPT_DIALOG, 0, request_id, INTERNAL_API_WEBSERVER_NOTIFY, MPD_PARTITION_ALL);
    response->data = sds_replace(response->data, message);
    if (mympd_queue_push(webserver_queue, response, 0) == false) {
        MYMPD_LOG_ERROR(NULL, "Failed to push websocket notify to queue: \"%s\"", message);
        free_response(response);
    }
}
