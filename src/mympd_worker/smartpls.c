/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Smart playlist generation
 */

#include "compile_time.h"
#include "src/mympd_worker/smartpls.h"

#include "src/config/mympd_mpd_state.h"
#include "src/lib/datetime.h"
#include "src/lib/filehandler.h"
#include "src/lib/json/json_query.h"
#include "src/lib/log.h"
#include "src/lib/mpdclient.h"   // IWYU pragma: keep
#include "src/lib/random.h"
#include "src/lib/sds/sds_array.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/lib/smartpls.h"
#include "src/lib/validate.h"
#include "src/mympd_client/database.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/playlists.h"
#include "src/mympd_client/search.h"
#include "src/mympd_client/shortcuts.h"
#include "src/mympd_client/stickerdb/stickerdb.h"

#include <assert.h>
#include <dirent.h>
#include <errno.h>
#include <limits.h>
#include <string.h>

/**
 * Private definitions
 */
static bool mympd_worker_smartpls_per_tag(struct t_mympd_worker_state *mympd_worker_state);
static bool mympd_worker_smartpls_update_search(struct t_mympd_worker_state *mympd_worker_state,
        const char *playlist, const char *expression, const char *sort, bool sortdesc, unsigned max_entries);
static bool mympd_worker_smartpls_update_sticker(struct t_mympd_worker_state *mympd_worker_state,
        const char *playlist, const char *sticker, const char *value, const char *op,
        const char *sort, bool sort_desc, unsigned max_entries);
static bool mympd_worker_smartpls_update_newest(struct t_mympd_worker_state *mympd_worker_state,
        const char *playlist, unsigned timerange, const char *sort, bool sortdesc, unsigned max_entries);

/**
 * Public functions
 */

/**
 * Updates all smart playlists
 * @param mympd_worker_state pointer to the t_mympd_worker_state struct
 * @param force true = force update
 *              false = only update if needed
 * @return true on success, else false
 */
bool mympd_worker_smartpls_update_all(struct t_mympd_worker_state *mympd_worker_state, bool force) {
    if (mympd_worker_state->partition_state->mpd_state->feat.playlists == false) {
        MYMPD_LOG_DEBUG(NULL, "Playlists are disabled");
        return true;
    }

    bool all_success = mympd_worker_smartpls_per_tag(mympd_worker_state);

    time_t db_mtime = mympd_client_get_db_mtime(mympd_worker_state->partition_state);
    #ifdef MYMPD_DEBUG
        char fmt_db_mtime[32];
        readable_time(fmt_db_mtime, db_mtime);
        MYMPD_LOG_DEBUG(NULL, "Database mtime: %s", fmt_db_mtime);
    #endif

    sds smartpls_path = sdscatfmt(sdsempty(), "%S/%s", mympd_worker_state->config->workdir, DIR_WORK_SMARTPLS);
    errno = 0;
    DIR *smartpls_dir = opendir(smartpls_path);
    if (smartpls_dir == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can't open smart playlist directory \"%s\"", smartpls_path);
        MYMPD_LOG_ERRNO(NULL, errno);
        FREE_SDS(smartpls_path);
        return false;
    }
    errno = 0;
    int smartpls_dir_fd = dirfd(smartpls_dir);
    if (smartpls_dir_fd == -1) {
        MYMPD_LOG_ERROR(NULL, "Can not get dirfd for smartpls dir \"%s\"", smartpls_path);
        MYMPD_LOG_ERRNO(NULL, errno);
        FREE_SDS(smartpls_path);
        closedir(smartpls_dir);
        return false;
    }
    struct dirent *next_file;
    int updated = 0;
    int skipped = 0;
    while (true) {
        errno = 0;
        next_file = readdir(smartpls_dir);
        if (next_file == NULL) {
            if (errno != 0) {
                MYMPD_LOG_ERROR(NULL, "Error reading smart playlist directory \"%s\"", smartpls_path);
                MYMPD_LOG_ERRNO(NULL, errno);
                all_success = false;
            }
            break;
        }
        if (is_file_at(smartpls_dir_fd, next_file->d_name, false) == false) {
            continue;
        }
        if (mympd_worker_state->partition_state->conn_state != MPD_CONNECTED) {
            MYMPD_LOG_ERROR(NULL, "Canceling smart playlist update, MPD is disconnected.");
            all_success = false;
            break;
        }
        time_t playlist_mtime = mympd_client_get_playlist_mtime(mympd_worker_state->partition_state, next_file->d_name);
        time_t smartpls_mtime = get_mtime_at(smartpls_dir_fd, next_file->d_name);
        #ifdef MYMPD_DEBUG
            char fmt_time_playlist[32];
            readable_time(fmt_time_playlist, playlist_mtime);
            char fmt_time_smartpls[32];
            readable_time(fmt_time_smartpls, smartpls_mtime);
            MYMPD_LOG_DEBUG(NULL, "Playlist %s: playlist mtime %s, smartpls mtime %s",
                next_file->d_name, fmt_time_playlist, fmt_time_smartpls);
        #endif
        if (force == true ||
            db_mtime > playlist_mtime ||
            smartpls_mtime > playlist_mtime)
        {
            sds error = sdsempty();
            if (mympd_worker_smartpls_update(mympd_worker_state, next_file->d_name, &error) == true) {
                updated++;
            }
            else {
                MYMPD_LOG_WARN(NULL, "Smart playlist update failed: %s: %s", next_file->d_name, error);
                all_success = false;
            }
            FREE_SDS(error);
        }
        else {
            MYMPD_LOG_INFO(NULL, "Update of smart playlist %s skipped, already up to date", next_file->d_name);
            skipped++;
        }
    }
    closedir(smartpls_dir);
    FREE_SDS(smartpls_path);
    MYMPD_LOG_NOTICE(NULL, "%d smart playlists updated, %d already up-to-date", updated, skipped);
    return all_success;
}

