/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#ifndef MYMPD_API_SETTINGS_STATEFILES_DEF_H
#define MYMPD_API_SETTINGS_STATEFILES_DEF_H

/** @cond INTERNAL */
#define MYMPD_GLOBAL_STATE_MPD_ITEMS(X) \
    X("mpdHost", "mpd_host", STRING_SDS, mympd_state->mpd_state->mpd_host, mympd_state->mpd_state->mpd_host, vcb_isname, 0, 0) \
    X("mpdPort", "mpd_port", UINT, mympd_state->mpd_state->mpd_port, mympd_state->mpd_state->mpd_port, NULL, MPD_PORT_MIN, MPD_PORT_MAX) \
    X("mpdPass", "mpd_pass", STRING_SDS, mympd_state->mpd_state->mpd_pass, mympd_state->mpd_state->mpd_pass, vcb_isname, 0, 0) \
    X("mpdBinarylimit", "mpd_binarylimit", UINT, mympd_state->mpd_state->mpd_binarylimit, mympd_state->mpd_state->mpd_binarylimit, NULL, MPD_BINARY_CHUNK_SIZE_MIN, MPD_BINARY_CHUNK_SIZE_MAX) \
    X("mpdTimeout", "mpd_timeout", UINT, mympd_state->mpd_state->mpd_timeout, mympd_state->mpd_state->mpd_timeout, NULL, MPD_TIMEOUT_MIN, MPD_TIMEOUT_MAX) \
    X("mpdKeepalive", "mpd_keepalive", BOOL, mympd_state->mpd_state->mpd_keepalive, mympd_state->mpd_state->mpd_keepalive, NULL, 0, 0) \
    X("mpdStringnormalization", "mpd_stringnormalization", BOOL, mympd_state->mpd_state->mpd_stringnormalization, mympd_state->mpd_state->mpd_stringnormalization, NULL, 0, 0)

#define MYMPD_GLOBAL_STATE_STICKERDB_ITEMS(X) \
    X("stickerdbMpdHost", "stickerdb_mpd_host", STRING_SDS, mympd_state->stickerdb->mpd_state->mpd_host, mympd_state->stickerdb->mpd_state->mpd_host, vcb_isname, 0, 0) \
    X("stickerdbMpdPort", "stickerdb_mpd_port", UINT, mympd_state->stickerdb->mpd_state->mpd_port, mympd_state->stickerdb->mpd_state->mpd_port, NULL, MPD_PORT_MIN, MPD_PORT_MAX) \
    X("stickerdbMpdPass", "stickerdb_mpd_pass", STRING_SDS, mympd_state->stickerdb->mpd_state->mpd_pass, mympd_state->stickerdb->mpd_state->mpd_pass, vcb_isname, 0, 0) \
    X("stickerdbMpdTimeout", "stickerdb_mpd_timeout", UINT, mympd_state->stickerdb->mpd_state->mpd_timeout, mympd_state->stickerdb->mpd_state->mpd_timeout, NULL, MPD_TIMEOUT_MIN, MPD_TIMEOUT_MAX) \
    X("stickerdbMpdKeepalive", "stickerdb_mpd_keepalive", BOOL, mympd_state->stickerdb->mpd_state->mpd_keepalive, mympd_state->stickerdb->mpd_state->mpd_keepalive, NULL, 0, 0)

