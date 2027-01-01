/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlists API
 */

#include "compile_time.h"
#include "src/mympd_api/playlists/playlists.h"

#include "src/lib/api/api.h"
#include "src/lib/array/array.h"
#include "src/lib/array/array_sort.h"
#include "src/lib/filehandler.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/mem.h"
#include "src/lib/sds/sds_array.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/smartpls.h"
#include "src/lib/utf8_wrapper.h"
#include "src/mympd_api/sticker.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/playlists.h"
#include "src/mympd_client/search.h"
#include "src/mympd_client/shortcuts.h"
#include "src/mympd_client/stickerdb/connection.h"
#include "src/mympd_client/stickerdb/stickerdb.h"
#include "src/mympd_client/tags.h"

#include <dirent.h>
#include <errno.h>
#include <limits.h>
#include <string.h>
#include <unistd.h>

/**
 * Adds the smart playlists of the smart playlist directory to the entity list
 * @param partition_name name of the partition for logging
 * @param smartpls_dir opened smart playlist directory
 * @param smartpls_path path of the smart playlist directory for logging
 * @param searchstr_utf8 normalized search string
 * @param searchstr_len length of the normalized search string
 * @param entity_list list to add the smart playlists to
 * @param seen_sort_keys names already added to the entity list
 * @param array_error set to true if adding to the entity list failed
 * @return true on success, false if the directory could not be read
 */
bool playlist_list_smartpls_dir(const char *partition_name, DIR *smartpls_dir, const char *smartpls_path,
        const char *searchstr_utf8, size_t searchstr_len, struct t_array *entity_list, rax *seen_sort_keys, bool *array_error)
{
    errno = 0;
    int smartpls_dir_fd = dirfd(smartpls_dir);
    if (smartpls_dir_fd == -1) {
        MYMPD_LOG_ERROR(partition_name, "Can not get dirfd for smartpls dir \"%s\"", smartpls_path);
        MYMPD_LOG_ERRNO(partition_name, errno);
        return false;
    }
    while (true) {
        errno = 0;
        struct dirent *next_file = readdir(smartpls_dir);
        if (next_file == NULL) {
            if (errno != 0) {
                MYMPD_LOG_ERROR(partition_name, "Error reading smart playlist directory \"%s\"", smartpls_path);
                MYMPD_LOG_ERRNO(partition_name, errno);
                return false;
            }
            return true;
        }
        if (is_file_at(smartpls_dir_fd, next_file->d_name, false) == false) {
            continue;
        }
        size_t value_len;
        size_t filename_len = strlen(next_file->d_name);
        char *value_utf8 = utf8_wrap_normalize(next_file->d_name, filename_len, &value_len);
        if (*array_error == false &&
            (searchstr_len == 0 || strstr(value_utf8, searchstr_utf8) != NULL))
        {
            if (raxTryInsert(seen_sort_keys, (unsigned char *)next_file->d_name, filename_len, NULL, NULL) == 1) {
                time_t last_modified = get_mtime_at(smartpls_dir_fd, next_file->d_name);
                if (array_push(entity_list, next_file->d_name, "O", last_modified, NULL) == false) {
                    *array_error = true;
                    FREE_PTR(value_utf8);
                    break;
                }
            }
        }
        FREE_PTR(value_utf8);
    }
    return true;
}

/**
 * Lists mpd playlists and myMPD smart playlists
 * @param partition_state pointer to partition state
 * @param stickerdb pointer to stickerdb state
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc request id
 * @param offset list offset
 * @param limit maximum number of entries to print
 * @param searchstr string to search in the playlist name
 * @param type playlist type to list
 * @param sort Sort playlists by name or Last-Modified
 * @param sortdesc Sort descending?
 * @param tagcols columns to print
 * @return pointer to buffer
 */
sds mympd_api_playlist_list(struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        sds buffer, unsigned request_id, unsigned offset, unsigned limit, sds searchstr, enum playlist_types type,
        enum playlist_sort_types sort, bool sortdesc, const struct t_fields *tagcols)
{
    enum mympd_cmd_ids cmd_id = MYMPD_API_PLAYLIST_LIST;
    struct t_array *entity_list = array_new();
    rax *seen_sort_keys = raxNew();
    bool array_error = false;
    bool read_error = false;
    unsigned real_limit = offset + limit;