/**
 * Updates a smart playlist
 * @param mympd_worker_state pointer to the t_mympd_worker_state struct
 * @param playlist smart playlist to update
 * @param error pointer to an initialized sds string for the error message
 * @return true on success, else false
 */
bool mympd_worker_smartpls_update(struct t_mympd_worker_state *mympd_worker_state, const char *playlist, sds *error) {
    assert(error != NULL && *error != NULL);
    if (mympd_worker_state->partition_state->mpd_state->feat.playlists == false) {
        MYMPD_LOG_WARN(NULL, "Playlists are disabled");
        return true;
    }

    sds filename = sdscatfmt(sdsempty(), "%S/%s/%s", mympd_worker_state->config->workdir, DIR_WORK_SMARTPLS, playlist);
    int nread = 0;
    sds content = sds_getfile(sdsempty(), filename, SMARTPLS_SIZE_MAX, true, true, &nread);
    if (nread <= 0) {
        if (nread != FILE_NOT_EXISTS) {
            MYMPD_LOG_ERROR(NULL, "Could not read smart playlist file \"%s\" (status %d)", filename, nread);
        }
        *error = sdscatfmt(*error, "Could not read smart playlist \"%s\"", playlist);
        FREE_SDS(filename);
        FREE_SDS(content);
        return false;
    }

    sds smartpltype = NULL;
    bool rc = true;
    sds sds_buf1 = NULL;
    sds sds_buf2 = NULL;
    sds sds_buf3 = NULL;
    sds sort = NULL;
    bool sortdesc = false;
    unsigned uint_buf1;
    unsigned max_entries = 0;

    // first get the type
    if (json_get_string(content, "$.type", 1, 200, &smartpltype, vcb_isalnum, NULL) != true) {
        MYMPD_LOG_ERROR(NULL, "Cant read smart playlist type from \"%s\"", filename);
        *error = sdscatfmt(*error, "Could not parse smart playlist \"%s\"", playlist);
        FREE_SDS(filename);
        FREE_SDS(content);
        return false;
    }

    // get sort options
    if (json_get_string(content, "$.sort", 0, SORT_LEN_MAX, &sort, vcb_ismpd_sticker_sort, NULL) == true &&
        strcmp(sort, "shuffle") != 0)
    {
        json_get_bool(content, "$.sortdesc", &sortdesc, NULL);
    }
    if (sort == NULL) {
        sort = sdsempty();
    }

    // get max entries
    json_get_uint(content, "$.maxentries", 0, MPD_PLIST_LENGTH_MAX, &max_entries, NULL);

    bool is_sticker = strcmp(smartpltype, "sticker") == 0;
    bool is_newest = strcmp(smartpltype, "newest") == 0;
    bool is_search = strcmp(smartpltype, "search") == 0;
    if (is_sticker == false && is_newest == false && is_search == false) {
        MYMPD_LOG_ERROR(NULL, "Unknown smart playlist type in \"%s\"", filename);
        rc = false;
    }
    else if (is_sticker == true) {
        if (mympd_worker_state->mpd_state->feat.stickers == false ||
            json_get_string(content, "$.sticker", 1, NAME_LEN_MAX, &sds_buf1, vcb_isname, NULL) == false ||
            json_get_string(content, "$.value", 0, NAME_LEN_MAX, &sds_buf2, vcb_isname, NULL) == false ||
            json_get_string(content, "$.op", 1, STICKER_OP_LEN_MAX, &sds_buf3, vcb_isstickerop, NULL) == false)
        {
            MYMPD_LOG_ERROR(NULL, "Can't parse smart playlist file \"%s\" (sticker)", filename);
            rc = false;
        }
    }
    else if (is_newest == true) {
        if (json_get_uint(content, "$.timerange", 0, JSONRPC_INT_MAX, &uint_buf1, NULL) == false) {
            MYMPD_LOG_ERROR(NULL, "Can't parse smart playlist file \"%s\" (newest)", filename);
            rc = false;
        }
    }
    else if (is_search == true &&
             json_get_string(content, "$.expression", 2, EXPRESSION_LEN_MAX, &sds_buf1, vcb_issearchexpression_song, NULL) == false)
    {
        MYMPD_LOG_ERROR(NULL, "Can't parse smart playlist file \"%s\" (search)", filename);
        rc = false;
    }

    sds temp_playlist = NULL;
    if (rc == true) {
        char rand_str[10];
        errno = 0;
        randstring(rand_str, sizeof(rand_str));
        if (errno == 0) {
            temp_playlist = sdscatfmt(sdsempty(), "mympd-tmp-%s", rand_str);
        }
        else {
            int errnum = errno;
            MYMPD_LOG_ERROR(mympd_worker_state->partition_state->name, "Could not generate temporary smart playlist name");
            MYMPD_LOG_ERRNO(mympd_worker_state->partition_state->name, errnum);
            rc = false;
        }
    }
    if (rc == true && is_sticker == true) {
        rc = mympd_worker_smartpls_update_sticker(mympd_worker_state, temp_playlist, sds_buf1, sds_buf2, sds_buf3, sort, sortdesc, max_entries);
        if (rc == false) {
            MYMPD_LOG_ERROR(NULL, "Update of smart playlist \"%s\" (sticker) failed.", playlist);
        }
    }
    else if (rc == true && is_newest == true) {
        rc = mympd_worker_smartpls_update_newest(mympd_worker_state, temp_playlist, uint_buf1, sort, sortdesc, max_entries);
        if (rc == false) {
            MYMPD_LOG_ERROR(NULL, "Update of smart playlist \"%s\" failed (newest)", playlist);
        }
    }
    else if (rc == true && is_search == true) {
        rc = mympd_worker_smartpls_update_search(mympd_worker_state, temp_playlist, sds_buf1, sort, sortdesc, max_entries);
        if (rc == false) {
            MYMPD_LOG_ERROR(NULL, "Update of smart playlist \"%s\" (search) failed", playlist);
        }
    }

    // sort or shuffle
    if (rc == true &&
        sdslen(sort) > 0)
    {
        if (strcmp(sort, "shuffle") == 0) {
            rc = mympd_client_playlist_shuffle(mympd_worker_state->partition_state, temp_playlist, error);
        }
        else if (strcmp(smartpltype, "sticker") == 0 &&
                 sticker_sort_parse(sort) == MPD_STICKER_SORT_UNKNOWN)
        {
            // resort sticker based smart playlists by sort tag
            rc = mympd_client_playlist_sort(mympd_worker_state->partition_state, temp_playlist, sort, sortdesc, error);
        }
        if (rc == false && sdslen(*error) == 0) {
            MYMPD_LOG_ERROR(mympd_worker_state->partition_state->name,
                "Could not apply sort \"%s\" to smart playlist \"%s\"", sort, playlist);
        }
        else if (rc == false) {
            MYMPD_LOG_ERROR(mympd_worker_state->partition_state->name,
                "Could not apply sort \"%s\" to smart playlist \"%s\": %s", sort, playlist, *error);
        }
    }

    // enforce max entries
    if (rc == true &&
        max_entries > 0)
    {
        rc = mympd_client_playlist_crop(mympd_worker_state->partition_state, temp_playlist, max_entries);
    }
    if (rc == true) {
        bool temp_playlist_exists = false;
        if (mympd_client_playlist_exists(mympd_worker_state->partition_state, temp_playlist,
                &temp_playlist_exists, error) == false)
        {
            rc = false;
        }
        else if (temp_playlist_exists == true) {
            rc = mympd_client_playlist_replace_if_exists(mympd_worker_state->partition_state, temp_playlist, playlist, error);
        }
        else {
            // A successful search with no matches does not create an MPD playlist.
            rc = mympd_client_playlist_delete_if_exists(mympd_worker_state->partition_state, playlist);
        }
    }
    if (rc == false && sdslen(*error) == 0) {
        *error = sdscatfmt(*error, "Smart playlist update failed for \"%s\"", playlist);
    }
    if (rc == false && temp_playlist != NULL &&
        mympd_client_playlist_delete_if_exists(mympd_worker_state->partition_state, temp_playlist) == false)
    {
        MYMPD_LOG_WARN(mympd_worker_state->partition_state->name,
            "Could not remove temporary smart playlist \"%s\"", temp_playlist);
    }

    FREE_SDS(temp_playlist);
    FREE_SDS(smartpltype);
    FREE_SDS(sds_buf1);
    FREE_SDS(sds_buf2);
    FREE_SDS(sds_buf3);
    FREE_SDS(content);
    FREE_SDS(filename);
    FREE_SDS(sort);
    return rc;
}

