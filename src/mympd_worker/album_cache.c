/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Album cache creation
 */

#include "compile_time.h"
#include "src/mympd_worker/album_cache.h"

#include "src/lib/album.h"
#include "src/lib/api/request.h"
#include "src/lib/cache/cache_rax_album.h"
#include "src/lib/datetime.h"
#include "src/lib/filehandler.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/msg_queue.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/utility.h"
#include "src/mympd_client/database.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/search.h"
#include "src/mympd_client/tags.h"

#include <inttypes.h>
#include <stdbool.h>
#include <string.h>

/**
 * Private definitions
 */
static bool album_cache_create(struct t_mympd_worker_state *mympd_worker_state, rax *album_cache);
static bool album_cache_create_simple(struct t_mympd_worker_state *mympd_worker_state, rax *album_cache);

/**
 * Public functions
 */

/**
 * Creates the album cache and returns it to the mympd_api thread
 * @param mympd_worker_state pointer to mympd_worker_state struct
 * @param force true=force update, false=update only if mpd database is newer then the cache
 * @return true on success else false
 */
bool mympd_worker_album_cache_create(struct t_mympd_worker_state *mympd_worker_state, bool force) {
    if (force == false) {
        // Update cache only if database mtime is newer then album cache mtime
        time_t db_mtime = mympd_client_get_db_mtime(mympd_worker_state->partition_state);
        sds filepath = sdscatfmt(sdsempty(), "%S/%s/%s", mympd_worker_state->config->workdir, DIR_WORK_TAGS, FILENAME_ALBUMCACHE);
        time_t album_cache_mtime = get_mtime(filepath);
        FREE_SDS(filepath);
        if (loglevel == LOG_DEBUG) {
            char fmt_time_db[32];
            readable_time(fmt_time_db, db_mtime);
            char fmt_time_album_cache[32];
            readable_time(fmt_time_album_cache, album_cache_mtime);
            MYMPD_LOG_DEBUG("default", "Database mtime: %s", fmt_time_db);
            MYMPD_LOG_DEBUG("default", "Album cache mtime: %s", fmt_time_album_cache);
        }

        if (db_mtime < album_cache_mtime) {
            MYMPD_LOG_INFO("default", "Caches are up-to-date");
            send_jsonrpc_notify(JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_INFO, MPD_PARTITION_ALL, "Caches are up-to-date");
            if (mympd_worker_state->partition_state->mpd_state->feat.tags == true) {
                struct t_work_request *request = create_request(REQUEST_TYPE_DISCARD, 0, 0, INTERNAL_API_ALBUMCACHE_SKIPPED, "", mympd_worker_state->partition_state->name);
                if (mympd_queue_push(mympd_api_queue, request, 0) == false) {
                    MYMPD_LOG_ERROR(NULL, "Failed to push request to mympd_api_queue");
                    free_request(request);
                }
            }
            return true;
        }
    }
    send_jsonrpc_event(JSONRPC_EVENT_UPDATE_CACHE_STARTED, MPD_PARTITION_ALL);

    bool rc = true;
    if (mympd_worker_state->partition_state->mpd_state->feat.tags == true) {
        struct t_cache album_cache;
        album_cache.cache = raxNew();
        rc = mympd_worker_state->config->albums.mode == ALBUM_MODE_ADV
            ? album_cache_create(mympd_worker_state, album_cache.cache)
            : album_cache_create_simple(mympd_worker_state, album_cache.cache);
        if (rc == true) {
            // Persist each rebuilt cache once before transferring ownership to the API thread.
            bool persisted = album_cache_write(&album_cache, mympd_worker_state->config->workdir,
                    &mympd_worker_state->mpd_state->tags_album, &mympd_worker_state->config->albums);
            if (persisted == false) {
                MYMPD_LOG_ERROR("default", "Failed to persist rebuilt album cache");
                rc = false;
            }
            struct t_work_request *request = create_request(REQUEST_TYPE_DISCARD, 0, 0, INTERNAL_API_ALBUMCACHE_CREATED, "", mympd_worker_state->partition_state->name);
            request->extra = (void *) album_cache.cache;
            request->extra_free = album_cache_free_rt_void;
            if (mympd_queue_push(mympd_api_queue, request, 0) == false) {
                MYMPD_LOG_ERROR(NULL, "Failed to push created album cache to mympd_api_queue");
                free_request(request);
                rc = false;
                send_jsonrpc_notify(JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, MPD_PARTITION_ALL, "Update of album cache failed");
                struct t_work_request *error_request = create_request(REQUEST_TYPE_DISCARD, 0, 0,
                    INTERNAL_API_ALBUMCACHE_ERROR, "", mympd_worker_state->partition_state->name);
                if (mympd_queue_push(mympd_api_queue, error_request, 0) == false) {
                    MYMPD_LOG_ERROR(NULL, "Failed to push album cache error request to mympd_api_queue");
                    free_request(error_request);
                }
            }
            else if (persisted == true) {
                send_jsonrpc_notify(JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_INFO, MPD_PARTITION_ALL, "Updated album cache");
            }
            else {
                send_jsonrpc_notify(JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_WARN, MPD_PARTITION_ALL, "Album cache updated in memory, but could not be persisted");
            }
        }
        else {
            album_cache_free(&album_cache);
            send_jsonrpc_notify(JSONRPC_FACILITY_DATABASE, JSONRPC_SEVERITY_ERROR, MPD_PARTITION_ALL, "Update of album cache failed");
            struct t_work_request *request = create_request(REQUEST_TYPE_DISCARD, 0, 0, INTERNAL_API_ALBUMCACHE_ERROR, "", mympd_worker_state->partition_state->name);
            if (mympd_queue_push(mympd_api_queue, request, 0) == false) {
                MYMPD_LOG_ERROR(NULL, "Failed to push request to mympd_api_queue");
                free_request(request);
            }
        }
    }
    else {
        MYMPD_LOG_INFO("default", "Skipped album cache creation, tags are disabled");
        struct t_work_request *request = create_request(REQUEST_TYPE_DISCARD, 0, 0, INTERNAL_API_ALBUMCACHE_SKIPPED, "", mympd_worker_state->partition_state->name);
        if (mympd_queue_push(mympd_api_queue, request, 0) == false) {
            MYMPD_LOG_ERROR(NULL, "Failed to push request to mympd_api_queue");
            free_request(request);
        }
    }

    send_jsonrpc_event(JSONRPC_EVENT_UPDATE_CACHE_FINISHED, MPD_PARTITION_ALL);
    return rc;
}

