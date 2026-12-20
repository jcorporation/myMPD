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

#include "src/config/state_files.h"
#include "src/lib/filehandler.h"

#include "src/lib/json/json_query.h"
#include "src/lib/list/list.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/lib/validate.h"

#include <dirent.h>
#include <stdio.h>
#include <string.h>


enum { VIEW_PROFILE_MAX = 100 };
/// Subdirectory containing one profile file per view.
#define VIEW_PROFILES_DIR "views"

/**
 * Builds a unique key for a view profile.
 * @param view route view ID
 * @param name profile name
 * @return allocated profile key
 */
static sds view_profile_key(const char *view, const char *name) {
    return sdscatfmt(sdsempty(), "%s:%s", view, name);
}

/**
 * Writes all profile groups, one file per view.
 * @param mympd_state central state
 * @return true on success, else false
 */
bool mympd_api_settings_view_profiles_save(struct t_mympd_state *mympd_state) {
    struct t_list views;
    list_init(&views);
    struct t_list_node *profile = mympd_state->view_profiles.head;
    while (profile != NULL) {
        sds view = NULL;
        if (json_get_string(profile->value_p, "$.view", 1, NAME_LEN_MAX, &view, vcb_isalnum, NULL) == true &&
            list_get_node(&views, view) == NULL)
        {
            list_push(&views, view, 0, NULL, NULL);
        }
        FREE_SDS(view);
        profile = profile->next;
    }

    sds state_dir = sdscatfmt(sdsempty(), "%s/%s", DIR_WORK_STATE, VIEW_PROFILES_DIR);
    bool rc = true;
    struct t_list_node *view_node = views.head;
    while (view_node != NULL) {
        sds data = sdsempty();
        profile = mympd_state->view_profiles.head;
        while (profile != NULL) {
            sds profile_view = NULL;
            if (json_get_string(profile->value_p, "$.view", 1, NAME_LEN_MAX, &profile_view, vcb_isalnum, NULL) == true &&
                strcmp(profile_view, view_node->key) == 0)
            {
                data = sdscatsds(data, profile->value_p);
                data = sdscatlen(data, "\n", 1);
            }
            FREE_SDS(profile_view);
            profile = profile->next;
        }
        if (state_file_write_sds(mympd_state->config->workdir, state_dir, view_node->key, data) == false) {
            MYMPD_LOG_ERROR(NULL, "Could not save view profiles for %s", view_node->key);
            rc = false;
        }
        FREE_SDS(data);
        view_node = view_node->next;
    }

    sds directory = sdscatfmt(sdsempty(), "%S/%s", mympd_state->config->workdir, state_dir);
    DIR *dir = opendir(directory);
    if (dir != NULL) {
        struct dirent *entry;
        while ((entry = readdir(dir)) != NULL) {
            if (entry->d_name[0] == '.') {
                continue;
            }
            sds view = sdsnew(entry->d_name);
            if (vcb_isalnum(view) == true &&
                list_get_node(&views, view) == NULL)
            {
                sds filepath = sdscatfmt(sdsempty(), "%S/%s", directory, entry->d_name);
                if (is_file_silent(filepath, false) == true && try_rm_file(filepath) == RM_FILE_ERROR) {
                    MYMPD_LOG_ERROR(NULL, "Could not remove stale view profile file %s", filepath);
                    rc = false;
                }
                FREE_SDS(filepath);
            }
            FREE_SDS(view);
        }
        (void) closedir(dir);
    }
    else if (views.length > 0) {
        MYMPD_LOG_ERROR(NULL, "Could not open view profile directory %s", directory);
        rc = false;
    }
    FREE_SDS(directory);
    FREE_SDS(state_dir);
    list_clear(&views);
    return rc;
}

/**
 * Loads layout profiles from one file per view.
 * @param mympd_state central state
 */
