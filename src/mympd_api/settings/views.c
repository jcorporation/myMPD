/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD views settings API
 */

#include "compile_time.h"
#include "src/mympd_api/settings/views.h"

#include "src/mympd_api/settings/common.h"

#include "src/lib/json/json_print.h"
#include "src/lib/json/json_query.h"
#include "src/lib/list/list.h"
#include "src/lib/list/sort.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/lib/validate.h"

#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>


enum { VIEW_PROFILE_MAX = 100 };

/**
 * Appends a profile's JSON representation to a buffer.
 * @param buffer output buffer
 * @param node profile list node
 * @return updated buffer
 */
static sds view_profile_to_json(sds buffer, const struct t_list_node *node) {
    buffer = sdscatlen(buffer, "{", 1);
    buffer = tojson_char(buffer, "view", node->key, true);
    buffer = tojson_char(buffer, "name", node->value_p, true);
    buffer = tojson_raw_sds(buffer, "settings", node->user_data, false);
    return sdscatlen(buffer, "}", 1);
}

/**
 * Writes all profiles to one state file.
 * @param mympd_state central state
 * @return true on success, else false
 */
bool mympd_api_settings_view_profiles_save(struct t_mympd_state *mympd_state) {
    if (mympd_state->view_profiles.length > 1) {
        (void) list_sort_by_key(&mympd_state->view_profiles, LIST_SORT_ASC);
    }
    sds data = sdsempty();
    struct t_list_node *node = mympd_state->view_profiles.head;
    while (node != NULL) {
        data = view_profile_to_json(data, node);
        data = sdscatlen(data, "\n", 1);
        node = node->next;
    }
    bool rc = mympd_api_settings_statefile_write(mympd_state->config->workdir, DIR_WORK_STATE,
        FILENAME_VIEW_PROFILES, data, MPD_PARTITION_ALL);
    if (rc == false) {
        MYMPD_LOG_ERROR(NULL, "Could not save view profiles");
    }
    FREE_SDS(data);
    return rc;
}

/**
 * Adds one validated profile line unless it is a duplicate.
 * @param mympd_state central state
 * @param line JSONL profile line
 * @param line_number one-based source line number
 */
static void view_profile_read_line(struct t_mympd_state *mympd_state, sds line, unsigned int line_number)
{
    sds view = NULL;
    sds name = NULL;
    sds settings = json_get_key_as_sds(line, "$.settings");
    if (validate_json_object(line) == false ||
        json_get_string(line, "$.view", 1, NAME_LEN_MAX, &view, vcb_isalnum, NULL) == false ||
        json_get_string(line, "$.name", 1, NAME_LEN_MAX, &name, vcb_isname, NULL) == false ||
        settings == NULL || validate_json_object(settings) == false)
    {
        MYMPD_LOG_WARN(NULL, "Skipping invalid view profile at line %u", line_number);
    }
    else if (list_get_node_by_key_value_p(&mympd_state->view_profiles, view, name) != NULL) {
        MYMPD_LOG_WARN(NULL, "Skipping duplicate view profile at line %u", line_number);
    }
    else if (mympd_state->view_profiles.length >= VIEW_PROFILE_MAX) {
        MYMPD_LOG_WARN(NULL, "Skipping view profile beyond limit at line %u", line_number);
    }
    else if (list_push(&mympd_state->view_profiles, view, 0, name, settings) == true) {
        settings = NULL;
    }
    else {
        MYMPD_LOG_WARN(NULL, "Could not add view profile at line %u", line_number);
    }
    FREE_SDS(view);
    FREE_SDS(name);
    FREE_SDS(settings);
}

/**
 * Reads profile lines from an opened state file.
 * @param mympd_state central state
 * @param fp opened profile file
 */
static void view_profiles_read_fp(struct t_mympd_state *mympd_state, FILE *fp) {
    sds line = sdsempty();
    unsigned int line_number = 0;
    int nread;
    while ((nread = sds_getline(fp, LINE_LENGTH_MAX, &line)) >= 0) {
        line_number++;
        view_profile_read_line(mympd_state, line, line_number);
    }
    if (nread == -2) {
        int errnum = errno;
        MYMPD_LOG_ERROR(NULL, "Error reading view profiles file at line %u", line_number + 1);
        MYMPD_LOG_ERRNO(NULL, errnum);
    }
    FREE_SDS(line);
}

/**
 * Reads the consolidated profile file.
 * @param mympd_state central state
 */