/**
 * Private functions
 */

/**
 * Initializes the album cache
 * @param mympd_worker_state pointer to mympd_worker_state struct
 * @param album_cache pointer to empty album_cache
 * @return true on success, else false
 */
static bool album_cache_create(struct t_mympd_worker_state *mympd_worker_state, rax *album_cache) {
    MYMPD_LOG_INFO("default", "Creating album cache");
    if (mympd_worker_state->config->albums.group_tag != MPD_TAG_UNKNOWN) {
        MYMPD_LOG_DEBUG("default", "Additional group tag: %s", mpd_tag_name(mympd_worker_state->config->albums.group_tag));
    }
    else {
        MYMPD_LOG_DEBUG("default", "Additional group tag: None");
    }

    unsigned start = 0;
    unsigned received;
    int album_count = 0;
    int skip_count = 0;

    //set interesting tags
    if (mympd_client_tag_exists(&mympd_worker_state->mpd_state->tags_mympd, MPD_TAG_DISC) == true) {
        if (mympd_client_tag_exists(&mympd_worker_state->mpd_state->tags_album, MPD_TAG_DISC) == false) {
            mympd_worker_state->mpd_state->tags_album.tags[mympd_worker_state->mpd_state->tags_album.len++] = MPD_TAG_DISC;
        }
    }
    else {
        MYMPD_LOG_WARN("default", "Disc tag is not enabled");
    }
    if (mympd_worker_state->config->albums.group_tag != MPD_TAG_UNKNOWN) {
        if (mympd_client_tag_exists(&mympd_worker_state->mpd_state->tags_mympd, mympd_worker_state->config->albums.group_tag) == true) {
            if (mympd_client_tag_exists(&mympd_worker_state->mpd_state->tags_album, mympd_worker_state->config->albums.group_tag) == false) {
                mympd_worker_state->mpd_state->tags_album.tags[mympd_worker_state->mpd_state->tags_album.len++] = mympd_worker_state->config->albums.group_tag;
            }
        }
        else {
            MYMPD_LOG_WARN("default", "%s tag is not enabled", mpd_tag_name(mympd_worker_state->config->albums.group_tag));
        }
    }
    enable_mpd_tags(mympd_worker_state->partition_state, &mympd_worker_state->mpd_state->tags_album);

    //get all songs and set albums
    #ifdef MYMPD_DEBUG
        MEASURE_INIT
        MEASURE_START
    #endif
    sds key = sdsempty();
    const char *search_expression = mympd_worker_state->config->albums.unknown == true
        ? "((AlbumArtist != ''))"
        : "((Album != '') AND (AlbumArtist != ''))";
    do {
        unsigned end = start + MPD_RESULTS_MAX;
        received = 0;
        if (mpd_search_db_songs(mympd_worker_state->partition_state->conn, false) == false ||
            mpd_search_add_expression(mympd_worker_state->partition_state->conn, search_expression) == false ||
            mympd_client_add_search_window(mympd_worker_state->partition_state->conn, start, end) == false)
        {
            MYMPD_LOG_ERROR(mympd_worker_state->partition_state->name, "Album cache search setup failed: %s",
                mpd_connection_get_error_message(mympd_worker_state->partition_state->conn));
            mpd_search_cancel(mympd_worker_state->partition_state->conn);
            FREE_SDS(key);
            return false;
        }
        if (mpd_search_commit(mympd_worker_state->partition_state->conn)) {
            struct mpd_song *song;
            while ((song = mpd_recv_song(mympd_worker_state->partition_state->conn)) != NULL) {
                // construct the key
                key = album_cache_get_key_from_song(key, song, &mympd_worker_state->config->albums);
                if (sdslen(key) > 0) {
                    void *data;
                    if (raxFind(album_cache, (unsigned char *)key, sdslen(key), &data) == 1) {
                        // existing album: append song data
                        struct t_album *album = (struct t_album*) data;
                        // append tags
                        album_append_tags(album, song, &mympd_worker_state->mpd_state->tags_album);
                        // set album data
                        album_set_last_modified(album, mpd_song_get_last_modified(song));  // use latest last_modified
                        album_set_added(album, mpd_song_get_added(song));                  // use oldest added
                        album_inc_total_time(album, mpd_song_get_duration(song));          // sum duration
                        album_set_discs(album, mpd_song_get_tag(song, MPD_TAG_DISC, 0));   // use max disc value
                        album_inc_song_count(album);                                       // inc song count by one
                    }
                    else {
                        struct t_album *album = album_new_from_song(song, &mympd_worker_state->mpd_state->tags_album);
                        if (mympd_worker_state->config->albums.unknown == true &&
                            album_get_unknown(album) == true)
                        {
                            MYMPD_LOG_DEBUG(NULL, "Using \"%s\" for Album for uri \"%s\", tag Album is empty", UNKNOWN_ALBUM, mpd_song_get_uri(song));
                            album_append_tag(album, MPD_TAG_ALBUM, UNKNOWN_ALBUM);
                        }
                        if (mympd_worker_state->tag_disc_empty_is_first == true) {
                            // handle empty disc tag as disc one
                            album_set_disc_count(album, 1);
                        }
                        if (mympd_worker_state->partition_state->mpd_state->tag_albumartist == MPD_TAG_ALBUM_ARTIST &&
                            album_get_tag(album, MPD_TAG_ALBUM_ARTIST, 0) == NULL)
                        {
                            // Copy Artist tag to AlbumArtist tag
                            // for filters mpd falls back from AlbumArtist to Artist if AlbumArtist does not exist
                            album_copy_tags(album, MPD_TAG_ARTIST, MPD_TAG_ALBUM_ARTIST);
                        }
                        if (raxTryInsert(album_cache, (unsigned char *)key, sdslen(key), (void *)album, NULL) == 0) {
                            const char *album_artist = album_get_tag(album, MPD_TAG_ALBUM_ARTIST, 0);
                            const char *album_name = album_get_tag(album, MPD_TAG_ALBUM, 0);
                            MYMPD_LOG_ERROR(NULL, "Duplicate album id for AlbumArtist: \"%s\", Album: \"%s\"",
                                album_artist != NULL ? album_artist : "",
                                album_name != NULL ? album_name : "");
                            album_free(album);
                            skip_count++;
                        }
                        else {
                            album_count++;
                        }
                    }
                }
                else {
                    skip_count++;
                }
                mpd_song_free(song);
                received++;
            }
        }
        if (mympd_check_error_and_recover(mympd_worker_state->partition_state, NULL, "mpd_search_commit") == false) {
            MYMPD_LOG_ERROR("default", "Cache update failed");
            FREE_SDS(key);
            return false;
        }
        start = end;
    } while (received == MPD_RESULTS_MAX);
    FREE_SDS(key);
    #ifdef MYMPD_DEBUG
        MEASURE_END
        MEASURE_PRINT("default", "Populate album cache")
    #endif

    //finished - print statistics
    MYMPD_LOG_INFO("default", "Added %d albums to album cache", album_count);
    if (skip_count > 0) {
        MYMPD_LOG_WARN("default", "Skipped %d songs for album cache", skip_count);
    }
    MYMPD_LOG_INFO("default", "Cache updated successfully");
    return true;
}

