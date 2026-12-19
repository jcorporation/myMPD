/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD settings print API
 */

#include "compile_time.h"
#include "src/mympd_api/settings/print.h"

#include "src/lib/api/api.h"
#include "src/lib/cache/cache_rax_album.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/mympd_api/jukebox.h"
#include "src/mympd_api/sticker.h"
#include "src/mympd_api/settings/views.h"
#include "src/mympd_api/trigger.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/presets.h"
#include "src/mympd_client/shortcuts.h"
#include "src/mympd_client/tags.h"

#include <inttypes.h>
#include <string.h>

/**
 * Prints all settings
 * @param mympd_state pointer to mympd state
 * @param partition_state pointer to partition state
 * @param buffer already allocated sds string to append the response
 * @param request_id jsonrpc request id
 * @return pointer to buffer
 */
sds mympd_api_settings_get(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state, sds buffer, unsigned request_id) {
    enum mympd_cmd_ids cmd_id = MYMPD_API_SETTINGS_GET;

    buffer = jsonrpc_respond_start(buffer, cmd_id, request_id);
    buffer = tojson_char(buffer, "mympdVersion", MYMPD_VERSION, true);
    buffer = sdscatfmt(buffer, "\"libmpdclientVersion\": \"%i.%i.%i\",", LIBMPDCLIENT_MAJOR_VERSION, LIBMPDCLIENT_MINOR_VERSION, LIBMPDCLIENT_PATCH_VERSION);
    // mpd connection
    buffer = tojson_sds(buffer, "mpdHost", partition_state->mpd_state->mpd_host, true);
    buffer = tojson_uint(buffer, "mpdPort", partition_state->mpd_state->mpd_port, true);
    buffer = tojson_char(buffer, "mpdPass", "dontsetpassword", true);
    buffer = tojson_uint(buffer, "mpdTimeout", partition_state->mpd_state->mpd_timeout, true);
    buffer = tojson_bool(buffer, "mpdKeepalive", partition_state->mpd_state->mpd_keepalive, true);
    buffer = tojson_uint(buffer, "mpdBinarylimit", partition_state->mpd_state->mpd_binarylimit, true);
    buffer = tojson_bool(buffer, "mpdStringnormalization", partition_state->mpd_state->mpd_stringnormalization, true);
    // stickerdb connection
    buffer = tojson_sds(buffer, "stickerdbMpdHost", mympd_state->stickerdb->mpd_state->mpd_host, true);
    buffer = tojson_uint(buffer, "stickerdbMpdPort", mympd_state->stickerdb->mpd_state->mpd_port, true);
    buffer = tojson_char(buffer, "stickerdbMpdPass", "dontsetpassword", true);
    buffer = tojson_uint(buffer, "stickerdbMpdTimeout", mympd_state->stickerdb->mpd_state->mpd_timeout, true);
    buffer = tojson_bool(buffer, "stickerdbMpdKeepalive", mympd_state->stickerdb->mpd_state->mpd_keepalive, true);
    // other settings
    buffer = tojson_bool(buffer, "pin", (sdslen(mympd_state->config->pin_hash) == 0 ? false : true), true);
    #ifdef MYMPD_DEBUG
        buffer = tojson_bool(buffer, "debugMode", true, true);
        buffer = tojson_char(buffer, "scriptsUri", SCRIPTS_URI_DEBUG, true);
        buffer = tojson_char(buffer, "scriptsImportUri", SCRIPTS_IMPORT_URI_DEBUG, true);
    #else
        buffer = tojson_bool(buffer, "debugMode", false, true);
        buffer = tojson_char(buffer, "scriptsUri", SCRIPTS_URI_RELEASE, true);
        buffer = tojson_char(buffer, "scriptsImportUri", SCRIPTS_IMPORT_URI_RELEASE, true);
    #endif
    buffer = tojson_sds(buffer, "imageNamesSm", mympd_state->image_names_sm, true);
    buffer = tojson_sds(buffer, "imageNamesMd", mympd_state->image_names_md, true);
    buffer = tojson_sds(buffer, "imageNamesLg", mympd_state->image_names_lg, true);
    buffer = tojson_int(buffer, "loglevel", loglevel, true);
    buffer = tojson_bool(buffer, "smartpls", mympd_state->smartpls, true);
    buffer = tojson_sds(buffer, "smartplsSort", mympd_state->smartpls_sort, true);
    buffer = tojson_sds(buffer, "smartplsPrefix", mympd_state->smartpls_prefix, true);
    buffer = tojson_int(buffer, "smartplsInterval", mympd_state->smartpls_interval, true);
    buffer = tojson_uint(buffer, "lastPlayedCount", mympd_state->last_played_count, true);
    buffer = tojson_sds(buffer, "musicDirectory", mympd_state->music_directory, true);
    buffer = tojson_sds(buffer, "playlistDirectory", mympd_state->playlist_directory, true);
    buffer = tojson_sds(buffer, "bookletName", mympd_state->booklet_name, true);
    buffer = tojson_sds(buffer, "infoTxtName", mympd_state->info_txt_name, true);
    buffer = tojson_uint(buffer, "volumeMin", mympd_state->volume_min, true);
    buffer = tojson_uint(buffer, "volumeMax", mympd_state->volume_max, true);
    buffer = tojson_uint(buffer, "volumeStep", mympd_state->volume_step, true);
    buffer = tojson_sds(buffer, "lyricsUsltExt", mympd_state->lyrics.uslt_ext, true);
    buffer = tojson_sds(buffer, "lyricsSyltExt", mympd_state->lyrics.sylt_ext, true);
    buffer = tojson_sds(buffer, "lyricsVorbisUslt", mympd_state->lyrics.vorbis_uslt, true);
    buffer = tojson_sds(buffer, "lyricsVorbisSylt", mympd_state->lyrics.vorbis_sylt, true);
    buffer = tojson_raw(buffer, "viewHome", MYMPD_VIEW_HOME, true);
    buffer = tojson_raw_sds(buffer, "viewSearch", mympd_state->view_search, true);
    buffer = tojson_raw_sds(buffer, "viewBrowseDatabaseAlbumDetailInfo", mympd_state->view_browse_database_album_detail_info, true);
    buffer = tojson_raw_sds(buffer, "viewBrowseDatabaseAlbumDetail", mympd_state->view_browse_database_album_detail, true);
    buffer = tojson_raw_sds(buffer, "viewBrowseDatabaseAlbumList", mympd_state->view_browse_database_album_list, true);
    buffer = tojson_raw_sds(buffer, "viewBrowseDatabaseTagList", mympd_state->view_browse_database_tag_list, true);
    buffer = tojson_raw_sds(buffer, "viewBrowsePlaylistList", mympd_state->view_browse_playlist_list, true);
    buffer = tojson_raw_sds(buffer, "viewBrowsePlaylistDetail", mympd_state->view_browse_playlist_detail, true);
    buffer = tojson_raw_sds(buffer, "viewBrowseFilesystem", mympd_state->view_browse_filesystem, true);
    buffer = tojson_raw_sds(buffer, "viewPlayback", mympd_state->view_playback, true);
    buffer = tojson_raw_sds(buffer, "viewQueueCurrent", mympd_state->view_queue_current, true);
    buffer = tojson_raw_sds(buffer, "viewQueueLastPlayed", mympd_state->view_queue_last_played, true);
    buffer = tojson_raw_sds(buffer, "viewQueueJukeboxSong", mympd_state->view_queue_jukebox_song, true);
    buffer = tojson_raw_sds(buffer, "viewQueueJukeboxAlbum", mympd_state->view_queue_jukebox_album, true);
    buffer = tojson_raw_sds(buffer, "viewBrowseRadioWebradiodb", mympd_state->view_browse_radio_webradiodb, true);
    buffer = tojson_raw_sds(buffer, "viewBrowseRadioFavorites", mympd_state->view_browse_radio_favorites, true);
    buffer = mympd_api_settings_view_profiles_print(mympd_state, buffer);
    buffer = tojson_raw(buffer, "navbarIcons", mympd_state->navbar_icons, true);
    buffer = tojson_bool(buffer, "tagDiscEmptyIsFirst", mympd_state->tag_disc_empty_is_first, true);
    buffer = tojson_char(buffer, "albumMode", lookup_album_mode(mympd_state->config->albums.mode), true);
    buffer = tojson_char(buffer, "albumGroupTag", mpd_tag_name(mympd_state->config->albums.group_tag), true);
    buffer = tojson_raw_sds(buffer, "webuiSettings", mympd_state->webui_settings, true);
    //partition specific settings
    buffer = sdscat(buffer, "\"partition\":{");
    const char *jukebox_mode_str = jukebox_mode_lookup(partition_state->jukebox.mode);
    buffer = tojson_char(buffer, "jukeboxMode", jukebox_mode_str, true);
    buffer = tojson_sds(buffer, "jukeboxPlaylist", partition_state->jukebox.playlist, true);
    buffer = tojson_uint(buffer, "jukeboxQueueLength", partition_state->jukebox.queue_length, true);
    buffer = tojson_char(buffer, "jukeboxUniqTag", mpd_tag_name(partition_state->jukebox.uniq_tag.tags[0]), true);
    buffer = tojson_uint(buffer, "jukeboxLastPlayed", partition_state->jukebox.last_played, true);
    buffer = tojson_bool(buffer, "jukeboxIgnoreHated", partition_state->jukebox.ignore_hated, true);
    buffer = tojson_bool(buffer, "jukeboxAutostart", partition_state->jukebox.autostart, true);
    buffer = tojson_sds(buffer, "jukeboxFilterInclude", partition_state->jukebox.filter_include, true);
    buffer = tojson_sds(buffer, "jukeboxFilterExclude", partition_state->jukebox.filter_exclude, true);
    buffer = tojson_uint(buffer, "jukeboxMinSongDuration", partition_state->jukebox.min_song_duration, true);
    buffer = tojson_uint(buffer, "jukeboxMaxSongDuration", partition_state->jukebox.max_song_duration, true);
    buffer = tojson_bool(buffer, "autoPlay", partition_state->auto_play, true);
    buffer = tojson_sds(buffer, "highlightColor", partition_state->highlight_color, true);
    buffer = tojson_sds(buffer, "highlightColorContrast", partition_state->highlight_color_contrast, true);
    buffer = tojson_uint(buffer, "mpdStreamPort", partition_state->mpd_stream_port, true);
    buffer = tojson_sds(buffer, "streamUri", partition_state->stream_uri, true);
    buffer = sdscat(buffer, "\"presets\": [");
    buffer = presets_list(&partition_state->preset_list, buffer);
    buffer = sdscatlen(buffer, "],", 2);
    if (partition_state->conn_state == MPD_CONNECTED) {
        //mpd options
        buffer = tojson_bool(buffer, "mpdConnected", true, true);
        if (mpd_command_list_begin(partition_state->conn, true)) {
            if (mpd_send_status(partition_state->conn) == false ||
                mpd_send_replay_gain_status(partition_state->conn) == false)
            {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_status, mpd_send_replay_gain_status");
            }
            if (mympd_client_command_list_end_check(partition_state) == false) {
                sdsclear(buffer);
                return jsonrpc_respond_message(buffer, cmd_id, request_id, JSONRPC_FACILITY_MPD, JSONRPC_SEVERITY_ERROR,
                    "Failure querying MPD status.");
            }
        }
        else {
            MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
        }
        struct mpd_status *status = mpd_recv_status(partition_state->conn);
        enum mpd_replay_gain_mode replay_gain_mode = MPD_REPLAY_UNKNOWN;
        if (mpd_response_next(partition_state->conn)) {
            replay_gain_mode = mpd_recv_replay_gain_status(partition_state->conn);
        }
        if (status != NULL) {
            enum mpd_single_state single_state = mpd_status_get_single_state(status);
            buffer = tojson_char(buffer, "single", mpd_lookup_single_state(single_state), true);
            buffer = tojson_uint(buffer, "crossfade", mpd_status_get_crossfade(status), true);
            buffer = tojson_float(buffer, "mixrampDb", mpd_status_get_mixrampdb(status), true);
            buffer = tojson_float(buffer, "mixrampDelay", mpd_status_get_mixrampdelay(status), true);
            buffer = tojson_bool(buffer, "repeat", mpd_status_get_repeat(status), true);
            buffer = tojson_bool(buffer, "random", mpd_status_get_random(status), true);
            enum mpd_consume_state consume_state = mpd_status_get_consume_state(status);
            buffer = tojson_char(buffer, "consume", mpd_lookup_consume_state(consume_state), true);
            buffer = tojson_char(buffer, "replaygain", mpd_lookup_replay_gain_mode(replay_gain_mode), false);
            mpd_status_free(status);
        }
        if (mympd_check_error_and_recover_respond(partition_state, &buffer, cmd_id, request_id, "mpd_run_status") == false) {
            return buffer;
        }
    }
    else {
        //not connected to mpd
        buffer = tojson_bool(buffer, "mpdConnected", false, false);
    }
    //features
    buffer = sdscat(buffer, "},\"features\":{");
    // config settings
    buffer = tojson_bool(buffer, "featStickersEnabled", mympd_state->config->stickers, true);
    buffer = tojson_bool(buffer, "featWebradioDB", partition_state->config->webradiodb, true);
    buffer = tojson_bool(buffer, "featCacert", (mympd_state->config->custom_cert == false && mympd_state->config->ssl == true ? true : false), true);
    // compile time options
    #ifdef MYMPD_ENABLE_LUA
        buffer = tojson_bool(buffer, "featScripting", true, false);
    #else
        buffer = tojson_bool(buffer, "featScripting", false, false);
    #endif
    // MPD feature detection
    if (partition_state->conn_state == MPD_CONNECTED) {
        buffer = sdscatlen(buffer, ",", 1);
        buffer = tojson_bool(buffer, "featPlaylists", partition_state->mpd_state->feat.playlists, true);
        buffer = tojson_bool(buffer, "featTags", partition_state->mpd_state->feat.tags, true);
        buffer = tojson_bool(buffer, "featLibrary", partition_state->mpd_state->feat.library, true);
        buffer = tojson_bool(buffer, "featStickers", mympd_state->stickerdb->mpd_state->feat.stickers, true);
        buffer = tojson_bool(buffer, "featStickerAdv", mympd_state->stickerdb->mpd_state->feat.advsticker, true);
        buffer = tojson_bool(buffer, "featFingerprint", partition_state->mpd_state->feat.fingerprint, true);
        buffer = tojson_bool(buffer, "featMounts", partition_state->mpd_state->feat.mount, true);
        buffer = tojson_bool(buffer, "featNeighbors", partition_state->mpd_state->feat.neighbor, true);
        buffer = tojson_bool(buffer, "featAdvqueue", partition_state->mpd_state->feat.advqueue, true);
        buffer = tojson_bool(buffer, "featConsumeOneshot", partition_state->mpd_state->feat.consume_oneshot, true);
        buffer = tojson_bool(buffer, "featPlaylistDirAuto", partition_state->mpd_state->feat.playlist_dir_auto, true);
        buffer = tojson_bool(buffer, "featStartsWith", partition_state->mpd_state->feat.starts_with, true);
        buffer = tojson_bool(buffer, "featPcre", partition_state->mpd_state->feat.pcre, true);
        buffer = tojson_bool(buffer, "featDbAdded", partition_state->mpd_state->feat.db_added, true);
        buffer = tojson_bool(buffer, "featStringnormalization", partition_state->mpd_state->feat.mpd_0_25_0, true);
        buffer = tojson_bool(buffer, "featMoveOutput", !partition_state->mpd_state->feat.mpd_0_25_0, false);
    }
    buffer = sdscatlen(buffer, "}", 1);
    if (partition_state->conn_state == MPD_CONNECTED) {
        buffer = sdscatlen(buffer, ",", 1);
        buffer = tojson_sds(buffer, "musicDirectoryValue", partition_state->mpd_state->music_directory_value, true);
        buffer = tojson_sds(buffer, "playlistDirectoryValue", partition_state->mpd_state->playlist_directory_value, true);
        //taglists
        buffer = print_tags_array(buffer, "tagList", &partition_state->mpd_state->tags_mympd);
        buffer = sdscatlen(buffer, ",", 1);
        buffer = print_tags_array(buffer, "tagListSearch", &partition_state->mpd_state->tags_search);
        buffer = sdscatlen(buffer, ",", 1);
        buffer = print_tags_array(buffer, "tagListBrowse", &partition_state->mpd_state->tags_browse);
        buffer = sdscatlen(buffer, ",", 1);
        buffer = print_tags_array(buffer, "tagListMpd", &partition_state->mpd_state->tags_mpd);
        buffer = sdscatlen(buffer, ",", 1);
        buffer = print_tags_array(buffer, "tagListAlbum", &partition_state->mpd_state->tags_album);
        buffer = sdscatlen(buffer, ",", 1);
        buffer = print_tags_array(buffer, "smartplsGenerateTagList", &mympd_state->smartpls_generate_tag_types);
        //trigger events
        buffer = sdscat(buffer, ",\"triggerEvents\":{");
        buffer = mympd_api_trigger_print_event_list(buffer);
        buffer = sdscatlen(buffer, "}", 1);
        //sticker types
        buffer = sdscat(buffer, ",\"stickerTypes\":[");
        buffer = mympd_api_sticker_print_types(mympd_state->stickerdb, buffer);
        buffer = sdscatlen(buffer, "]", 1);
    }
    buffer = jsonrpc_end(buffer);
    return buffer;
}
