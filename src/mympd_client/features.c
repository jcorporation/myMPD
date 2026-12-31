/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD feature detection
 */

#include "src/mympd_client/features.h"

#include "src/lib/api/notify.h"
#include "src/lib/filehandler.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/lib/utility.h"
#include "src/mympd_api/settings/webserver.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/tags.h"

#include <assert.h>
#include <stdbool.h>
#include <string.h>

/**
 * Private definitions
 */

static bool features_commands(struct t_partition_state *partition_state);
static bool features_mpd_tags(struct t_partition_state *partition_state);
static bool features_tags(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state);
static void set_simple_album_tags(struct t_partition_state *partition_state);
static void set_album_tags(struct t_partition_state *partition_state);
static bool features_config(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state);
static sds set_directory(const char *partition_name, const char *desc, sds directory, sds value);

/**
 * Public functions
 */

/**
 * Detects MPD features and disables/enables myMPD features accordingly
 * @param mympd_state pointer to mympd state
 * @param partition_state pointer to partition state
 * @return true if all feature-detection commands succeeded, else false
 */
bool mympd_client_mpd_features(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state) {
    partition_state->mpd_state->protocol = mpd_connection_get_server_version(partition_state->conn);
    MYMPD_LOG_NOTICE(partition_state->name, "MPD protocol version: %u.%u.%u",
        partition_state->mpd_state->protocol[0],
        partition_state->mpd_state->protocol[1],
        partition_state->mpd_state->protocol[2]
    );

    // first disable all features
    mympd_mpd_state_features_default(&partition_state->mpd_state->feat);

    // copy sticker feature flags from stickerdb connection
    assert(mympd_state->stickerdb);
    partition_state->mpd_state->feat.stickers = mympd_state->stickerdb->mpd_state->feat.stickers;
    partition_state->mpd_state->feat.advsticker = mympd_state->stickerdb->mpd_state->feat.advsticker;

    // Set features by MPD protocol version
    if (mpd_connection_cmp_server_version(partition_state->conn, 0, 25, 0) >= 0 ) {
        partition_state->mpd_state->feat.mpd_0_25_0 = true;
    }
    if (mpd_connection_cmp_server_version(partition_state->conn, 0, 24, 0) >= 0 ) {
        partition_state->mpd_state->feat.mpd_0_24_0 = true;
        partition_state->mpd_state->feat.advqueue = true;
        MYMPD_LOG_INFO(partition_state->name, "Enabling advanced queue feature");
        partition_state->mpd_state->feat.consume_oneshot = true;
        MYMPD_LOG_INFO(partition_state->name, "Enabling consume oneshot feature");
        partition_state->mpd_state->feat.playlist_dir_auto = true;
        MYMPD_LOG_INFO(partition_state->name, "Enabling playlist directory autoconfiguration feature");
        partition_state->mpd_state->feat.starts_with = true;
        MYMPD_LOG_INFO(partition_state->name, "Enabling starts_with filter expression feature");
        partition_state->mpd_state->feat.db_added = true;
        MYMPD_LOG_INFO(partition_state->name, "Enabling db added feature");
        partition_state->mpd_state->feat.listplaylist_range = true;
        MYMPD_LOG_INFO(partition_state->name, "Enabling listplaylist range feature");
    }
    else {
        MYMPD_LOG_WARN(partition_state->name, "Disabling advanced queue feature, depends on mpd >= 0.24.0");
        MYMPD_LOG_WARN(partition_state->name, "Disabling consume oneshot feature, depends on mpd >= 0.24.0");
        MYMPD_LOG_WARN(partition_state->name, "Disabling playlist directory autoconfiguration feature, depends on mpd >= 0.24.0");
        MYMPD_LOG_WARN(partition_state->name, "Disabling starts_with filter expression feature, depends on mpd >= 0.24.0");
        MYMPD_LOG_WARN(partition_state->name, "Disabling db added feature, depends on mpd >= 0.24.0");
    }

    // A failed command can be recoverable, so keep checking other features while connected.
    bool rc = features_commands(partition_state);
    if (partition_state->conn_state == MPD_CONNECTED &&
        features_config(mympd_state, partition_state) == false)
    {
        rc = false;
    }
    if (partition_state->conn_state == MPD_CONNECTED &&
        features_tags(mympd_state, partition_state) == false)
    {
        rc = false;
    }

    settings_to_webserver(mympd_state);
    if (rc == false && partition_state->conn_state == MPD_CONNECTED) {
        sds notification = jsonrpc_notify_phrase(sdsempty(), JSONRPC_FACILITY_MPD, JSONRPC_SEVERITY_WARN,
            "MPD feature detection failed; some features may be unavailable.", 0);
        ws_notify(notification, partition_state->name);
        FREE_SDS(notification);
    }
    return rc;
}