#define MYMPD_GLOBAL_STATE_SETTINGS_BEFORE_VIEWS(X) \
    X("tagList", "tag_list", STRING_SDS, mympd_state->mpd_state->tag_list, mympd_state->mpd_state->tag_list, vcb_istaglist, 0, 0) \
    X("lastPlayedCount", "last_played_count", UINT, mympd_state->last_played_count, mympd_state->last_played_count, NULL, 0, MPD_PLIST_LENGTH_MAX) \
    X("bookletName", "booklet_name", STRING_SDS, mympd_state->booklet_name, mympd_state->booklet_name, vcb_isfilename, 0, 0) \
    X("infoTxtName", "info_txt_name", STRING_SDS, mympd_state->info_txt_name, mympd_state->info_txt_name, vcb_isfilename, 0, 0) \
    X("tagListSearch", "tag_list_search", STRING_SDS, mympd_state->tag_list_search, mympd_state->tag_list_search, vcb_istaglist, 0, 0) \
    X("tagListBrowse", "tag_list_browse", STRING_SDS, mympd_state->tag_list_browse, mympd_state->tag_list_browse, vcb_istaglist, 0, 0) \
    X("smartpls", "smartpls", BOOL, mympd_state->smartpls, mympd_state->smartpls, NULL, 0, 0) \
    X("smartplsSort", "smartpls_sort", STRING_SDS, mympd_state->smartpls_sort, mympd_state->smartpls_sort, vcb_ismpdsort, 0, 0) \
    X("smartplsPrefix", "smartpls_prefix", STRING_SDS, mympd_state->smartpls_prefix, mympd_state->smartpls_prefix, vcb_isname, 0, 0) \
    X("smartplsInterval", "smartpls_interval", INT, mympd_state->smartpls_interval, mympd_state->smartpls_interval, NULL, TIMER_INTERVAL_MIN, TIMER_INTERVAL_MAX) \
    X("smartplsGenerateTagList", "smartpls_generate_tag_list", STRING_SDS, mympd_state->smartpls_generate_tag_list, mympd_state->smartpls_generate_tag_list, vcb_istaglist, 0, 0)

#define MYMPD_GLOBAL_STATE_SETTINGS_AFTER_VIEWS(X) \
    X("imageNamesSm", "image_names_sm", STRING_SDS, mympd_state->image_names_sm, mympd_state->image_names_sm, vcb_isfilename, 0, 0) \
    X("imageNamesMd", "image_names_md", STRING_SDS, mympd_state->image_names_md, mympd_state->image_names_md, vcb_isfilename, 0, 0) \
    X("imageNamesLg", "image_names_lg", STRING_SDS, mympd_state->image_names_lg, mympd_state->image_names_lg, vcb_isfilename, 0, 0) \
    X("musicDirectory", "music_directory", STRING_SDS, mympd_state->music_directory, mympd_state->music_directory, vcb_isfilepath, 0, 0) \
    X("playlistDirectory", "playlist_directory", STRING_SDS, mympd_state->playlist_directory, mympd_state->playlist_directory, vcb_isfilepath, 0, 0) \
    X("volumeMin", "volume_min", UINT, mympd_state->volume_min, mympd_state->volume_min, NULL, VOLUME_MIN, VOLUME_MAX) \
    X("volumeMax", "volume_max", UINT, mympd_state->volume_max, mympd_state->volume_max, NULL, VOLUME_MIN, VOLUME_MAX) \
    X("volumeStep", "volume_step", UINT, mympd_state->volume_step, mympd_state->volume_step, NULL, VOLUME_STEP_MIN, VOLUME_STEP_MAX) \
    X("webuiSettings", "webui_settings", STRING_SDS, mympd_state->webui_settings, mympd_state->webui_settings, validate_json_object, 0, 0) \
    X("lyricsUsltExt", "lyrics_uslt_ext", STRING_SDS, mympd_state->lyrics.uslt_ext, mympd_state->lyrics.uslt_ext, vcb_isalnum, 0, 0) \
    X("lyricsSyltExt", "lyrics_sylt_ext", STRING_SDS, mympd_state->lyrics.sylt_ext, mympd_state->lyrics.sylt_ext, vcb_isalnum, 0, 0) \
    X("lyricsVorbisUslt", "lyrics_vorbis_uslt", STRING_SDS, mympd_state->lyrics.vorbis_uslt, mympd_state->lyrics.vorbis_uslt, vcb_isalnum, 0, 0) \
    X("lyricsVorbisSylt", "lyrics_vorbis_sylt", STRING_SDS, mympd_state->lyrics.vorbis_sylt, mympd_state->lyrics.vorbis_sylt, vcb_isalnum, 0, 0) \
    X("tagDiscEmptyIsFirst", "tag_disc_empty_is_first", BOOL, mympd_state->tag_disc_empty_is_first, mympd_state->tag_disc_empty_is_first, NULL, 0, 0)