/**
 * Private functions
 */

/**
 * Generates smart playlists for tag values, e.g. one smart playlist for each genre
 * @param mympd_worker_state pointer to the t_mympd_worker_state struct
 * @return true on success, else false
 */
static bool mympd_worker_smartpls_per_tag(struct t_mympd_worker_state *mympd_worker_state) {
    struct t_sds_array *tag_list = sds_array_new(0);
    bool all_success = true;
    const unsigned real_limit = mympd_worker_state->config->smartpls_per_tag_value_max + 1;
    for (unsigned k = 0; k < mympd_worker_state->smartpls_generate_tag_types.len; k++) {
        enum mpd_tag_type tag = mympd_worker_state->smartpls_generate_tag_types.tags[k];
        sds_array_clear(tag_list);
        bool array_error = false;
        if (mpd_search_db_tags(mympd_worker_state->partition_state->conn, tag) == false ||
            mympd_client_add_search_window_param_mpd_025(mympd_worker_state->partition_state, 0, real_limit) == false)
        {
            mpd_search_cancel(mympd_worker_state->partition_state->conn);
            MYMPD_LOG_ERROR(NULL, "Error creating MPD search command");
            sds_array_free(tag_list);
            return false;
        }
        unsigned i = 0;
        if (mpd_search_commit(mympd_worker_state->partition_state->conn)) {
            struct mpd_pair *pair;
            while ((pair = mpd_recv_pair_tag(mympd_worker_state->partition_state->conn, tag)) != NULL) {
                size_t value_len = strlen(pair->value);
                if (value_len > 0 && array_error == false &&
                    sds_array_push_cstr_len(tag_list, pair->value, value_len) == false)
                {
                    array_error = true;
                    mpd_return_pair(mympd_worker_state->partition_state->conn, pair);
                    break;
                }
                mpd_return_pair(mympd_worker_state->partition_state->conn, pair);
                i++;
                if (i == real_limit) {
                    // MPD < 0.25 does not support window param
                    break;
                }
            }
        }
        if (mympd_check_error_and_recover(mympd_worker_state->partition_state, NULL, "mpd_search_db_tags") == false) {
            sds_array_free(tag_list);
            return false;
        }
        if (array_error == true) {
            MYMPD_LOG_ERROR(NULL, "Could not grow smart playlist tag array");
            sds_array_free(tag_list);
            return false;
        }
        // Do not create smart playlists for tags with too much values
        if (i > mympd_worker_state->config->smartpls_per_tag_value_max) {
            const char *tag_name = mpd_tag_name(mympd_worker_state->smartpls_generate_tag_types.tags[k]);
            MYMPD_LOG_WARN(NULL, "Too many values found for tag %s, maximum is %d",
                tag_name, mympd_worker_state->config->smartpls_per_tag_value_max);
            continue;
        }

        for (unsigned j = 0; j < tag_list->length; j++) {
            sds tag_value = tag_list->items[j];
            const char *tagstr = mpd_tag_name(tag);
            sds filename = sdsdup(tag_value);
            sds_sanitize_filename(filename);
            sds playlist = sdscatfmt(sdsempty(), "%S%s%s-%s", mympd_worker_state->smartpls_prefix, (sdslen(mympd_worker_state->smartpls_prefix) > 0 ? "-" : ""), tagstr, filename);
            sds plpath = sdscatfmt(sdsempty(), "%S/%s/%s", mympd_worker_state->config->workdir, DIR_WORK_SMARTPLS, playlist);
            if (is_file_silent(plpath, false) == false) {
                //file does not exist, create it
                sds expression = sdsnewlen("(", 1);
                expression = escape_mpd_search_expression(expression, tagstr, "==", tag_value);
                expression = sdscatlen(expression, ")", 1);
                bool rc = smartpls_save_search(mympd_worker_state->config->workdir, playlist, expression, mympd_worker_state->smartpls_sort, false, 0);
                FREE_SDS(expression);
                if (rc == true) {
                    MYMPD_LOG_INFO(NULL, "Created smart playlist \"%s\"", playlist);
                }
                else {
                    MYMPD_LOG_ERROR(NULL, "Creation of smart playlist \"%s\" failed", playlist);
                    all_success = false;
                }
            }
            FREE_SDS(playlist);
            FREE_SDS(plpath);
            FREE_SDS(filename);
        }
    }
    sds_array_free(tag_list);
    return all_success;
}