void mympd_api_settings_view_profiles_read(struct t_mympd_state *mympd_state) {
    sds directory = sdscatfmt(sdsempty(), "%S/%s", mympd_state->config->workdir, DIR_WORK_STATE);
    errno = 0;
    DIR *dir = opendir(directory);
    if (dir == NULL) {
        int errnum = errno;
        MYMPD_LOG_ERROR(NULL, "Error opening view profile directory \"%s\"", directory);
        MYMPD_LOG_ERRNO(NULL, errnum);
        FREE_SDS(directory);
        return;
    }
    int dir_fd = dirfd(dir);
    if (dir_fd < 0) {
        int errnum = errno;
        MYMPD_LOG_ERROR(NULL, "Error getting file descriptor for view profile directory \"%s\"", directory);
        MYMPD_LOG_ERRNO(NULL, errnum);
    }
    else {
        errno = 0;
        int fd = openat(dir_fd, FILENAME_VIEW_PROFILES, O_RDONLY | O_NOFOLLOW | O_CLOEXEC);
        if (fd < 0) {
            int errnum = errno;
            if (errnum != ENOENT) {
                MYMPD_LOG_ERROR(NULL, "Error opening view profiles file \"%s/%s\"", directory, FILENAME_VIEW_PROFILES);
                MYMPD_LOG_ERRNO(NULL, errnum);
            }
        }
        else {
            errno = 0;
            FILE *fp = fdopen(fd, OPEN_FLAGS_READ);
            if (fp != NULL) {
                view_profiles_read_fp(mympd_state, fp);
                (void) fclose(fp);
            }
            else {
                int errnum = errno;
                MYMPD_LOG_ERROR(NULL, "Error opening view profiles file stream \"%s/%s\"", directory, FILENAME_VIEW_PROFILES);
                MYMPD_LOG_ERRNO(NULL, errnum);
                (void) close(fd);
            }
        }
    }
    FREE_SDS(directory);
    (void) closedir(dir);
}

/**
 * Adds or updates a layout profile.
 * @param mympd_state central state
 * @param view route view ID
 * @param name profile name, or VIEW_PROFILE_DEFAULT for the default layout
 * @param settings arbitrary JSON object of settings for the view
 * @return true on success, else false
 */
bool mympd_api_settings_view_save(struct t_mympd_state *mympd_state,
        sds view, sds name, sds settings)
{
    if (vcb_isalnum(view) == false ||
        vcb_isname(name) == false ||
        validate_json_object(settings) == false)
    {
        return false;
    }
    struct t_list_node *node = list_get_node_by_key_value_p(&mympd_state->view_profiles, view, name);
    if (node != NULL) {
        FREE_SDS(node->user_data);
        node->user_data = sdsnew(settings);
        return true;
    }
    if (mympd_state->view_profiles.length >= VIEW_PROFILE_MAX) {
        return false;
    }
    sds settings_copy = sdsnew(settings);
    bool rc = list_push(&mympd_state->view_profiles, view, 0, name, settings_copy);
    if (rc == false) {
        FREE_SDS(settings_copy);
    }
    return rc;
}

/**
 * Deletes a named layout profile; the reserved default profile cannot be deleted.
 * @param mympd_state central state
 * @param view route view ID
 * @param name profile name
 * @return true on success, else false
 */
bool mympd_api_settings_view_profile_delete(struct t_mympd_state *mympd_state, sds view, sds name) {
    if (vcb_isalnum(view) == false || vcb_isname(name) == false ||
        strcmp(name, VIEW_PROFILE_DEFAULT) == 0)
    {
        return false;
    }
    return list_remove_node_by_key_value_p_user_data(&mympd_state->view_profiles, view, name,
        list_free_cb_sds_user_data);
}

/**
 * Frees named view profiles and clears their store.
 * @param mympd_state central state
 */
void mympd_api_settings_view_profiles_clear(struct t_mympd_state *mympd_state) {
    list_clear_user_data(&mympd_state->view_profiles, list_free_cb_sds_user_data);
}

/**
 * Appends all layout profiles to the settings response.
 * @param mympd_state central state
 * @param buffer JSON settings buffer
 * @return updated JSON settings buffer
 */
sds mympd_api_settings_view_profiles_print(struct t_mympd_state *mympd_state, sds buffer) {
    if (mympd_state->view_profiles.length > 1) {
        (void) list_sort_by_key(&mympd_state->view_profiles, LIST_SORT_ASC);
    }
    buffer = tojson_raw(buffer, "viewProfiles", "[", false);
    struct t_list_node *current = mympd_state->view_profiles.head;
    for (unsigned i = 0; current != NULL; i++, current = current->next) {
        if (i > 0) {
            buffer = json_comma(buffer);
        }
        buffer = view_profile_to_json(buffer, current);
    }
    return sdscat(buffer, "],");
}