/**
 * Private functions
 */

/**
 * Looks for allowed MPD command
 * @param partition_state pointer to partition state
 * @return true if the MPD command succeeded, else false
 */
static bool features_commands(struct t_partition_state *partition_state) {
    bool command_sent = mpd_send_allowed_commands(partition_state->conn);
    if (command_sent == true) {
        struct mpd_pair *pair;
        while ((pair = mpd_recv_command_pair(partition_state->conn)) != NULL) {
            if (strcmp(pair->value, "listplaylists") == 0) {
                MYMPD_LOG_INFO(partition_state->name, "MPD supports playlists");
                partition_state->mpd_state->feat.playlists = true;
            }
            else if (strcmp(pair->value, "getfingerprint") == 0) {
                MYMPD_LOG_INFO(partition_state->name, "MPD supports fingerprint");
                partition_state->mpd_state->feat.fingerprint = true;
            }
            else if (strcmp(pair->value, "mount") == 0) {
                MYMPD_LOG_INFO(partition_state->name, "MPD supports mounts");
                partition_state->mpd_state->feat.mount = true;
            }
            else if (strcmp(pair->value, "listneighbors") == 0) {
                MYMPD_LOG_INFO(partition_state->name, "MPD supports neighbors");
                partition_state->mpd_state->feat.neighbor = true;
            }
            mpd_return_pair(partition_state->conn, pair);
        }
    }
    bool response_ok = mympd_check_error_and_recover(partition_state, NULL, "mpd_send_allowed_commands");
    return command_sent && response_ok;
}

/**
 * Sets enabled tags for myMPD
 * @param mympd_state pointer to mympd state
 * @param partition_state pointer to partition state
 * @return true if the MPD tag commands succeeded, else false
 */
static bool features_tags(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state) {
    //reset all tags
    mympd_mpd_tags_reset(&partition_state->mpd_state->tags_mpd);
    mympd_mpd_tags_reset(&partition_state->mpd_state->tags_mympd);
    mympd_mpd_tags_reset(&partition_state->mpd_state->tags_search);
    mympd_mpd_tags_reset(&partition_state->mpd_state->tags_browse);
    mympd_mpd_tags_reset(&partition_state->mpd_state->tags_album);
    mympd_mpd_tags_reset(&mympd_state->smartpls_generate_tag_types);
    //check for all mpd tags
    bool tags_ok = features_mpd_tags(partition_state);
    if (partition_state->conn_state != MPD_CONNECTED) {
        return false;
    }
    //parse the webui taglists and set the tag structs
    if (partition_state->mpd_state->feat.tags == true) {
        if (partition_state->config->albums.mode == ALBUM_MODE_ADV) {
            set_album_tags(partition_state);
        }
        else {
            set_simple_album_tags(partition_state);
        }
        check_tags(mympd_state->tag_list_search, "tag_list_search",
            &partition_state->mpd_state->tags_search, &partition_state->mpd_state->tags_mympd);
        check_tags(mympd_state->tag_list_browse, "tag_list_browse",
            &partition_state->mpd_state->tags_browse, &partition_state->mpd_state->tags_mympd);
        check_tags(mympd_state->smartpls_generate_tag_list, "smartpls_generate_tag_list",
            &mympd_state->smartpls_generate_tag_types, &partition_state->mpd_state->tags_mympd);
    }
    //enable only configures tags
    bool enable_ok = enable_mpd_tags(partition_state, &partition_state->mpd_state->tags_mympd);
    return tags_ok && enable_ok;
}

/**
 * Sets the tags for albums
 * @param partition_state pointer to partition state
 */
static void set_album_tags(struct t_partition_state *partition_state) {
    sds logline = sdscatfmt(sdsempty(), "Enabled tag_list_album: ");
    for (size_t i = 0; i < partition_state->mpd_state->tags_mympd.len; i++) {
        switch(partition_state->mpd_state->tags_mympd.tags[i]) {
            case MPD_TAG_MUSICBRAINZ_RELEASETRACKID:
            case MPD_TAG_MUSICBRAINZ_TRACKID:
            case MPD_TAG_NAME:
            case MPD_TAG_TITLE:
            case MPD_TAG_DISC:
            case MPD_TAG_TRACK:
            case MPD_TAG_DISCSUBTITLE:
                //ignore this tags for albums
                break;
            default:
                partition_state->mpd_state->tags_album.tags[partition_state->mpd_state->tags_album.len++] = partition_state->mpd_state->tags_mympd.tags[i];
                logline = sdscatfmt(logline, "%s ", mpd_tag_name(partition_state->mpd_state->tags_mympd.tags[i]));
        }
    }
    MYMPD_LOG_INFO(partition_state->name, "%s", logline);
    FREE_SDS(logline);
}