/**
 * Updates a search based smart playlist
 * @param mympd_worker_state pointer to the t_mympd_worker_state struct
 * @param playlist playlist to update
 * @param expression mpd search expression
 * @param sort sort by tag
 * @param sortdesc sort descending?
 * @param max_entries max entries to add to the playlist
 * @return true on success, else false
 */
static bool mympd_worker_smartpls_update_search(struct t_mympd_worker_state *mympd_worker_state,
        const char *playlist, const char *expression, const char *sort, bool sortdesc, unsigned max_entries)
{
    sds error = sdsempty();
    const char *r_sort = strcmp(sort, "shuffle") == 0
        ? NULL
        : sort;
    if (strcmp(sort, "shuffle") == 0 ||
        max_entries == 0)
    {
        max_entries = mympd_worker_state->config->plist_len_max;
    }
    bool rc = mympd_client_search_add_to_plist_window(mympd_worker_state->partition_state,
        expression, playlist, UINT_MAX, r_sort, sortdesc, 0, max_entries, &error);
    if (rc == true) {
        MYMPD_LOG_INFO(NULL, "Updated smart playlist \"%s\"", playlist);
    }
    else {
        MYMPD_LOG_ERROR(NULL, "Updating smart playlist \"%s\" failed: %s", playlist, error);
    }
    FREE_SDS(error);
    return rc;
}

