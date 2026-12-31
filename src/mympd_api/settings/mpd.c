/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD MPD connection settings and options
 */

#include "compile_time.h"
#include "src/mympd_api/settings/mpd.h"


#include "src/lib/api/notify.h"
#include "src/lib/api/request.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_query.h"
#include "src/lib/list/list.h"
#include "src/lib/log.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep
#include "src/lib/number/convert.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/lib/validate.h"
#include "src/mympd_api/jukebox.h"
#include "src/mympd_api/settings/common.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/presets.h"
#include "src/mympd_client/shortcuts.h"
#include "src/mympd_client/tags.h"

#include <inttypes.h>
#include <string.h>

/**
 * Saves connection specific settings
 * @param path jsonrpc path
 * @param key setting key
 * @param value setting value
 * @param vtype value type
 * @param vcb validation callback (unused)
 * @param userdata pointer to the t_mympd_state struct
 * @param error pointer to t_json_parse_error
 * @return true on success, else false
 */
bool mympd_api_settings_connection_save(const char *path, sds key, sds value, enum json_vtype vtype, validate_callback vcb, void *userdata, struct t_json_parse_error *error) {
    (void) vcb;
    struct t_mympd_state *mympd_state = (struct t_mympd_state *)userdata;
    const char *state_filename = mympd_api_statefile_name(key);
    if (state_filename == NULL) {
        set_invalid_field(error, path, key);
        return false;
    }

    MYMPD_LOG_DEBUG(NULL, "Parse setting \"%s\": \"%s\" (%s)", key, value, get_mjson_toktype_name(vtype));

    if ((strcmp(key, "mpdHost") == 0 || strcmp(key, "stickerdbMpdHost") == 0) &&
        vtype == JSON_TOK_STRING)
    {
        if (vcb_isfilepath(value) == false) {
            set_invalid_value(error, path, key, value, "Must be a socket, ip-address or dns-name");
            return false;
        }
        if (strcmp(key, "mpdHost") == 0) {
            mympd_state->mpd_state->mpd_host = sds_replace(mympd_state->mpd_state->mpd_host, value);
        }
        else {
            // stickerdb connection
            mympd_state->stickerdb->mpd_state->mpd_host = sds_replace(mympd_state->stickerdb->mpd_state->mpd_host, value);
        }
    }
    else if ((strcmp(key, "mpdPort") == 0 || strcmp(key, "stickerdbMpdPort") == 0) &&
        vtype == JSON_TOK_NUMBER)
    {
        unsigned mpd_port;
        enum str2int_errno rc = str2uint(&mpd_port, value);
        if (rc != STR2INT_SUCCESS || mpd_port < MPD_PORT_MIN || mpd_port > MPD_PORT_MAX) {
            set_invalid_value(error, path, key, value, "Allowed port range is between 1024 and 65535");
            return false;
        }
        if (strcmp(key, "mpdPort") == 0) {
            mympd_state->mpd_state->mpd_port = mpd_port;
        }
        else {
            // stickerdb connection
            mympd_state->stickerdb->mpd_state->mpd_port = mpd_port;
        }
    }
    else if ((strcmp(key, "mpdPass") == 0 || strcmp(key, "stickerdbMpdPass") == 0) &&
        vtype == JSON_TOK_STRING)
    {
        if (strcmp(value, "dontsetpassword") != 0) {
            if (vcb_isname(value) == false) {
                set_invalid_value(error, path, key, value, "Invalid characters in MPD password");
                return false;
            }
            if (strcmp(key, "mpdPass") == 0) {
                mympd_state->mpd_state->mpd_pass = sds_replace(mympd_state->mpd_state->mpd_pass, value);
            }
            else {
                // stickerdb connection
                mympd_state->stickerdb->mpd_state->mpd_pass = sds_replace(mympd_state->stickerdb->mpd_state->mpd_pass, value);
            }
        }
        else {
            //keep old password
            return true;
        }
    }
    else if ((strcmp(key, "mpdTimeout") == 0 || strcmp(key, "stickerdbMpdTimeout") == 0) &&
        vtype == JSON_TOK_NUMBER)
    {
        unsigned mpd_timeout;
        enum str2int_errno rc = str2uint(&mpd_timeout, value);
        if (rc != STR2INT_SUCCESS || mpd_timeout < MPD_TIMEOUT_MIN || mpd_timeout > MPD_TIMEOUT_MAX) {
            set_invalid_value(error, path, key, value, "Must be a number between 10 and 1000");
            return false;
        }
        if (strcmp(key, "mpdTimeout") == 0) {
            if (mpd_timeout != mympd_state->mpd_state->mpd_timeout) {
                mympd_state->mpd_state->mpd_timeout = mpd_timeout;
                enable_set_conn_options(mympd_state);
            }
        }
        else {
            // stickerdb connection
            mympd_state->stickerdb->mpd_state->mpd_timeout = mpd_timeout;
            // this disconnects the stickerdb connection on next stickerdb call
            mympd_state->stickerdb->conn_state = MPD_FAILURE;
        }
    }
    else if (strcmp(key, "mpdKeepalive") == 0 || strcmp(key, "stickerdbMpdKeepalive") == 0) {
        if (vtype != JSON_TOK_TRUE && vtype != JSON_TOK_FALSE) {
            set_invalid_value(error, path, key, value, "Must be a boolean value");
            return false;
        }
        bool keepalive = vtype == JSON_TOK_TRUE
            ? true
            : false;
        if (strcmp(key, "mpdKeepalive") == 0) {
            if (keepalive != mympd_state->mpd_state->mpd_keepalive) {
                mympd_state->mpd_state->mpd_keepalive = keepalive;
                enable_set_conn_options(mympd_state);
            }
        }
        else {
            // stickerdb connection
            mympd_state->stickerdb->mpd_state->mpd_keepalive = keepalive;
            // this disconnects the stickerdb connection on next stickerdb call
            mympd_state->stickerdb->conn_state = MPD_FAILURE;
        }
    }
    else if (strcmp(key, "mpdBinarylimit") == 0 && vtype == JSON_TOK_NUMBER) {
        unsigned binarylimit;
        enum str2int_errno rc = str2uint(&binarylimit, value);
        if (rc != STR2INT_SUCCESS || binarylimit < MPD_BINARY_CHUNK_SIZE_MIN || binarylimit > MPD_BINARY_CHUNK_SIZE_MAX) {
            set_invalid_value(error, path, key, value, "Number is out of valid range");
            return false;
        }
        if (binarylimit != mympd_state->mpd_state->mpd_binarylimit) {
            mympd_state->mpd_state->mpd_binarylimit = binarylimit;
            enable_set_conn_options(mympd_state);
        }
    }
    else if (strcmp(key, "mpdStringnormalization") == 0) {
        if (vtype != JSON_TOK_TRUE && vtype != JSON_TOK_FALSE) {
            set_invalid_value(error, path, key, value, "Must be a boolean value");
            return false;
        }
        bool stringnormalization = vtype == JSON_TOK_TRUE
            ? true
            : false;
        if (stringnormalization != mympd_state->mpd_state->mpd_stringnormalization) {
            mympd_state->mpd_state->mpd_stringnormalization = stringnormalization;
            enable_set_conn_options(mympd_state);
        }
    }
    else if (strcmp(key, "musicDirectory") == 0 && vtype == JSON_TOK_STRING) {
        if (vcb_isfilepath(value) == false) {
            set_invalid_value(error, path, key, value, "Must be none, auto or an absolute path");
            return false;
        }
        mympd_state->music_directory = sds_replace(mympd_state->music_directory, value);
        sds_strip_slash(mympd_state->music_directory);
    }
    else if (strcmp(key, "playlistDirectory") == 0 && vtype == JSON_TOK_STRING) {
        if (vcb_isfilepath(value) == false) {
            set_invalid_value(error, path, key, value, "Must be none, auto or an absolute path");
            return false;
        }
        mympd_state->playlist_directory = sds_replace(mympd_state->playlist_directory, value);
        sds_strip_slash(mympd_state->playlist_directory);
    }
    else {
        set_invalid_field(error, path, key);
        return false;
    }

    return mympd_api_settings_statefile_write(mympd_state->config->workdir, DIR_WORK_STATE,
        state_filename, value, MPD_PARTITION_ALL);
}