    size_t searchstr_len;
    char *searchstr_utf8 = utf8_wrap_normalize(searchstr, sdslen(searchstr), &searchstr_len);

    if (mpd_send_list_playlists(partition_state->conn)) {
        struct mpd_playlist *pl;
        while ((pl = mpd_recv_playlist(partition_state->conn)) != NULL) {
            const char *plpath = mpd_playlist_get_path(pl);
            size_t value_len;
            char *value_utf8 = utf8_wrap_normalize(plpath, strlen(plpath), &value_len);
            bool smartpls = is_smartpls(partition_state->config->workdir, plpath);
            if ((searchstr_len == 0 || strstr(value_utf8, searchstr_utf8) != NULL) &&
                (type == PLTYPE_ALL || (type == PLTYPE_STATIC && smartpls == false) || (type == PLTYPE_SMART && smartpls == true)))
            {
                const char *smartpls_str = smartpls == true
                    ? "S"
                    : "N";

                if (raxTryInsert(seen_sort_keys, (unsigned char *)plpath, strlen(plpath), NULL, NULL) < 0 ||
                    array_push(entity_list, plpath, smartpls_str, mpd_playlist_get_last_modified(pl), NULL) == false)
                {
                    array_error = true;
                    FREE_PTR(value_utf8);
                    mpd_playlist_free(pl);
                    break;
                }
            }
            FREE_PTR(value_utf8);
            mpd_playlist_free(pl);
        }
    }
    if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_send_list_playlists") == false) {
        //free result
        array_free(entity_list, NULL);
        raxFree(seen_sort_keys);
        FREE_PTR(searchstr_utf8);
        //return error message
        return buffer;
    }

    //add empty smart playlists
    if (type != PLTYPE_STATIC) {
        sds smartpls_path = sdscatfmt(sdsempty(), "%S/%s", partition_state->config->workdir, DIR_WORK_SMARTPLS);
        errno = 0;
        DIR *smartpls_dir = opendir(smartpls_path);
        if (smartpls_dir != NULL) {
            read_error = playlist_list_smartpls_dir(partition_state->name, smartpls_dir, smartpls_path, searchstr_utf8, searchstr_len,
                entity_list, seen_sort_keys, &array_error) == false;
            closedir(smartpls_dir);
        }
        else {
            MYMPD_LOG_ERROR(partition_state->name, "Can not open smartpls dir \"%s\"", smartpls_path);
            MYMPD_LOG_ERRNO(partition_state->name, errno);
        }
        FREE_SDS(smartpls_path);
    }
    FREE_PTR(searchstr_utf8);

    if (read_error == true) {
        array_free(entity_list, NULL);
        raxFree(seen_sort_keys);
        return jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_PLAYLIST,
            JSONRPC_SEVERITY_ERROR, "Can not read smart playlist directory");
    }

    bool sort_rc = sort == PLSORT_LAST_MODIFIED
        ? array_sort_by_value_i_key_value_p(entity_list, sortdesc == false ? ARRAY_SORT_DESC : ARRAY_SORT_ASC)
        : array_sort_by_key_value_p_value_i(entity_list, sortdesc == true ? ARRAY_SORT_DESC : ARRAY_SORT_ASC);

    if (array_error == true ||
        sort_rc == false)
    {
        array_free(entity_list, NULL);
        raxFree(seen_sort_keys);
        return jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_PLAYLIST,
            JSONRPC_SEVERITY_ERROR, "Could not sort playlist results");
    }
    buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
    buffer = sdscat(buffer,"\"data\":[");

    bool print_stickers = stickerdb_check_get_sticker(partition_state->mpd_state->feat.stickers, &tagcols->stickers);
    if (print_stickers == true) {
        stickerdb_exit_idle(stickerdb);
    }
    unsigned entity_count = 0;
    unsigned entities_returned = 0;
    while (entity_count < entity_list->length) {
        if (entity_count >= offset &&
            entity_count < real_limit)
        {
            if (entities_returned++) {
                buffer = sdscatlen(buffer, ",", 1);
            }
            buffer = sdscatlen(buffer, "{", 1);
            buffer = tojson_char(buffer, "Type", (entity_list->nodes[entity_count].value_p[0] == 'N' ? "plist" : "smartpls"), true);
            buffer = tojson_sds(buffer, "uri", entity_list->nodes[entity_count].key, true);
            buffer = tojson_sds(buffer, "Name", entity_list->nodes[entity_count].key, true);
            buffer = tojson_int64(buffer, "Last-Modified", entity_list->nodes[entity_count].value_i, true);
            buffer = tojson_bool(buffer, "smartplsOnly", entity_list->nodes[entity_count].value_p[0] == 'O' ? true : false, false);
            if (print_stickers == true) {
                buffer = mympd_api_sticker_get_print_batch(buffer, stickerdb, STICKER_TYPE_PLAYLIST, entity_list->nodes[entity_count].key, &tagcols->stickers);
            }
            buffer = sdscatlen(buffer, "}", 1);
        }
        entity_count++;
    }
    if (print_stickers == true) {
        stickerdb_enter_idle(stickerdb);
    }
    sds pic_path = sdscatfmt(sdsempty(), "%S/%s", partition_state->config->workdir, DIR_WORK_PICS_PLAYLISTS);
    bool pic =  testdir("Playlists pics folder", pic_path, false, true) == DIR_EXISTS
        ? true
        : false;
    FREE_SDS(pic_path);
    buffer = sdscatlen(buffer, "],", 2);
    buffer = tojson_sds(buffer, "searchstr", searchstr, true);
    buffer = tojson_uint(buffer, "totalEntities", entity_list->length, true);
    buffer = tojson_uint(buffer, "returnedEntities", entities_returned, true);
    buffer = tojson_uint(buffer, "offset", offset, true);
    buffer = tojson_uint(buffer, "limit", limit, true);
    buffer = tojson_bool(buffer, "pics", pic, false);
    buffer = jsonrpc_end(buffer);
    array_free(entity_list, NULL);
    raxFree(seen_sort_keys);
    return buffer;
}