/**
 * Updates a sticker based smart playlist
 * @param mympd_worker_state pointer to the t_mympd_worker_state struct
 * @param playlist playlist to update
 * @param sticker sticker evaluate
 * @param value sticker value
 * @param op compare operator
 * @param sort sort by field
 * @param sort_desc sort descending?
 * @param max_entries max entries to add to the playlist
 * @return true on success, else false
 */
static bool mympd_worker_smartpls_update_sticker(struct t_mympd_worker_state *mympd_worker_state,
        const char *playlist, const char *sticker, const char *value, const char *op,
        const char *sort, bool sort_desc, unsigned max_entries)
{
    enum mpd_sticker_operator oper = sticker_oper_parse(op);
    if (oper == MPD_STICKER_OP_UNKNOWN) {
        MYMPD_LOG_ERROR(NULL, "Invalid sticker compare operator");
        return false;
    }

    enum mpd_sticker_sort sort_op = sticker_sort_parse(sort);

    if (sort_op == MPD_STICKER_SORT_UNKNOWN ||
        max_entries == 0)
    {
        // we must get all entries
        max_entries = mympd_worker_state->config->plist_len_max;;
    }

    if (sort_op == MPD_STICKER_SORT_UNKNOWN) {
        sort_op = MPD_STICKER_SORT_URI;
    }

    struct t_list *add_list = stickerdb_find_stickers_sorted(mympd_worker_state->stickerdb, STICKER_TYPE_SONG,
        NULL, sticker, oper, value, sort_op, sort_desc, 0, max_entries);
    if (add_list == NULL) {
        MYMPD_LOG_ERROR(NULL, "Could not fetch stickers for \"%s\"", sticker);
        return false;
    }

    unsigned i = 0;
    struct t_list_node *current;
    bool rc = true;
    while (add_list->length > 0) {
        if (mpd_command_list_begin(mympd_worker_state->partition_state->conn, false)) {
            unsigned j = 0;
            while ((current = list_shift_first(add_list)) != NULL) {
                i++;
                j++;
                rc = mpd_send_playlist_add(mympd_worker_state->partition_state->conn, playlist, current->key);
                list_node_free(current);
                if (rc == false) {
                    mympd_set_mpd_failure(mympd_worker_state->partition_state, "Error adding command to command list mpd_send_playlist_add");
                    break;
                }
                if (j == MPD_COMMANDS_MAX) {
                    break;
                }
            }
            mympd_client_command_list_end_check(mympd_worker_state->partition_state);
        }
        else {
            MYMPD_LOG_ERROR(mympd_worker_state->partition_state->name, "Failure starting command list mpd_command_list_begin");
        }
        if (mympd_check_error_and_recover(mympd_worker_state->partition_state, NULL, "mpd_send_playlist_add") == false) {
            rc = false;
            break;
        }
    }
    list_free(add_list);
    if (rc == true) {
        MYMPD_LOG_INFO(NULL, "Updated smart playlist \"%s\" with %u songs", playlist, i);
    }
    return rc;
}

