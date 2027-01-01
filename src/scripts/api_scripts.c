/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Scripts API functions
 */

#include "compile_time.h"
#include "src/scripts/api_scripts.h"

#include "src/lib/filehandler.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_query.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/list/sort.h"
#include "src/lib/log.h"
#include "src/lib/mem.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/lib/utility.h"
#include "src/scripts/util.h"

#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <string.h>
#include <unistd.h>

/**
 * Private definitions
 */

static bool parse_script(int dir_fd, const char *scriptfilename, sds *metadata, sds *content, int *order);

/**
 * Public functions
 */

/**
 * Reload the scripts from disk.
 * @param scripts_state pointer to scripts_state
 * @return true on success, else false
 */
bool scripts_file_reload(struct t_scripts_state *scripts_state) {
    struct t_scripts_state new_state = {0};
    new_state.config = scripts_state->config;
    list_init(&new_state.script_list);
    if (scripts_file_read(&new_state) == false) {
        list_clear_user_data(&new_state.script_list, list_free_cb_script_list_user_data);
        return false;
    }

    struct t_list old_script_list = scripts_state->script_list;
    scripts_state->script_list = new_state.script_list;
    list_clear_user_data(&old_script_list, list_free_cb_script_list_user_data);
    return true;
}

/**
 * Reads the scripts from the scripts directory
 * @param scripts_state pointer to scripts_state
 * @return true on success, else false
 */
bool scripts_file_read(struct t_scripts_state *scripts_state) {
    sds scriptdirname = sdscatfmt(sdsempty(), "%S/%s", scripts_state->config->workdir, DIR_WORK_SCRIPTS);
    errno = 0;
    DIR *script_dir = opendir(scriptdirname);
    if (script_dir == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not open directory \"%s\"", scriptdirname);
        MYMPD_LOG_ERRNO(NULL, errno);
        FREE_SDS(scriptdirname);
        return false;
    }
    errno = 0;
    int script_dir_fd = dirfd(script_dir);
    if (script_dir_fd == -1) {
        MYMPD_LOG_ERROR(NULL, "Error getting directory file descriptor for \"%s\"", scriptdirname);
        MYMPD_LOG_ERRNO(NULL, errno);
        closedir(script_dir);
        FREE_SDS(scriptdirname);
        return false;
    }

    struct dirent *next_file;
    sds metadata = sdsempty();
    sds scriptname = sdsempty();
    bool read_success = true;
    while (true) {
        errno = 0;
        next_file = readdir(script_dir);
        if (next_file == NULL) {
            if (errno != 0) {
                MYMPD_LOG_ERROR(NULL, "Error reading scripts directory \"%s\"", scriptdirname);
                MYMPD_LOG_ERRNO(NULL, errno);
                read_success = false;
            }
            break;
        }
        const char *ext = get_extension_from_filename(next_file->d_name);
        if (ext == NULL ||
            strcasecmp(ext, "lua") != 0)
        {
            continue;
        }
        scriptname = sdscat(scriptname, next_file->d_name);
        sds_strip_file_extension(scriptname);
        int order = 0;
        sds content = sdsempty();
        bool rc = parse_script(script_dir_fd, next_file->d_name, &metadata, &content, &order);
        if (rc == true) {
            struct t_script_list_data *user_data = malloc_assert(sizeof(struct t_script_list_data));
            user_data->bytecode = NULL;
            user_data->script = content;
            list_push(&scripts_state->script_list, scriptname, order, metadata, user_data);
        }
        else {
            FREE_SDS(content);
        }
        sdsclear(metadata);
        sdsclear(scriptname);
    }
    closedir(script_dir);
    FREE_SDS(scriptname);
    FREE_SDS(metadata);
    FREE_SDS(scriptdirname);
    list_sort_by_key(&scripts_state->script_list, LIST_SORT_ASC);
    MYMPD_LOG_INFO(NULL, "Read %u script(s) from disc", scripts_state->script_list.length);
    return read_success;
}

/**
 * Lists scripts using offset/limit pagination.
 * @param script_list list of scripts
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc request id
 * @param all true = print all scripts, false = print only scripts with order > 0
 * @param offset number of matching scripts to skip
 * @param limit maximum number of scripts to return
 * @return pointer to buffer
 */
