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
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"

#include <inttypes.h>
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