/**
 * Updates a newest song smart playlist
 * @param mympd_worker_state pointer to the t_mympd_worker_state struct
 * @param playlist playlist to update
 * @param timerange timerange in seconds since last database update
 * @param sort sort by tag
 * @param sortdesc sort descending?
 * @param max_entries max entries to add to the playlist
 * @return true on success, else false
 */
static bool mympd_worker_smartpls_update_newest(struct t_mympd_worker_state *mympd_worker_state,
        const char *playlist, unsigned timerange, const char *sort, bool sortdesc, unsigned max_entries)
{
    time_t value_max = mympd_client_get_db_mtime(mympd_worker_state->partition_state);
    //prevent overflow
    if ((time_t)timerange > value_max) {
        MYMPD_LOG_WARN(mympd_worker_state->partition_state->name,
            "Smart playlist \"%s\" timerange %u exceeds database update time %lld",
            playlist, timerange, (long long)value_max);
        return false;
    }
    value_max = value_max - timerange;

    if (strcmp(sort, "shuffle") == 0 ||
        max_entries == 0)
    {
        max_entries = mympd_worker_state->config->plist_len_max;;
    }

    sds error = sdsempty();
    const char *r_sort = strcmp(sort, "shuffle") == 0
        ? NULL
        : sort;
    sds expression = mympd_worker_state->mpd_state->feat.db_added == true
        ? sdscatfmt(sdsempty(), "(added-since '%U')", value_max)
        : sdscatfmt(sdsempty(), "(modified-since '%U')", value_max);
    bool rc = mympd_client_search_add_to_plist_window(mympd_worker_state->partition_state, expression,
        playlist, UINT_MAX, r_sort, sortdesc, 0, max_entries, &error);
    FREE_SDS(expression);

    if (rc == true) {
        MYMPD_LOG_INFO(NULL, "Updated smart playlist \"%s\"", playlist);
    }
    else {
        MYMPD_LOG_ERROR(NULL, "Updating smart playlist \"%s\" failed: %s", playlist, error);
    }
    FREE_SDS(error);
    return rc;
}