sds script_list(struct t_list *script_list, sds buffer, unsigned request_id, bool all, unsigned offset, unsigned limit) {
    enum mympd_cmd_ids cmd_id = MYMPD_API_SCRIPT_LIST;
    buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
    buffer = sdscat(buffer, "\"data\":[");
    unsigned total_entities = 0;
    unsigned returned_entities = 0;
    struct t_list_node *current = script_list->head;
    while (current != NULL) {
        if (all == true || current->value_i > 0) {
            if (total_entities >= offset && returned_entities < limit) {
                if (returned_entities > 0) {
                    buffer = sdscatlen(buffer, ",", 1);
                }
                buffer = sdscatlen(buffer, "{", 1);
                buffer = tojson_sds(buffer, "name", current->key, true);
                buffer = tojson_raw_sds(buffer, "metadata", current->value_p, false);
                buffer = sdscatlen(buffer, "}", 1);
                returned_entities++;
            }
            total_entities++;
        }
        current = current->next;
    }
    buffer = sdscatlen(buffer, "],", 2);
    buffer = tojson_uint(buffer, "returnedEntities", returned_entities, true);
    buffer = tojson_uint(buffer, "totalEntities", total_entities, true);
    buffer = tojson_uint(buffer, "offset", offset, true);
    buffer = tojson_uint(buffer, "limit", limit, false);
    buffer = jsonrpc_end(buffer);
    return buffer;
}

/**
 * Deletes a script
 * @param scripts_state pointer to scripts_state
 * @param scriptname script to delete (name without extension)
 * @return true on success, else false
 */
bool script_delete(struct t_scripts_state *scripts_state, sds scriptname) {
    if (list_get_node(&scripts_state->script_list, scriptname) == NULL) {
        return false;
    }

    sds filepath = sdscatfmt(sdsempty(), "%S/%s/%S.lua", scripts_state->config->workdir, DIR_WORK_SCRIPTS, scriptname);
    bool rc = rm_file(filepath);
    FREE_SDS(filepath);
    if (rc == true) {
        list_remove_node_by_key_user_data(&scripts_state->script_list, scriptname, list_free_cb_script_list_user_data);
    }
    return rc;
}

/**
 * Saves a script
 * @param scripts_state pointer to scripts_state
 * @param scriptname scriptname
 * @param oldscript old scriptname (leave empty for a new script)
 * @param file imported script filename (empty for local scripts)
 * @param order script list is ordered by this value
 * @param version imported script version (0 for local scripts)
 * @param content script content
 * @param arguments arguments for the script
 * @param error already allocated sds string to hold the error message
 * @return true on success, else false
 */
bool script_save(struct t_scripts_state *scripts_state, sds scriptname, sds oldscript,
        sds file, int order, int version, sds content, struct t_sds_array *arguments, sds *error)
{
    sds filepath = sdscatfmt(sdsempty(), "%S/%s/%S.lua", scripts_state->config->workdir, DIR_WORK_SCRIPTS, scriptname);
    sds argstr = sds_array_to_json_array(sdsempty(), arguments);
    sds metadata = sdscatlen(sdsempty(), "{", 1);
    metadata = tojson_int(metadata, "order", order, true);
    metadata = tojson_sds(metadata, "file", file, true);
    metadata = tojson_int(metadata, "version", version, true);
    metadata = tojson_raw_sds(metadata, "arguments", argstr, false);
    metadata = sdscatlen(metadata, "}", 1);
    sds scriptfile_content = sdscatfmt(sdsempty(), "-- %S\n%S", metadata, content);
    bool rc = write_data_to_file(filepath, scriptfile_content, sdslen(scriptfile_content));
    if (rc == true) {
        list_remove_node_by_key_user_data(&scripts_state->script_list, scriptname, list_free_cb_script_list_user_data);
        struct t_script_list_data *user_data = malloc_assert(sizeof(struct t_script_list_data));
        user_data->bytecode = NULL;
        user_data->script = sdsdup(content);
        list_push(&scripts_state->script_list, scriptname, order, metadata, user_data);
        list_sort_by_key(&scripts_state->script_list, LIST_SORT_ASC);

        if (sdslen(oldscript) > 0 && strcmp(scriptname, oldscript) != 0) {
            sds old_filepath = sdscatfmt(sdsempty(), "%S/%s/%S.lua", scripts_state->config->workdir, DIR_WORK_SCRIPTS, oldscript);
            rc = rm_file(old_filepath);
            FREE_SDS(old_filepath);
            if (rc == true) {
                list_remove_node_by_key_user_data(&scripts_state->script_list, oldscript, list_free_cb_script_list_user_data);
            }
        }
    }
    FREE_SDS(argstr);
    FREE_SDS(scriptfile_content);
    FREE_SDS(filepath);
    if (rc == false) {
        *error = sdscat(*error, "Could not save script");
    }
    FREE_SDS(metadata);
    return rc;
}