/**
 * Initializes the simple album cache.
 * This is faster as the cache_init function, but does not fetch all the album details.
 * @param mympd_worker_state pointer to mympd_worker_state struct
 * @param album_cache pointer to empty album_cache
 * @return true on success, else false
 */
static bool album_cache_create_simple(struct t_mympd_worker_state *mympd_worker_state, rax *album_cache) {
    MYMPD_LOG_INFO("default", "Creating simple album cache");
    if (mympd_worker_state->config->albums.group_tag != MPD_TAG_UNKNOWN) {
        MYMPD_LOG_DEBUG("default", "Additional group tag: %s", mpd_tag_name(mympd_worker_state->config->albums.group_tag));
    }
    else {
        MYMPD_LOG_DEBUG("default", "Additional group tag: None");
    }
    unsigned start = 0;
    unsigned received_albums;
    int album_count = 0;
    int skip_count = 0;
    enum mpd_tag_type tag_albumartist = mympd_worker_state->partition_state->mpd_state->tag_albumartist;

    //check for required tags
    if (mympd_client_tag_exists(&mympd_worker_state->mpd_state->tags_mympd, MPD_TAG_ALBUM) == false ||
        mympd_client_tag_exists(&mympd_worker_state->mpd_state->tags_mympd, tag_albumartist) == false)
    {
        MYMPD_LOG_ERROR("default", "Required tags for album cache creation are not enabled: AlbumArtist, Album");
        return false;
    }
    if (mympd_worker_state->config->albums.group_tag != MPD_TAG_UNKNOWN) {
        if (mympd_client_tag_exists(&mympd_worker_state->mpd_state->tags_mympd, mympd_worker_state->config->albums.group_tag) == false) {
            MYMPD_LOG_ERROR("default", "Required tag for album cache creation is not enabled: %s", mpd_tag_name(mympd_worker_state->config->albums.group_tag));
            return false;
        }
    }

    //get all songs and set albums
    #ifdef MYMPD_DEBUG
        MEASURE_INIT
        MEASURE_START
    #endif
    sds key = sdsempty();
    sds album_name = sdsempty();
    sds artist = sdsempty();
    sds group_tag = sdsempty();

    const char *tag_name_album = mpd_tag_name(MPD_TAG_ALBUM);
    const char *tag_name_albumartist = mpd_tag_name(tag_albumartist);
    const char *tag_name_group = mpd_tag_name(mympd_worker_state->config->albums.group_tag);
    do {
        unsigned end = start + MPD_RESULTS_MAX;
        received_albums = 0;
        if (mpd_search_db_tags(mympd_worker_state->partition_state->conn, MPD_TAG_ALBUM) == false ||
            mpd_search_add_group_tag(mympd_worker_state->partition_state->conn, tag_albumartist) == false ||
            mympd_client_add_search_group_param(mympd_worker_state->partition_state->conn, mympd_worker_state->config->albums.group_tag) == false ||
            mympd_client_add_search_window_param_mpd_025(mympd_worker_state->partition_state, start, end) == false)
        {
            MYMPD_LOG_ERROR(mympd_worker_state->partition_state->name, "Album cache search setup failed: %s",
                mpd_connection_get_error_message(mympd_worker_state->partition_state->conn));
            mpd_search_cancel(mympd_worker_state->partition_state->conn);
            FREE_SDS(key);
            FREE_SDS(album_name);
            FREE_SDS(artist);
            FREE_SDS(group_tag);
            return false;
        }
        if (mpd_search_commit(mympd_worker_state->partition_state->conn)) {
            struct mpd_pair *pair;
            while ((pair = mpd_recv_pair(mympd_worker_state->partition_state->conn)) != NULL) {
                if (strcmp(pair->name, tag_name_album) == 0) {
                    received_albums++;
                    album_name = sds_replace(album_name, pair->value);
                    if (sdslen(album_name) > 0 &&
                        sdslen(artist) > 0)
                    {
                        // we do not fetch the uri for performance reasons.
                        // the real song uri will be set after first call of mympd_api_albumart_getcover_by_album_id.
                        struct t_album *album = album_new();
                        album_append_tag(album, MPD_TAG_ARTIST, artist);
                        album_append_tag(album, MPD_TAG_ALBUM_ARTIST, artist);
                        album_append_tag(album, MPD_TAG_ALBUM, album_name);
                        if (sdslen(group_tag) > 0) {
                            album_append_tag(album, mympd_worker_state->config->albums.group_tag, group_tag);
                        }
                        // insert album into cache
                        key = album_cache_get_key_from_album(key, album, &mympd_worker_state->config->albums);
                        if (raxTryInsert(album_cache, (unsigned char *)key, sdslen(key), (void *)album, NULL) == 0) {
                            MYMPD_LOG_ERROR(NULL, "Duplicate album id for AlbumArtist: \"%s\", Album: \"%s\"", artist, album_name);
                            album_free(album);
                            skip_count++;
                        }
                        else {
                            album_count++;
                        }
                        sdsclear(artist);
                        sdsclear(album_name);
                        sdsclear(group_tag);
                    }
                    else {
                        skip_count++;
                    }
                }
                else if (strcmp(pair->name, tag_name_albumartist) == 0) {
                    artist = sds_replace(artist, pair->value);
                }
                else if (strcmp(pair->name, tag_name_group) == 0) {
                    group_tag = sds_replace(group_tag, pair->value);
                }
                mpd_return_pair(mympd_worker_state->partition_state->conn, pair);
            }
        }
        if (mympd_check_error_and_recover(mympd_worker_state->partition_state, NULL, "mpd_search_db_tags") == false) {
            MYMPD_LOG_ERROR("default", "Cache update failed");
            FREE_SDS(key);
            FREE_SDS(album_name);
            FREE_SDS(artist);
            FREE_SDS(group_tag);
            return false;
        }
        start = end;
    } while (mympd_worker_state->partition_state->mpd_state->feat.mpd_0_25_0 == true &&
             received_albums == MPD_RESULTS_MAX);

    FREE_SDS(key);
    FREE_SDS(album_name);
    FREE_SDS(artist);
    FREE_SDS(group_tag);
    #ifdef MYMPD_DEBUG
        MEASURE_END
        MEASURE_PRINT("default", "Populate album cache")
    #endif

    //finished - print statistics
    MYMPD_LOG_INFO("default", "Added %d albums to album cache", album_count);
    if (skip_count > 0) {
        MYMPD_LOG_WARN("default", "Skipped %d albums for album cache", skip_count);
    }
    MYMPD_LOG_INFO("default", "Cache updated successfully");
    return true;
}
