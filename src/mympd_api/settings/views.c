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
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_query.h"
#include "src/lib/list/list.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/lib/validate.h"

#include <stdio.h>
#include <string.h>

/**
 * Saves columns
 * @param mympd_state pointer to the t_mympd_state struct
 * @param view save columns for this view
 * @param mode mode for this view: table, grid
 * @param fields json object with the columns
 * @return true on success, else false
 */
bool mympd_api_settings_view_save(struct t_mympd_state *mympd_state, sds view, sds mode, sds fields) {
    if (strcmp(mode, "table") != 0 &&
        strcmp(mode, "list") != 0 &&
        strcmp(mode, "grid") != 0)
    {
        MYMPD_LOG_ERROR(NULL, "MYMPD_API_VIEW_SAVE: Unknown mode \"%s\"", mode);
        return false;
    }

    sds def = sdsnewlen("{", 1);
    def = tojson_char(def, "mode", mode, true);
    def = sdscat(def, "\"fields\":");
    def = sdscatsds(def, fields);
    def = sdscatlen(def, "}", 1);

    if (strcmp(view, "viewQueueCurrent") == 0) {
        mympd_state->view_queue_current = sds_replace(mympd_state->view_queue_current, def);
    }
    else if (strcmp(view, "viewQueueLastPlayed") == 0) {
        mympd_state->view_queue_last_played = sds_replace(mympd_state->view_queue_last_played, def);
    }
    else if (strcmp(view, "viewSearch") == 0) {
        mympd_state->view_search = sds_replace(mympd_state->view_search, def);
    }
    else if (strcmp(view, "viewBrowseDatabaseAlbumDetailInfo") == 0) {
        mympd_state->view_browse_database_album_detail_info = sds_replace(mympd_state->view_browse_database_album_detail_info, def);
    }
    else if (strcmp(view, "viewBrowseDatabaseAlbumDetail") == 0) {
        mympd_state->view_browse_database_album_detail = sds_replace(mympd_state->view_browse_database_album_detail, def);
    }
    else if (strcmp(view, "viewBrowseDatabaseAlbumList") == 0) {
        mympd_state->view_browse_database_album_list = sds_replace(mympd_state->view_browse_database_album_list, def);
    }
    else if (strcmp(view, "viewBrowseDatabaseTagList") == 0) {
        mympd_state->view_browse_database_tag_list = sds_replace(mympd_state->view_browse_database_tag_list, def);
    }
    else if (strcmp(view, "viewBrowsePlaylistDetail") == 0) {
        mympd_state->view_browse_playlist_detail = sds_replace(mympd_state->view_browse_playlist_detail, def);
    }
    else if (strcmp(view, "viewBrowsePlaylistList") == 0) {
        mympd_state->view_browse_playlist_list = sds_replace(mympd_state->view_browse_playlist_list, def);
    }
    else if (strcmp(view, "viewBrowseFilesystem") == 0) {
        mympd_state->view_browse_filesystem = sds_replace(mympd_state->view_browse_filesystem, def);
    }
    else if (strcmp(view, "viewPlayback") == 0) {
        mympd_state->view_playback = sds_replace(mympd_state->view_playback, def);
    }
    else if (strcmp(view, "viewQueueJukeboxSong") == 0) {
        mympd_state->view_queue_jukebox_song = sds_replace(mympd_state->view_queue_jukebox_song, def);
    }
    else if (strcmp(view, "viewQueueJukeboxAlbum") == 0) {
        mympd_state->view_queue_jukebox_album = sds_replace(mympd_state->view_queue_jukebox_album, def);
    }
    else if (strcmp(view, "viewBrowseRadioWebradiodb") == 0) {
        mympd_state->view_browse_radio_webradiodb = sds_replace(mympd_state->view_browse_radio_webradiodb, def);
    }
    else if (strcmp(view, "viewBrowseRadioFavorites") == 0) {
        mympd_state->view_browse_radio_favorites = sds_replace(mympd_state->view_browse_radio_favorites, def);
    }
    else {
        MYMPD_LOG_ERROR(NULL, "MYMPD_API_VIEW_SAVE: Unknown view \"%s\"", view);
        FREE_SDS(def);
        return false;
    }
    sds view_name = camel_to_snake(view);
    bool rc = state_file_write_sds(mympd_state->config->workdir, DIR_WORK_STATE, view_name, def);
    FREE_SDS(view_name);
    FREE_SDS(def);
    return rc;
}

/// Maximum number of named layout profiles.
#define VIEW_PROFILE_MAX 100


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
 * Serializes a saved profile as one state-file line.
 * @param buffer output buffer
 * @param current profile node
 * @param newline append newline
 * @return updated output buffer
 */