#define MYMPD_PARTITION_STATE_ITEMS(X) \
    X("autoPlay", "auto_play", BOOL, partition_state->auto_play, partition_state->auto_play, NULL, 0, 0) \
    X("jukeboxMode", "jukebox_mode", UINT, partition_state->jukebox.mode, partition_state->jukebox.mode, NULL, JUKEBOX_MODE_MIN, JUKEBOX_MODE_MAX) \
    X("jukeboxPlaylist", "jukebox_playlist", STRING_SDS, partition_state->jukebox.playlist, partition_state->jukebox.playlist, vcb_isfilename, 0, 0) \
    X("jukeboxQueueLength", "jukebox_queue_length", UINT, partition_state->jukebox.queue_length, partition_state->jukebox.queue_length, NULL, JUKEBOX_QUEUE_MIN, JUKEBOX_QUEUE_MAX) \
    X("jukeboxLastPlayed", "jukebox_last_played", UINT, partition_state->jukebox.last_played, partition_state->jukebox.last_played, NULL, JUKEBOX_LAST_PLAYED_MIN, JUKEBOX_LAST_PLAYED_MAX) \
    X("jukeboxUniqTag", "jukebox_uniq_tag", TAG, partition_state->jukebox.uniq_tag.tags[0], partition_state->jukebox.uniq_tag.tags[0], NULL, 0, 0) \
    X("jukeboxIgnoreHated", "jukebox_ignore_hated", BOOL, partition_state->jukebox.ignore_hated, MYMPD_JUKEBOX_IGNORE_HATED, NULL, 0, 0) \
    X("jukeboxAutostart", "jukebox_autostart", BOOL, partition_state->jukebox.autostart, MYMPD_JUKEBOX_AUTOSTART, NULL, 0, 0) \
    X("jukeboxFilterInclude", "jukebox_filter_include", STRING_SDS, partition_state->jukebox.filter_include, partition_state->jukebox.filter_include, vcb_issearchexpression_song, 0, 0) \
    X("jukeboxFilterExclude", "jukebox_filter_exclude", STRING_SDS, partition_state->jukebox.filter_exclude, partition_state->jukebox.filter_exclude, vcb_issearchexpression_song, 0, 0) \
    X("jukeboxMinSongDuration", "jukebox_min_song_duration", UINT, partition_state->jukebox.min_song_duration, partition_state->jukebox.min_song_duration, NULL, 0, JUKEBOX_MIN_SONG_DURATION_MAX) \
    X("jukeboxMaxSongDuration", "jukebox_max_song_duration", UINT, partition_state->jukebox.max_song_duration, partition_state->jukebox.max_song_duration, NULL, 0, JUKEBOX_MAX_SONG_DURATION_MAX) \
    X("highlightColor", "highlight_color", STRING_SDS, partition_state->highlight_color, partition_state->highlight_color, vcb_ishexcolor, 0, 0) \
    X("highlightColorContrast", "highlight_color_contrast", STRING_SDS, partition_state->highlight_color_contrast, partition_state->highlight_color_contrast, vcb_ishexcolor, 0, 0) \
    X("mpdStreamPort", "mpd_stream_port", UINT, partition_state->mpd_stream_port, partition_state->mpd_stream_port, NULL, MPD_PORT_MIN, MPD_PORT_MAX) \
    X("streamUri", "stream_uri", STRING_SDS, partition_state->stream_uri, partition_state->stream_uri, vcb_isuri, 0, 0)

#define MYMPD_STATE_READ_BOOL(workdir, dir, filename, field, default_value, validator, min, max) \
    field = state_file_rw_bool(workdir, dir, filename, default_value, true);
#define MYMPD_STATE_READ_UINT(workdir, dir, filename, field, default_value, validator, min, max) \
    field = state_file_rw_uint(workdir, dir, filename, default_value, min, max, true);
#define MYMPD_STATE_READ_INT(workdir, dir, filename, field, default_value, validator, min, max) \
    field = state_file_rw_int(workdir, dir, filename, default_value, min, max, true);
#define MYMPD_STATE_READ_STRING_SDS(workdir, dir, filename, field, default_value, validator, min, max) \
    field = state_file_rw_string_sds(workdir, dir, filename, default_value, validator, true);
#define MYMPD_STATE_READ_TAG(workdir, dir, filename, field, default_value, validator, min, max) \
    field = state_file_rw_tag(workdir, dir, filename, default_value, true);

/** @endcond */

#endif