/**
 * Rename the mpd playlists and the corresponding myMPD smart playlist
 * @param partition_state pointer to partition state
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc request id
 * @param old_playlist old playlist name
 * @param new_playlist new playlist name
 * @return pointer to buffer
 */
sds mympd_api_playlist_rename(struct t_partition_state *partition_state, sds buffer,
        unsigned request_id, const char *old_playlist, const char *new_playlist)
{
    enum mympd_cmd_ids cmd_id = MYMPD_API_PLAYLIST_RENAME;
    if (strcmp(old_playlist, new_playlist) == 0) {
        buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
            JSONRPC_FACILITY_PLAYLIST, JSONRPC_SEVERITY_ERROR, "Name does not change");
        return buffer;
    }
    //first handle smart playlists
    sds old_pl_file = sdscatfmt(sdsempty(), "%S/%s/%s", partition_state->config->workdir, DIR_WORK_SMARTPLS, old_playlist);
    sds new_pl_file = sdscatfmt(sdsempty(), "%S/%s/%s", partition_state->config->workdir, DIR_WORK_SMARTPLS, new_playlist);
    //link old name to new name
    if (is_file_silent(old_pl_file, false) == true) {
        //smart playlist file exists
        errno = 0;
        if (link(old_pl_file, new_pl_file) == -1) {
            //handle new smart playlist name exists already
            if (errno == EEXIST) {
                MYMPD_LOG_ERROR(partition_state->name, "A playlist with name \"%s\" already exists", new_pl_file);
                buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
                    JSONRPC_FACILITY_PLAYLIST, JSONRPC_SEVERITY_ERROR, "A smart playlist with this name already exists");
                FREE_SDS(old_pl_file);
                FREE_SDS(new_pl_file);
                return buffer;
            }
            //other errors
            MYMPD_LOG_ERROR(partition_state->name, "Renaming smart playlist from \"%s\" to \"%s\" failed", old_pl_file, new_pl_file);
            MYMPD_LOG_ERRNO(partition_state->name, errno);
            buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
                JSONRPC_FACILITY_PLAYLIST, JSONRPC_SEVERITY_ERROR, "Renaming playlist failed");
            FREE_SDS(old_pl_file);
            FREE_SDS(new_pl_file);
            return buffer;
        }
        //remove old smart playlist
        if (rm_file(old_pl_file) == false) {
            //try to remove new smart playlist to prevent duplicates
            try_rm_file(new_pl_file);
            buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
                JSONRPC_FACILITY_PLAYLIST, JSONRPC_SEVERITY_ERROR, "Renaming playlist failed");
            FREE_SDS(old_pl_file);
            FREE_SDS(new_pl_file);
            return buffer;
        }
    }
    FREE_SDS(old_pl_file);
    FREE_SDS(new_pl_file);
    //rename mpd playlist
    mpd_run_rename(partition_state->conn, old_playlist, new_playlist);
    if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_run_rename") == true) {
        buffer = jsonrpc_respond_message(buffer, cmd_id, request_id,
            JSONRPC_FACILITY_PLAYLIST, JSONRPC_SEVERITY_INFO, "Successfully renamed playlist");
    }
    return buffer;
}