/**
 * Checks whether a setting changes a runtime MPD option without persisting it.
 * @param key setting key
 * @return true for runtime-only options, else false
 */
static bool is_mpd_runtime_option(const char *key) {
    return strcmp(key, "random") == 0 ||
        strcmp(key, "repeat") == 0 ||
        strcmp(key, "consume") == 0 ||
        strcmp(key, "single") == 0 ||
        strcmp(key, "crossfade") == 0 ||
        strcmp(key, "replaygain") == 0 ||
        strcmp(key, "mixrampDb") == 0 ||
        strcmp(key, "mixrampDelay") == 0;
}

/**
 * Sets MPD options and jukebox settings.
 * @param path jsonrpc path
 * @param key setting key
 * @param value setting value
 * @param vtype value type
 * @param vcb validation callback (unused)
 * @param userdata pointer to the t_partition_state struct
 * @param error pointer to t_json_parse_error
 * @return true on success, else false
 */
bool mympd_api_settings_mpd_options_set(const char *path, sds key, sds value, enum json_vtype vtype, validate_callback vcb, void *userdata, struct t_json_parse_error *error) {
    (void) vcb;
    struct t_partition_state *partition_state = (struct t_partition_state *)userdata;
    const char *state_filename = mympd_api_statefile_name(key);
    if (state_filename == NULL && is_mpd_runtime_option(key) == false) {
        set_invalid_field(error, path, key);
        return false;
    }

    bool rc = false;
    bool write_state_file = true;
    bool jukebox_changed = false;

    MYMPD_LOG_DEBUG(partition_state->name, "Parse setting \"%s\": \"%s\" (%s)", key, value, get_mjson_toktype_name(vtype));
    if (strcmp(key, "autoPlay") == 0) {
        if (vtype == JSON_TOK_TRUE) {
            partition_state->auto_play = true;
        }
        else if (vtype == JSON_TOK_FALSE) {
            partition_state->auto_play = false;
        }
        else {
            set_invalid_value(error, path, key, value, "Must be a boolean value");
            return false;
        }
    }
    else if (strcmp(key, "jukeboxMode") == 0 && vtype == JSON_TOK_STRING) {
        enum jukebox_modes jukebox_mode = jukebox_mode_parse(value);

        if (jukebox_mode == JUKEBOX_UNKNOWN) {
            set_invalid_value(error, path, key, value, "Invalid jukebox mode");
            return false;
        }
        if (partition_state->jukebox.mode != jukebox_mode) {
            partition_state->jukebox.mode = jukebox_mode;
            jukebox_changed = true;
        }
        sdsclear(value);
        value = sdscatfmt(value, "%i", jukebox_mode);
    }
    else if (strcmp(key, "jukeboxPlaylist") == 0 && vtype == JSON_TOK_STRING) {
        if (vcb_isfilename(value) == false) {
            set_invalid_value(error, path, key, value, "Must be valid MPD playlist");
            return false;
        }
        if (strcmp(partition_state->jukebox.playlist, value) != 0) {
            partition_state->jukebox.playlist = sds_replace(partition_state->jukebox.playlist, value);
            jukebox_changed = true;
        }
    }
    else if (strcmp(key, "jukeboxQueueLength") == 0 && vtype == JSON_TOK_NUMBER) {
        unsigned jukebox_queue_length;
        enum str2int_errno crc = str2uint(&jukebox_queue_length, value);
        if (crc != STR2INT_SUCCESS || jukebox_queue_length <= JUKEBOX_QUEUE_MIN || jukebox_queue_length > JUKEBOX_QUEUE_MAX) {
            set_invalid_value(error, path, key, value, "Must be a number between 1 and 999");
            return false;
        }
        partition_state->jukebox.queue_length = jukebox_queue_length;
    }
    else if (strcmp(key, "jukeboxUniqTag") == 0 && vtype == JSON_TOK_STRING) {
        enum mpd_tag_type uniq_tag = mpd_tag_name_parse(value);
        if (uniq_tag == MPD_TAG_UNKNOWN) {
            set_invalid_value(error, path, key, value, "Must be a valid tag name");
            return false;
        }
        if (partition_state->jukebox.uniq_tag.tags[0] != uniq_tag) {
            partition_state->jukebox.uniq_tag.tags[0] = uniq_tag;
            jukebox_changed = true;
        }
    }
    else if (strcmp(key, "jukeboxLastPlayed") == 0 && vtype == JSON_TOK_NUMBER) {
        unsigned jukebox_last_played;
        enum str2int_errno crc = str2uint(&jukebox_last_played, value);
        if (crc != STR2INT_SUCCESS || jukebox_last_played > JUKEBOX_LAST_PLAYED_MAX) {
            set_invalid_value(error, path, key, value, "Must be a number between 0 and 5000");
            return false;
        }
        if (jukebox_last_played != partition_state->jukebox.last_played) {
            partition_state->jukebox.last_played = jukebox_last_played;
            jukebox_changed = true;
        }
    }
    else if (strcmp(key, "jukeboxAutostart") == 0) {
        if (vtype != JSON_TOK_TRUE && vtype != JSON_TOK_FALSE) {
            set_invalid_value(error, path, key, value, "Must be a boolean value");
            return false;
        }
        bool bool_buf = vtype == JSON_TOK_TRUE ? true : false;
        if (bool_buf != partition_state->jukebox.autostart) {
            partition_state->jukebox.autostart = bool_buf;
        }
    }
    else if (strcmp(key, "jukeboxIgnoreHated") == 0) {
        if (vtype != JSON_TOK_TRUE && vtype != JSON_TOK_FALSE) {
            set_invalid_value(error, path, key, value, "Must be a boolean value");
            return false;
        }
        bool bool_buf = vtype == JSON_TOK_TRUE ? true : false;
        if (bool_buf != partition_state->jukebox.ignore_hated) {
            partition_state->jukebox.ignore_hated = bool_buf;
            jukebox_changed = true;
        }
    }
    else if (strcmp(key, "jukeboxFilterInclude") == 0 && vtype == JSON_TOK_STRING) {
        if (vcb_issearchexpression_song_mympd(value) == false) {
            set_invalid_value(error, path, key, value, "Invalid MPD search expression");
            return false;
        }
        if (strcmp(partition_state->jukebox.filter_include, value) != 0) {
            partition_state->jukebox.filter_include = sds_replace(partition_state->jukebox.filter_include, value);
            jukebox_changed = true;
        }
    }
    else if (strcmp(key, "jukeboxFilterExclude") == 0 && vtype == JSON_TOK_STRING) {
        if (vcb_issearchexpression_song_mympd(value) == false) {
            set_invalid_value(error, path, key, value, "Invalid MPD search expression");
            return false;
        }
        if (strcmp(partition_state->jukebox.filter_exclude, value) != 0) {
            partition_state->jukebox.filter_exclude = sds_replace(partition_state->jukebox.filter_exclude, value);
            jukebox_changed = true;
        }
    }
    else if (strcmp(key, "jukeboxMinSongDuration") == 0 && vtype == JSON_TOK_NUMBER) {
        unsigned min_song_duration;
        enum str2int_errno crc = str2uint(&min_song_duration, value);
        if (crc != STR2INT_SUCCESS || min_song_duration > JUKEBOX_MIN_SONG_DURATION_MAX) {
            set_invalid_value(error, path, key, value, "Invalid value");
            return false;
        }
        if (min_song_duration != partition_state->jukebox.min_song_duration) {
            partition_state->jukebox.min_song_duration = min_song_duration;
            jukebox_changed = true;
        }
    }
    else if (strcmp(key, "jukeboxMaxSongDuration") == 0 && vtype == JSON_TOK_NUMBER) {
        unsigned max_song_duration;
        enum str2int_errno crc = str2uint(&max_song_duration, value);
        if (crc != STR2INT_SUCCESS || max_song_duration > JUKEBOX_MAX_SONG_DURATION_MAX) {
            set_invalid_value(error, path, key, value, "Invalid value");
            return false;
        }
        if (max_song_duration != partition_state->jukebox.max_song_duration) {
            partition_state->jukebox.max_song_duration = max_song_duration;
            jukebox_changed = true;
        }
    }
    else if (strcmp(key, "name") == 0) {
        //ignore
        rc = true;
    }
    else if (partition_state->conn_state == MPD_CONNECTED) {
        if (strcmp(key, "random") == 0) {
            if (vtype != JSON_TOK_TRUE && vtype != JSON_TOK_FALSE) {
                set_invalid_value(error, path, key, value, "Must be a boolean value");
                return false;
            }
            bool bool_buf = vtype == JSON_TOK_TRUE ? true : false;
            mpd_run_random(partition_state->conn, bool_buf);
        }
        else if (strcmp(key, "repeat") == 0) {
            if (vtype != JSON_TOK_TRUE && vtype != JSON_TOK_FALSE) {
                set_invalid_value(error, path, key, value, "Must be a boolean value");
                return false;
            }
            bool bool_buf = vtype == JSON_TOK_TRUE ? true : false;
             mpd_run_repeat(partition_state->conn, bool_buf);
        }
        else if (strcmp(key, "consume") == 0) {
            enum mpd_consume_state state = mpd_parse_consume_state(value);
            if (state == MPD_CONSUME_UNKNOWN) {
                set_invalid_value(error, path, key, value, "Must be on, off or oneshot");
                return false;
            }
            mpd_run_consume_state(partition_state->conn, state);
        }
        else if (strcmp(key, "single") == 0) {
            enum mpd_single_state state = mpd_parse_single_state(value);
            if (state == MPD_SINGLE_UNKNOWN) {
                set_invalid_value(error, path, key, value, "Must be on, off or oneshot");
                return false;
            }
            mpd_run_single_state(partition_state->conn, state);
        }
        else if (strcmp(key, "crossfade") == 0 && vtype == JSON_TOK_NUMBER) {
            unsigned uint_buf;
            enum str2int_errno crc = str2uint(&uint_buf, value);
            if (crc != STR2INT_SUCCESS || uint_buf > MPD_CROSSFADE_MAX) {
                set_invalid_value(error, path, key, value, "Must be a number between 0 and 100");
                return false;
            }
            mpd_run_crossfade(partition_state->conn, uint_buf);
        }
        else if (strcmp(key, "replaygain") == 0 && vtype == JSON_TOK_STRING) {
            enum mpd_replay_gain_mode mode = mpd_parse_replay_gain_name(value);
            if (mode == MPD_REPLAY_UNKNOWN) {
                set_invalid_value(error, path, key, value, "Must be off, auto, track or album");
                return false;
            }
            mpd_run_replay_gain_mode(partition_state->conn, mode);
        }
        else if (strcmp(key, "mixrampDb") == 0 && vtype == JSON_TOK_NUMBER) {
            float db;
            enum str2int_errno crc = str2float(&db, value);
            if (crc != STR2INT_SUCCESS || db < -100 || db > 0) {
                // mixramp db should be a negative value
                // 0 means mixrampdb is disabled.
                set_invalid_value(error, path, key, value, "Must be a number between -100 and 0");
                return false;
            }
            mpd_run_mixrampdb(partition_state->conn, db);
        }
        else if (strcmp(key, "mixrampDelay") == 0 && vtype == JSON_TOK_NUMBER) {
            float delay;
            enum str2int_errno crc = str2float(&delay, value);
            if (crc != STR2INT_SUCCESS || delay < -1.0 || delay > 100) {
                // mixramp delay should be a positive value
                // 0 disables mixramp
                // Negative means mixrampdelay is disabled
                set_invalid_value(error, path, key, value, "Must be a number between -1 and 100");
                return false;
            }
            mpd_run_mixrampdelay(partition_state->conn, delay);
        }
        sds message = sdsempty();
        sds mpd_error = sdsnew(mpd_connection_get_error_message(partition_state->conn));
        rc = mympd_check_error_and_recover_notify(partition_state, &message, key);
        if (rc == false) {
            ws_notify(message, partition_state->name);
            error->message = mpd_error;
            error->path = sdscatfmt(sdsempty(), "%s.%S", path, key);
        }
        else {
            FREE_SDS(mpd_error);
        }
        FREE_SDS(message);
        write_state_file = false;
    }
    else {
        MYMPD_LOG_WARN(partition_state->name, "Unknown setting \"%s\": \"%s\"", key, value);
        return false;
    }
    if (jukebox_changed == true && partition_state->jukebox.queue->length > 0) {
        MYMPD_LOG_INFO(partition_state->name, "Jukebox options changed, clearing jukebox queue");
        mympd_api_jukebox_clear(partition_state->jukebox.queue, partition_state->name);
    }
    if (write_state_file == true) {
        rc = mympd_api_settings_statefile_write(partition_state->config->workdir,
            partition_state->state_dir, state_filename, value, partition_state->name);
    }
    return rc;
}