/**
 * Sets the tags for simple albums
 * @param partition_state pointer to partition state
 */
static void set_simple_album_tags(struct t_partition_state *partition_state) {
    sds logline = sdscatfmt(sdsempty(), "Enabled tag_list_album: ");
    for (size_t i = 0; i < partition_state->mpd_state->tags_mympd.len; i++) {
        switch(partition_state->mpd_state->tags_mympd.tags[i]) {
            case MPD_TAG_ALBUM:
            case MPD_TAG_ALBUM_ARTIST:
                partition_state->mpd_state->tags_album.tags[partition_state->mpd_state->tags_album.len++] = partition_state->mpd_state->tags_mympd.tags[i];
                logline = sdscatfmt(logline, "%s ", mpd_tag_name(partition_state->mpd_state->tags_mympd.tags[i]));
                break;
            default:
                if (partition_state->mpd_state->tags_mympd.tags[i] == partition_state->config->albums.group_tag) {
                    // add album group tag
                    partition_state->mpd_state->tags_album.tags[partition_state->mpd_state->tags_album.len++] = partition_state->mpd_state->tags_mympd.tags[i];
                    logline = sdscatfmt(logline, "%s ", mpd_tag_name(partition_state->mpd_state->tags_mympd.tags[i]));
                }
                // ignore all other tags
        }
    }
    MYMPD_LOG_INFO(partition_state->name, "%s", logline);
    FREE_SDS(logline);
}

/**
 * Checks enabled tags from MPD and
 * populates tags_mpd and tags_mympd
 * @param partition_state pointer to partition state
 * @return true if the MPD tag commands succeeded, else false
 */
static bool features_mpd_tags(struct t_partition_state *partition_state) {
    assert(partition_state->mpd_state->tags_mpd.len == 0);

    bool command_sent;
    if (partition_state->mpd_state->feat.mpd_0_24_0 == true) {
        command_sent = mpd_send_list_tag_types_available(partition_state->conn);
    }
    else if (enable_all_mpd_tags(partition_state) == true) {
        command_sent = mpd_send_list_tag_types(partition_state->conn);
    }
    else {
        return false;
    }
    sds logline = sdsnew("MPD supported tags: ");
    if (command_sent == true) {
        struct mpd_pair *pair;
        while ((pair = mpd_recv_tag_type_pair(partition_state->conn)) != NULL) {
            enum mpd_tag_type tag = mpd_tag_name_parse(pair->value);
            if (tag != MPD_TAG_UNKNOWN) {
                logline = sdscatfmt(logline, "%s ", pair->value);
                partition_state->mpd_state->tags_mpd.tags[partition_state->mpd_state->tags_mpd.len++] = tag;
            }
            else {
                MYMPD_LOG_WARN(partition_state->name, "Unknown tag %s (libmpdclient too old)", pair->value);
            }
            mpd_return_pair(partition_state->conn, pair);
            if (partition_state->mpd_state->tags_mpd.len == MPD_TAG_COUNT) {
                MYMPD_LOG_WARN(partition_state->name, "Reached max number of tags (%lu)", (unsigned long)partition_state->mpd_state->tags_mpd.len);
                break;
            }
        }
    }
    bool response_ok = mympd_check_error_and_recover(partition_state, NULL, "mpd_send_list_tag_types");
    if (command_sent == false || response_ok == false) {
        FREE_SDS(logline);
        return false;
    }

    if (partition_state->mpd_state->tags_mpd.len == 0) {
        logline = sdscatlen(logline, "none", 4);
        MYMPD_LOG_INFO(partition_state->name, "%s", logline);
        MYMPD_LOG_INFO(partition_state->name, "Tags are disabled");
        partition_state->mpd_state->feat.tags = false;
    }
    else {
        partition_state->mpd_state->feat.tags = true;
        MYMPD_LOG_INFO(partition_state->name, "%s", logline);
        //populate tags_mympd tags struct
        check_tags(partition_state->mpd_state->tag_list, "tag_list",
            &partition_state->mpd_state->tags_mympd, &partition_state->mpd_state->tags_mpd);
    }

    bool has_albumartist = mympd_client_tag_exists(&partition_state->mpd_state->tags_mympd, MPD_TAG_ALBUM_ARTIST);
    if (has_albumartist == true) {
        partition_state->mpd_state->tag_albumartist = MPD_TAG_ALBUM_ARTIST;
    }
    else {
        MYMPD_LOG_WARN(partition_state->name, "AlbumArtist tag not enabled");
        partition_state->mpd_state->tag_albumartist = MPD_TAG_ARTIST;
    }
    FREE_SDS(logline);
    return command_sent && response_ok;
}