/**
 * Deletes the mpd playlists and the myMPD smart playlists
 * @param partition_state pointer to partition state
 * @param playlists playlist to delete
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_delete(struct t_partition_state *partition_state, struct t_sds_array *playlists, sds *error)
{
    if (playlists->length == 0) {
        *error = sdscat(*error, "No playlists provided");
        return false;
    }
    struct t_sds_array *all_plists = sds_array_new(0);
    bool rc = mympd_client_get_all_playlists(partition_state, all_plists, true, error);
    if (rc == false) {
        sds_array_free(all_plists);
        return false;
    }

    sds pl_file = sdsempty();
    int mpd_plists = 0;
    if (mpd_command_list_begin(partition_state->conn, false)) {
        for (unsigned i = 0; i < playlists->length; i++) {
            const char *playlist = playlists->items[i];
            // try to remove smart playlist, ignores none existing error
            pl_file = sdscatfmt(pl_file, "%S/%s/%s", partition_state->config->workdir, DIR_WORK_SMARTPLS, playlist);
            if (try_rm_file(pl_file) == RM_FILE_ERROR) {
                *error = sdscat(*error, "Deleting smart playlist failed");
                MYMPD_LOG_ERROR(partition_state->name, "Deleting smart playlist \"%s\" failed", playlist);
                MYMPD_LOG_ERRNO(partition_state->name, errno);
                rc = false;
                break;
            }
            sdsclear(pl_file);
            // try to remove mpd playlist
            if (sds_array_contains(all_plists, playlist) == true) {
                if (mpd_send_rm(partition_state->conn, playlist) == false) {
                    mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_rm");
                    break;
                }
                mpd_plists++;
            }
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    FREE_SDS(pl_file);
    if (mpd_plists == 0) {
        // send update event manually if only smart playlists definitions are deleted
        send_jsonrpc_event(JSONRPC_EVENT_UPDATE_STORED_PLAYLIST, partition_state->name);
    }
    sds_array_free(all_plists);
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_rm") && rc;
}

/**
 * Parses the playlist delete criteria from string to enum
 * @param str string to parse
 * @return parsed criteria as enum
 */
enum plist_delete_criterias parse_plist_delete_criteria(const char *str) {
    if (strcmp(str, "deleteEmptyPlaylists") == 0) {
        return PLAYLIST_DELETE_EMPTY;
    }
    if (strcmp(str, "deleteSmartPlaylists") == 0) {
        return PLAYLIST_DELETE_SMARTPLS;
    }
    if (strcmp(str, "deleteAllPlaylists") == 0) {
        return PLAYLIST_DELETE_ALL;
    }
    return PLAYLIST_DELETE_UNKNOWN;
}

/**
 * Deletes the mpd playlists and the myMPD smart playlist
 * @param partition_state pointer to partition state
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc request id
 * @param criteria deletion criteria
 * @return pointer to buffer
 */