static sds view_profile_to_line(sds buffer, struct t_list_node *current, bool newline) {
    buffer = sdscatsds(buffer, current->value_p);
    if (newline == true) {
        buffer = sdscatlen(buffer, "\n", 1);
    }
    return buffer;
}

/**
 * Persists all saved layout profiles.
 * @param mympd_state central state
 * @return true on success, else false
 */
static bool view_profiles_write(struct t_mympd_state *mympd_state) {
    sds filepath = sdscatfmt(sdsempty(), "%S/%s/%s", mympd_state->config->workdir,
        DIR_WORK_STATE, "view_profiles");
    bool rc = list_write_to_disk(filepath, &mympd_state->view_profiles, view_profile_to_line);
    FREE_SDS(filepath);
    return rc;
}

/**
 * Loads named layout profiles from the state file.
 * @param mympd_state central state
 */
void mympd_api_settings_view_profiles_read(struct t_mympd_state *mympd_state) {
    sds filepath = sdscatfmt(sdsempty(), "%S/%s/%s", mympd_state->config->workdir,
        DIR_WORK_STATE, "view_profiles");
    FILE *fp = fopen(filepath, OPEN_FLAGS_READ);
    FREE_SDS(filepath);
    if (fp == NULL) {
        return;
    }

    sds line = sdsempty();
    while (sds_getline(fp, LINE_LENGTH_MAX, &line) >= 0) {
        sds view = NULL;
        sds name = NULL;
        sds mode = NULL;
        sds fields = json_get_key_as_sds(line, "$.fields");
        if (validate_json_object(line) == true &&
            json_get_string(line, "$.view", 1, NAME_LEN_MAX, &view, vcb_isalnum, NULL) == true &&
            json_get_string(line, "$.name", 1, NAME_LEN_MAX, &name, vcb_isname, NULL) == true &&
            json_get_string(line, "$.mode", 1, NAME_LEN_MAX, &mode, vcb_isalnum, NULL) == true &&
            fields != NULL && validate_json_array(fields) == true &&
            (strcmp(mode, "table") == 0 || strcmp(mode, "grid") == 0 || strcmp(mode, "list") == 0))
        {
            sds key = view_profile_key(view, name);
            if (list_get_node(&mympd_state->view_profiles, key) == NULL &&
                mympd_state->view_profiles.length < VIEW_PROFILE_MAX)
            {
                list_push(&mympd_state->view_profiles, key, 0, line, NULL);
            }
            FREE_SDS(key);
        }
        FREE_SDS(view);
        FREE_SDS(name);
        FREE_SDS(mode);
        FREE_SDS(fields);
    }
    FREE_SDS(line);
    (void) fclose(fp);
}

/**
 * Adds or updates a named layout profile.
 * @param mympd_state central state
 * @param view route view ID
 * @param name profile name
 * @param mode display mode
 * @param fields JSON array of display fields
 * @return true on success, else false
 */
bool mympd_api_settings_view_profile_save(struct t_mympd_state *mympd_state,
        sds view, sds name, sds mode, sds fields)
{
    if (vcb_isalnum(view) == false ||
        vcb_isname(name) == false ||
        (strcmp(mode, "table") != 0 && strcmp(mode, "list") != 0 && strcmp(mode, "grid") != 0))
    {
        return false;
    }
    sds key = view_profile_key(view, name);
    sds profile = sdscatfmt(sdsempty(), "{\"view\":\"%s\",\"name\":\"%s\",\"mode\":\"%s\",\"fields\":%S}",
        view, name, mode, fields);
    unsigned idx = list_get_node_idx(&mympd_state->view_profiles, key);
    bool rc = idx < mympd_state->view_profiles.length
        ? list_replace(&mympd_state->view_profiles, idx, key, 0, profile, NULL)
        : mympd_state->view_profiles.length < VIEW_PROFILE_MAX &&
            list_push(&mympd_state->view_profiles, key, 0, profile, NULL);
    FREE_SDS(profile);
    FREE_SDS(key);
    return rc == true && view_profiles_write(mympd_state) == true;
}

/**
 * Deletes a named layout profile.
 * @param mympd_state central state
 * @param view route view ID
 * @param name profile name
 * @return true on success, else false
 */
bool mympd_api_settings_view_profile_delete(struct t_mympd_state *mympd_state, sds view, sds name) {
    if (vcb_isalnum(view) == false || vcb_isname(name) == false) {
        return false;
    }
    sds key = view_profile_key(view, name);
    bool rc = list_remove_node_by_key(&mympd_state->view_profiles, key);
    FREE_SDS(key);
    return rc == true && view_profiles_write(mympd_state) == true;
}

/**
 * Appends all named profiles to the settings response.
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