void mympd_api_settings_view_profiles_read(struct t_mympd_state *mympd_state) {
    sds directory = sdscatfmt(sdsempty(), "%S/%s/%s", mympd_state->config->workdir,
        DIR_WORK_STATE, VIEW_PROFILES_DIR);
    DIR *dir = opendir(directory);
    if (dir == NULL) {
        FREE_SDS(directory);
        return;
    }

    struct dirent *entry;
    while ((entry = readdir(dir)) != NULL) {
        if (entry->d_name[0] == '.') {
            continue;
        }
        sds view = sdsnew(entry->d_name);
        if (vcb_isalnum(view) == false) {
            FREE_SDS(view);
            continue;
        }
        sds filepath = sdscatfmt(sdsempty(), "%S/%s", directory, entry->d_name);
        if (is_file_silent(filepath, false) == false) {
            FREE_SDS(filepath);
            FREE_SDS(view);
            continue;
        }
        FILE *fp = fopen(filepath, OPEN_FLAGS_READ);
        FREE_SDS(filepath);
        if (fp == NULL) {
            FREE_SDS(view);
            continue;
        }
        sds line = sdsempty();
        while (sds_getline(fp, LINE_LENGTH_MAX, &line) >= 0) {
            sds profile_view = NULL;
            sds name = NULL;
            sds settings = json_get_key_as_sds(line, "$.settings");
            if (validate_json_object(line) == true &&
                json_get_string(line, "$.view", 1, NAME_LEN_MAX, &profile_view, vcb_isalnum, NULL) == true &&
                strcmp(profile_view, view) == 0 &&
                json_get_string(line, "$.name", 1, NAME_LEN_MAX, &name, vcb_isname, NULL) == true &&
                settings != NULL && validate_json_object(settings) == true)
            {
                sds key = view_profile_key(view, name);
                if (list_get_node(&mympd_state->view_profiles, key) == NULL &&
                    mympd_state->view_profiles.length < VIEW_PROFILE_MAX)
                {
                    list_push(&mympd_state->view_profiles, key, 0, line, NULL);
                }
                FREE_SDS(key);
            }
            FREE_SDS(profile_view);
            FREE_SDS(name);
            FREE_SDS(settings);
        }
        FREE_SDS(line);
        (void) fclose(fp);
        FREE_SDS(view);
    }
    (void) closedir(dir);
    FREE_SDS(directory);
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
    sds key = view_profile_key(view, name);
    sds profile = sdscatfmt(sdsempty(), "{\"view\":\"%s\",\"name\":\"%s\",\"settings\":%S}",
        view, name, settings);
    unsigned idx = list_get_node_idx(&mympd_state->view_profiles, key);
    bool rc = idx < mympd_state->view_profiles.length
        ? list_replace(&mympd_state->view_profiles, idx, key, 0, profile, NULL)
        : mympd_state->view_profiles.length < VIEW_PROFILE_MAX &&
            list_push(&mympd_state->view_profiles, key, 0, profile, NULL);
    FREE_SDS(profile);
    FREE_SDS(key);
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
    if (vcb_isalnum(view) == false || vcb_isname(name) == false) {
        return false;
    }
    if (strcmp(name, VIEW_PROFILE_DEFAULT) == 0) {
        return false;
    }
    sds key = view_profile_key(view, name);
    bool rc = list_remove_node_by_key(&mympd_state->view_profiles, key);
    FREE_SDS(key);
    return rc;
}

/**
 * Appends all layout profiles to the settings response.
 * @param mympd_state central state
 * @param buffer JSON settings buffer
 * @return updated JSON settings buffer
 */
sds mympd_api_settings_view_profiles_print(struct t_mympd_state *mympd_state, sds buffer) {
    buffer = sdscat(buffer, "\"viewProfiles\":[");
    struct t_list_node *current = mympd_state->view_profiles.head;
    for (unsigned i = 0; current != NULL; i++, current = current->next) {
        if (i > 0) {
            buffer = sdscatlen(buffer, ",", 1);
        }
        buffer = sdscatsds(buffer, current->value_p);
    }
    return sdscat(buffer, "],");
}