sds mympd_api_playlist_delete_all(struct t_partition_state *partition_state, sds buffer,
        unsigned request_id, enum plist_delete_criterias criteria)
{
    enum mympd_cmd_ids cmd_id = MYMPD_API_PLAYLIST_RM_ALL;

    if (criteria == PLAYLIST_DELETE_UNKNOWN) {
        return jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_PLAYLIST, JSONRPC_SEVERITY_ERROR, "Invalid deletion criteria");
    }

    //get all mpd playlists
    struct t_array *playlists = array_new();
    bool array_error = false;
    if (mpd_send_list_playlists(partition_state->conn)) {
        struct mpd_playlist *pl;
        while ((pl = mpd_recv_playlist(partition_state->conn)) != NULL) {
            const char *plpath = mpd_playlist_get_path(pl);
            //value_i is the empty marker
            if (array_error == false && array_push(playlists, plpath, NULL, 1, NULL) == false) {
                array_error = true;
            }
            mpd_playlist_free(pl);
        }
    }
    if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_send_list_playlists") == false) {
        array_free(playlists, NULL);
        return buffer;
    }
    if (array_error == true) {
        array_free(playlists, NULL);
        return jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_PLAYLIST,
                JSONRPC_SEVERITY_ERROR, "Could not store playlist names");
    }
    int delete_count = 0;

    //delete each smart playlist file that have no corresponding mpd playlist file
    sds smartpls_path = sdscatfmt(sdsempty(), "%S/%s", partition_state->config->workdir, DIR_WORK_SMARTPLS);
    errno = 0;
    DIR *smartpls_dir = opendir(smartpls_path);
    int smartpls_dir_fd = -1;
    if (smartpls_dir != NULL) {
        errno = 0;
        smartpls_dir_fd = dirfd(smartpls_dir);
        if (smartpls_dir_fd == -1) {
            MYMPD_LOG_ERROR(NULL, "Can not get dirfd for smartpls dir \"%s\"", smartpls_path);
            MYMPD_LOG_ERRNO(NULL, errno);
            closedir(smartpls_dir);
            smartpls_dir = NULL;
        }
    }

    if (smartpls_dir != NULL) {
        struct dirent *next_file;
        while (true) {
            errno = 0;
            next_file = readdir(smartpls_dir);
            if (next_file == NULL) {
                if (errno != 0) {
                    MYMPD_LOG_ERROR(partition_state->name, "Error reading smart playlist directory \"%s\"", smartpls_path);
                    MYMPD_LOG_ERRNO(partition_state->name, errno);
                }
                break;
            }
            if (is_file_at(smartpls_dir_fd, next_file->d_name, false) == false) {
                continue;
            }
            if (array_get_node(playlists, next_file->d_name) == NULL) {
                if (rm_file_at(smartpls_dir_fd, next_file->d_name) == true) {
                    MYMPD_LOG_INFO(partition_state->name, "Removed orphaned smartpls file \"%s/%s\"", smartpls_path, next_file->d_name);
                    delete_count++;
                }
            }
        }
        closedir(smartpls_dir);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Can not open smartpls dir \"%s\"", smartpls_path);
        MYMPD_LOG_ERRNO(partition_state->name, errno);
    }
    FREE_SDS(smartpls_path);

    if (criteria == PLAYLIST_DELETE_EMPTY) {
        for (unsigned i = 0; i < playlists->length; i++) {
            struct t_array_node *current = &playlists->nodes[i];
            unsigned count = 0;
            unsigned duration = 0;
            current->value_i = mympd_client_enum_playlist(partition_state, current->key, &count, &duration, NULL) == true
                 ? count
                 : 1; // set it to not empty on error
        }
    }

    if (mpd_command_list_begin(partition_state->conn, false)) {
        for (unsigned i = 0; i < playlists->length; i++) {
            struct t_array_node *current = &playlists->nodes[i];
            sds smartpls_file = sdscatfmt(sdsempty(), "%S/%s/%S", partition_state->config->workdir, DIR_WORK_SMARTPLS, current->key);
            bool is_smartpls = is_file_silent(smartpls_file, false);

            if (criteria == PLAYLIST_DELETE_ALL ||
                (criteria == PLAYLIST_DELETE_SMARTPLS && is_smartpls == true) ||
                (criteria == PLAYLIST_DELETE_EMPTY && current->value_i == 0))
            {
                MYMPD_LOG_INFO(partition_state->name, "Deleting mpd playlist %s", current->key);
                if (mpd_send_rm(partition_state->conn, current->key) == false) {
                    mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_rm");
                    FREE_SDS(smartpls_file);
                    break;
                }
                if (is_smartpls == true &&
                    rm_file(smartpls_file) == true)
                {
                    MYMPD_LOG_INFO(partition_state->name, "Smartpls file %s removed", smartpls_file);
                }
                delete_count++;
            }
            FREE_SDS(smartpls_file);
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    array_free(playlists, NULL);
    if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_send_rm") == false) {
        return buffer;
    }
    sds delete_count_str = sdsfromlonglong((long long)delete_count);
    buffer = jsonrpc_respond_message_phrase(buffer, cmd_id, request_id,
        JSONRPC_FACILITY_PLAYLIST, JSONRPC_SEVERITY_INFO, "%{smart_count} Playlist deleted |||| %{smart_count} Playlists deleted",
        2, "smartCount", delete_count_str);
    FREE_SDS(delete_count_str);
    return buffer;
}
