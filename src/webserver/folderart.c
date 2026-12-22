/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Folderart functions
 */

#include "compile_time.h"
#include "src/webserver/folderart.h"

#include "dist/sds/sds.h"
#include "src/lib/api/request.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/msg_queue.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/validate.h"
#include "src/webserver/parser.h"
#include "src/webserver/placeholder.h"
#include "src/webserver/response.h"
#include "src/webserver/utility.h"

/**
 * Serves the first image in a folder.
 * If no image was found the request is forwarded to the mympd_api thread.
 * @param nc mongoose connection
 * @param hm http message
 * @return true if an image was served, else false
 */
bool request_handler_folderart(struct mg_connection *nc, struct mg_http_message *hm) {
    struct t_mg_user_data *mg_user_data = (struct t_mg_user_data *) nc->mgr->userdata;
    sds path = get_uri_param(&hm->query, "path=");
    if (path == NULL) {
        webserver_send_error(nc, 400, "Invalid path");
        nc->is_draining = 1;
        return false;
    }

    if (sdslen(mg_user_data->music_directory) > 0) {
        if (path == NULL ||
            sdslen(path) == 0 ||
            vcb_isfilepath(path) == false)
        {
            MYMPD_LOG_ERROR(NULL, "Failed to decode query");
            webserver_redirect_placeholder_image(nc, PLACEHOLDER_FOLDER);
            FREE_SDS(path);
            return false;
        }
        sds coverfile = sdsempty();
        bool found = find_image_in_folder(&coverfile, mg_user_data->music_directory, path, mg_user_data->image_names_sm) ||
            find_image_in_folder(&coverfile, mg_user_data->music_directory, path, mg_user_data->image_names_md) ||
            find_image_in_folder(&coverfile, mg_user_data->music_directory, path, mg_user_data->image_names_lg);

        if (found == true) {
            webserver_serve_file(nc, hm, EXTRA_HEADERS_IMAGE, coverfile);
            FREE_SDS(path);
            FREE_SDS(coverfile);
            return true;
        }
        FREE_SDS(coverfile);
    }

    #ifdef MYMPD_ENABLE_LUA
        //forward request to mympd_api thread
        MYMPD_LOG_DEBUG(NULL, "Sending INTERNAL_API_FOLDERART to mympdapi_queue");
        struct t_work_request *request = create_request(REQUEST_TYPE_DEFAULT, nc->id, 0, INTERNAL_API_FOLDERART, NULL, MPD_PARTITION_DEFAULT);
        request->data = tojson_sds(request->data, "path", path, true);
        request->data = jsonrpc_end(request->data);
        if (mympd_queue_push(mympd_api_queue, request, 0) == false) {
            MYMPD_LOG_ERROR(NULL, "Failed to push request to mympd_api_queue");
            free_request(request);
            FREE_SDS(path);
            webserver_send_error(nc, 500, "Internal server error.");
            return true;
        }
        FREE_SDS(path);
        return false;
    #else
        MYMPD_LOG_INFO(NULL, "No folderimage found for \"%s\"", path);
        FREE_SDS(path);
        webserver_redirect_placeholder_image(nc, PLACEHOLDER_FOLDER);
        return true;
    #endif
}