/**
 * Gets the script and its details
 * @param script_list list of scripts
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc request id
 * @param scriptname scriptname to read from filesystem
 * @return pointer to buffer
 */
sds script_get(struct t_list *script_list, sds buffer, unsigned request_id, sds scriptname) {
    enum mympd_cmd_ids cmd_id = MYMPD_API_SCRIPT_GET;

    struct t_list_node *script = list_get_node(script_list, scriptname);
    if (script == NULL) {
        return jsonrpc_respond_message(buffer, cmd_id, request_id,
            JSONRPC_FACILITY_SCRIPT, JSONRPC_SEVERITY_ERROR, "Can not open script");
    }
    struct t_script_list_data *data = (struct t_script_list_data *)script->user_data;

    buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
    buffer = tojson_sds(buffer, "script", scriptname, true);
    buffer = tojson_raw_sds(buffer, "metadata", script->value_p, true);
    buffer = tojson_sds(buffer, "content", data->script, false);
    buffer = jsonrpc_end(buffer);
    return buffer;
}

/**
 * Private functions
 */

/**
 * Parses the script file.
 * The metadata line is the first line of the scriptfile.
 * @param dir_fd Directory file descriptor
 * @param scriptfilename File to read
 * @param metadata Pointer to sds string to populate the metadata
 * @param content Pointer to sds string to populate with the script content
 * @param order Pointer to int to populate with order
 * @return true on success, else false
 */
static bool parse_script(int dir_fd, const char *scriptfilename, sds *metadata, sds *content, int *order) {
    errno = 0;
    int fd = openat(dir_fd, scriptfilename, O_RDONLY | O_NOFOLLOW | O_CLOEXEC);
    if (fd < 0) {
        MYMPD_LOG_ERROR(NULL, "Can not open file descriptor \"%s\" for read", scriptfilename);
        MYMPD_LOG_ERRNO(NULL, errno);
        return false;
    }
    errno = 0;
    FILE *fp = fdopen(fd, OPEN_FLAGS_READ);
    if (fp == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not open file \"%s\"", scriptfilename);
        MYMPD_LOG_ERRNO(NULL, errno);
        close(fd);
        return false;
    }

    sds line = sdsempty();
    errno = 0;
    int nread = sds_getline(fp, LINE_LENGTH_MAX, &line);
    if (nread == -2) {
        int errnum = errno;
        MYMPD_LOG_ERROR(NULL, "Error reading metadata for script %s", scriptfilename);
        if (errnum != 0) {
            MYMPD_LOG_ERRNO(NULL, errnum);
        }
        FREE_SDS(line);
        (void) fclose(fp);
        return false;
    }
    if (nread >= 0 &&
        strncmp(line, "-- ", 3) == 0)
    {
        sdsrange(line, 3, -1);
        if (json_get_int(line, "$.order", 0, 99, order, NULL) == true) {
            *metadata = sdscat(*metadata, line);
        }
        else {
            MYMPD_LOG_WARN(NULL, "Invalid metadata for script %s", scriptfilename);
            FREE_SDS(line);
            (void) fclose(fp);
            return false;
        }
    }
    else {
        MYMPD_LOG_WARN(NULL, "Invalid metadata for script %s", scriptfilename);
        FREE_SDS(line);
        (void) fclose(fp);
        return false;
    }
    FREE_SDS(line);
    *content = sds_getfile_from_fp(*content, fp, CONTENT_LEN_MAX, false, &nread);
    (void) fclose(fp);
    if (nread < 0) {
        if (nread == FILE_TO_BIG) {
            MYMPD_LOG_ERROR(NULL, "Script %s is bigger than %d bytes", scriptfilename, CONTENT_LEN_MAX);
        }
        else {
            MYMPD_LOG_ERROR(NULL, "Error reading script content for %s", scriptfilename);
        }
        FREE_SDS(*content);
        return false;
    }
    return true;
}
