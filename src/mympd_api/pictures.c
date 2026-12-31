/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD pictures API
 */

#include "compile_time.h"
#include "src/mympd_api/pictures.h"

#include "src/lib/api/api.h"
#include "src/lib/filehandler.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/mimetype.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_json.h"

#include <dirent.h>
#include <errno.h>
#include <string.h>

/**
 * Returns a jsonrpc response with pictures in a directory
 * @param workdir myMPD working directory
 * @param buffer sds string to append the response
 * @param request_id jsonrpc request id
 * @param subdir subdirectory in workdir/pics/ to get images from
 * @param offset offset for paging
 * @param limit limit for paging
 * @return pointer to buffer
 */
sds mympd_api_settings_picture_list(sds workdir, sds buffer, unsigned request_id, sds subdir, unsigned offset, unsigned limit) {
    enum mympd_cmd_ids cmd_id = MYMPD_API_PICTURE_LIST;
    sds pic_dirname = sdscatfmt(sdsempty(), "%S/%s/%S", workdir, DIR_WORK_PICS, subdir);
    errno = 0;
    DIR *pic_dir = opendir(pic_dirname);
    if (pic_dir == NULL) {
        buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
            JSONRPC_FACILITY_GENERAL, JSONRPC_SEVERITY_ERROR, "Can not open directory pics");
        MYMPD_LOG_ERROR(NULL, "Can not open directory \"%s\"", pic_dirname);
        MYMPD_LOG_ERRNO(NULL, errno);
        FREE_SDS(pic_dirname);
        return buffer;
    }
    int pic_dir_fd = dirfd(pic_dir);
    if (pic_dir_fd == -1) {
        MYMPD_LOG_ERROR(NULL, "Can not get dirfd for pics directory \"%s\"", pic_dirname);
        MYMPD_LOG_ERRNO(NULL, errno);
        closedir(pic_dir);
        FREE_SDS(pic_dirname);
        return jsonrpc_respond_message(buffer, cmd_id, request_id,
            JSONRPC_FACILITY_GENERAL, JSONRPC_SEVERITY_ERROR, "Can not read directory pics");
    }

    buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
    buffer = sdscat(buffer, "\"data\":[");
    unsigned total_entities = 0;
    unsigned returned_entities = 0;
    bool read_error = false;
    struct dirent *next_file;
    while (true) {
        errno = 0;
        next_file = readdir(pic_dir);
        if (next_file == NULL) {
            if (errno != 0) {
                MYMPD_LOG_ERROR(NULL, "Error reading pics directory \"%s\"", pic_dirname);
                MYMPD_LOG_ERRNO(NULL, errno);
                read_error = true;
            }
            break;
        }
        if (is_file_at(pic_dir_fd, next_file->d_name, false) == false) {
            continue;
        }
        if (is_image(next_file->d_name) == true) {
            if (total_entities >= offset && returned_entities < limit) {
                if (returned_entities > 0) {
                    buffer = sdscatlen(buffer, ",", 1);
                }
                buffer = sds_catjson(buffer, next_file->d_name, strlen(next_file->d_name));
                returned_entities++;
            }
            total_entities++;
        }
    }
    closedir(pic_dir);
    FREE_SDS(pic_dirname);
    if (read_error == true) {
        sdsclear(buffer);
        return jsonrpc_respond_message(buffer, cmd_id, request_id,
            JSONRPC_FACILITY_GENERAL, JSONRPC_SEVERITY_ERROR, "Can not read directory pics");
    }
    buffer = sdscatlen(buffer, "],", 2);
    buffer = tojson_uint(buffer, "totalEntities", total_entities, true);
    buffer = tojson_uint(buffer, "returnedEntities", returned_entities, true);
    buffer = tojson_uint(buffer, "offset", offset, true);
    buffer = tojson_uint(buffer, "limit", limit, false);
    buffer = jsonrpc_end(buffer);
    return buffer;
}