/**
 * Uses the config command to check for MPD features
 * @param mympd_state pointer to mympd state
 * @param partition_state pointer to partition state
 * @return true if the MPD config command succeeded, else false
 */
static bool features_config(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state) {
    partition_state->mpd_state->feat.library = false;
    sdsclear(partition_state->mpd_state->music_directory_value);
    sdsclear(partition_state->mpd_state->playlist_directory_value);

    bool command_ok = true;
    //config command is only supported for socket connections
    if (partition_state->mpd_state->mpd_host[0] == '/') {
        command_ok = mpd_send_command(partition_state->conn, "config", NULL);
        if (command_ok == true) {
            struct mpd_pair *pair;
            while ((pair = mpd_recv_pair(partition_state->conn)) != NULL) {
                if (strcmp(pair->name, "music_directory") == 0 &&
                    is_streamuri(pair->value) == false &&
                    strcmp(mympd_state->music_directory, "auto") == 0)
                {
                    partition_state->mpd_state->music_directory_value = sds_replace(partition_state->mpd_state->music_directory_value, pair->value);
                }
                else if (strcmp(pair->name, "playlist_directory") == 0 &&
                    strcmp(mympd_state->playlist_directory, "auto") == 0)
                {
                    //supported since MPD 0.24
                    partition_state->mpd_state->playlist_directory_value = sds_replace(partition_state->mpd_state->playlist_directory_value, pair->value);
                }
                else if (strcmp(pair->name, "pcre") == 0) {
                    // Detection of pcre suported is available since MPD 0.24
                    if (pair->value[0] == '1') {
                        partition_state->mpd_state->feat.pcre = true;
                        MYMPD_LOG_INFO(partition_state->name, "Enabling pcre feature");
                    }
                    else {
                        partition_state->mpd_state->feat.pcre = false;
                        MYMPD_LOG_WARN(partition_state->name, "Disabling pcre feature");
                    }
                }
                mpd_return_pair(partition_state->conn, pair);
            }
        }
        bool response_ok = mympd_check_error_and_recover(partition_state, NULL, "config");
        command_ok = command_ok && response_ok;
    }

    partition_state->mpd_state->music_directory_value = set_directory(partition_state->name, "music", mympd_state->music_directory,
        partition_state->mpd_state->music_directory_value);
    partition_state->mpd_state->playlist_directory_value = set_directory(partition_state->name, "playlist", mympd_state->playlist_directory,
        partition_state->mpd_state->playlist_directory_value);

    //set feat_library
    if (sdslen(partition_state->mpd_state->music_directory_value) == 0) {
        MYMPD_LOG_WARN(partition_state->name, "Disabling library feature, music directory not defined");
        partition_state->mpd_state->feat.library = false;
    }
    else {
        partition_state->mpd_state->feat.library = true;
    }
    return command_ok;
}

/**
 * Checks and sets a mpd directory
 * @param partition_name name of the partition
 * @param desc descriptive name
 * @param directory directory setting (auto, none or a directory)
 * @param value already allocated sds string to set
 * @return pointer to value
 */
static sds set_directory(const char *partition_name, const char *desc, sds directory, sds value) {
    if (strcmp(directory, "auto") == 0) {
        //valid
    }
    else if (directory[0] == '/') {
        value = sds_replace(value, directory);
    }
    else if (strcmp(directory, "none") == 0) {
        //empty playlist_directory
        return value;
    }
    else {
        MYMPD_LOG_ERROR(partition_name, "Invalid %s directory value: \"%s\"", desc, directory);
        return value;
    }
    sds_strip_slash(value);
    if (sdslen(value) > 0 &&
        testdir(desc, value, false, true) != DIR_EXISTS)
    {
        MYMPD_LOG_WARN(partition_name, "MPD %s directory \"%s\" not accessible", desc, value);
        sdsclear(value);
    }
    if (sdslen(value) == 0) {
        MYMPD_LOG_WARN(partition_name, "MPD %s directory is not set", desc);
    }
    else {
        MYMPD_LOG_NOTICE(partition_name, "MPD %s directory is \"%s\"", desc, value);
    }
    return value;
}
