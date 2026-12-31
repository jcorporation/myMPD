/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Playlist helper functions.
 */

#include "compile_time.h"
#include "src/mympd_client/playlists.h"

#include "dist/rax/rax.h"
#include "src/config/partition_state.h"
#include "src/lib/array/array.h"
#include "src/lib/array/array_shuffle.h"
#include "src/lib/array/array_sort.h"
#include "src/lib/fields.h"
#include "src/lib/log.h"
#include "src/lib/number/convert.h"
#include "src/lib/random.h"
#include "src/lib/sds/sds_array.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/smartpls.h"
#include "src/mympd_client/database.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/shortcuts.h"
#include "src/mympd_client/tags.h"

#include <assert.h>
#include <errno.h>
#include <stdbool.h>
#include <stdlib.h>
#include <string.h>

/**
 * Private definitions
 */

static bool playlist_sort(struct t_partition_state *partition_state, const char *playlist, const char *tagstr, bool sortdesc, sds *error);
static bool playlist_replace(struct t_partition_state *partition_state, const char *new_pl,
        const char *to_replace_pl, sds *error);
static bool playlist_content_enumerate_mpd(struct t_partition_state *partition_state, const char *plist,
        unsigned *count, unsigned *duration, sds *error);
static bool playlist_content_enumerate_manual(struct t_partition_state *partition_state, const char *plist,
        unsigned *count, unsigned *duration, sds *error);

/**
 * Public functions
 */

/**
 * Check if playlist exists
 * @param partition_state Pointer to partition state
 * @param plist Playlist name
 * @param exists output whether the playlist exists
 * @param error pointer to an already allocated sds string for the error message or NULL
 * @return true if the check succeeded, else false
 */
bool mympd_client_playlist_exists(struct t_partition_state *partition_state, const char *plist,
        bool *exists, sds *error)
{
    *exists = false;
    if (partition_state->conn == NULL) {
        return false;
    }

    struct mpd_playlist *pl;
    bool found = false;
    if (mpd_send_list_playlists(partition_state->conn) == false) {
        mympd_check_error_and_recover(partition_state, error, "mpd_send_list_playlists");
        return false;
    }
    while ((pl = mpd_recv_playlist(partition_state->conn)) != NULL) {
        const char *plpath = mpd_playlist_get_path(pl);
        if (strcmp(plist, plpath) == 0) {
            found = true;
        }
        mpd_playlist_free(pl);
        if (found == true) {
            break;
        }
    }
    if (mympd_check_error_and_recover(partition_state, error, "mpd_send_list_playlists") == false) {
        return false;
    }
    *exists = found;
    return true;
}

/**
 * Deletes playlists if it exists
 * @param partition_state Pointer to partition state
 * @param plist Playlist to delete
 * @return true on success, else false
 */
bool mympd_client_playlist_delete_if_exists(struct t_partition_state *partition_state, const char *plist) {
    bool exists = false;
    if (mympd_client_playlist_exists(partition_state, plist, &exists, NULL) == false) {
        return false;
    }
    if (exists == true) {
        mpd_run_rm(partition_state->conn, plist);
        return mympd_check_error_and_recover(partition_state, NULL, "mpd_run_rm");
    }
    return true;
}

/**
 * Gets all playlists.
 * @param partition_state pointer to partition state
 * @param playlists array to populate
 * @param smartpls true = integrate smart playlists, false = ignore smart playlists
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_client_get_all_playlists(struct t_partition_state *partition_state, struct t_sds_array *playlists, bool smartpls, sds *error) {
    bool array_error = false;
    if (mpd_send_list_playlists(partition_state->conn)) {
        struct mpd_playlist *pl;
        while ((pl = mpd_recv_playlist(partition_state->conn)) != NULL) {
            const char *plpath = mpd_playlist_get_path(pl);
            bool is_smart_playlist = is_smartpls(partition_state->config->workdir, plpath);
            if ((smartpls == true || is_smart_playlist == false) &&
                sds_array_push_cstr(playlists, plpath) == false)
            {
                array_error = true;
                mpd_playlist_free(pl);
                break;
            }
            mpd_playlist_free(pl);
        }
    }
    if (mympd_check_error_and_recover(partition_state, error, "mpd_send_list_playlists") == false) {
        return false;
    }
    if (array_error == true) {
        MYMPD_LOG_ERROR(partition_state->name, "Could not grow playlist array");
        if (error != NULL && *error != NULL) {
            *error = sdscat(*error, "Could not grow playlist array");
        }
        return false;
    }
    return true;
}

/**
 * Returns the playlists last modification time
 * @param partition_state pointer to partition specific states
 * @param playlist name of the playlist to check
 * @return last modification time or 0 on error
 */
time_t mympd_client_get_playlist_mtime(struct t_partition_state *partition_state, const char *playlist) {
    time_t mtime = 0;
    if (mpd_send_list_playlists(partition_state->conn)) {
        struct mpd_playlist *pl;
        while ((pl = mpd_recv_playlist(partition_state->conn)) != NULL) {
            const char *plpath = mpd_playlist_get_path(pl);
            if (strcmp(plpath, playlist) == 0) {
                mtime = mpd_playlist_get_last_modified(pl);
                mpd_playlist_free(pl);
                break;
            }
            mpd_playlist_free(pl);
        }
    }
    if (mympd_check_error_and_recover(partition_state, NULL, "mpd_send_list_playlists") == false) {
        return 0;
    }
    return mtime;
}

/**
 * Deduplicates all static playlists
 * @param partition_state pointer to partition state
 * @param remove true = remove duplicate songs, else count duplicate songs
 * @param error pointer to an already allocated sds string for the error message
 * @return -1 on error, else number of removed songs
 */
int64_t mympd_client_playlist_dedup_all(struct t_partition_state *partition_state, bool remove, sds *error) {
    //get all playlists excluding smartplaylists
    struct t_sds_array *playlists = sds_array_new(0);
    if (mympd_client_get_all_playlists(partition_state, playlists, false, error) == false) {
        sds_array_free(playlists);
        return -1;
    }
    int64_t result = 0;
    for (unsigned i = 0; i < playlists->length; i++) {
        if (partition_state->conn_state != MPD_CONNECTED) {
            MYMPD_LOG_ERROR(partition_state->name, "Canceling playlist deduplication, MPD is disconnected.");
            result = -1;
            break;
        }
        int64_t rc = mympd_client_playlist_dedup(partition_state, playlists->items[i], remove, error);
        if (rc > -1) {
            result += rc;
        }
        else {
            result = -1;
            break;
        }
    }
    sds_array_free(playlists);
    return result;
}

/**
 * Deduplicates the playlist content
 * @param partition_state pointer to partition state
 * @param playlist playlist to check
 * @param remove true = remove duplicate songs, else count duplicate songs
 * @param error pointer to an already allocated sds string for the error message
 * @return -1 on error, else number of duplicate songs
 */
int64_t mympd_client_playlist_dedup(struct t_partition_state *partition_state, const char *playlist, bool remove, sds *error) {
    //Store duplicate URIs and their positions for reverse-order deletion.
    struct t_array *duplicates = array_new();
    struct mpd_song *song;
    bool array_error = false;
    //get the whole playlist
    rax *plist = raxNew();
    unsigned start = 0;
    unsigned end = start + MPD_RESULTS_MAX;
    unsigned pos = 0;
    do {
        if (mympd_send_list_playlist_range(partition_state, playlist, start, end) == true) {
            while ((song = mpd_recv_song(partition_state->conn)) != NULL) {
                const char *uri = mpd_song_get_uri(song);
                if (raxTryInsert(plist, (unsigned char *)uri, strlen(uri), NULL, NULL) == 0) {
                    //duplicate
                    if (array_error == false && array_push(duplicates, uri, NULL, pos, NULL) == false) {
                        array_error = true;
                    }
                }
                mpd_song_free(song);
                pos++;
            }
        }
        if (mympd_check_error_and_recover(partition_state, error, "mympd_send_list_playlist_range") == false) {
            array_free(duplicates, NULL);
            raxFree(plist);
            return -1;
        }
        start = end;
        end = end + MPD_RESULTS_MAX;
    } while (partition_state->mpd_state->feat.listplaylist_range && pos >= start);
    raxFree(plist);
    if (array_error == true) {
        MYMPD_LOG_ERROR(partition_state->name, "Could not grow duplicate URI array for playlist \"%s\"", playlist);
        if (error != NULL && *error != NULL) {
            *error = sdscat(*error, "Could not grow duplicate URI array");
        }
        array_free(duplicates, NULL);
        return -1;
    }

    int64_t rc = duplicates->length;
    if (remove == true) {
        for (unsigned i = duplicates->length; i > 0; i--) {
            struct t_array_node *duplicate = &duplicates->nodes[i - 1];
            mpd_run_playlist_delete(partition_state->conn, playlist, (unsigned)duplicate->value_i);
            if (mympd_check_error_and_recover(partition_state, error, "mpd_run_playlist_delete") == false) {
                rc = -1;
                break;
            }
            MYMPD_LOG_WARN(partition_state->name, "Playlist \"%s\": duplicate entry \"%s\" removed", playlist, duplicate->key);
        }
    }
    array_free(duplicates, NULL);
    return rc;
}

/**
 * Validates all entries from all static playlists
 * @param partition_state pointer to partition state
 * @param remove true = remove invalid songs, else count invalid songs
 * @param error pointer to an already allocated sds string for the error message
 * @return -1 on error, else number of removed songs
 */
int mympd_client_playlist_validate_all(struct t_partition_state *partition_state, bool remove, sds *error) {
    //get all playlists excluding smartplaylists
    struct t_sds_array *playlists = sds_array_new(0);
    if (mympd_client_get_all_playlists(partition_state, playlists, false, error) == false) {
        sds_array_free(playlists);
        return -1;
    }
    int result = 0;
    for (unsigned i = 0; i < playlists->length; i++) {
        if (partition_state->conn_state != MPD_CONNECTED) {
            MYMPD_LOG_ERROR(partition_state->name, "Canceling playlist validation, MPD is disconnected.");
            result = -1;
            break;
        }
        int rc = mympd_client_playlist_validate(partition_state, playlists->items[i], remove, error);
        if (rc > -1) {
            result += rc;
        }
        else {
            result = -1;
            break;
        }
    }
    sds_array_free(playlists);
    return result;
}

/**
 * Validates the playlist entries
 * @param partition_state pointer to partition state
 * @param playlist playlist to check
 * @param remove true = remove invalid songs, else count invalid songs
 * @param error pointer to an already allocated sds string for the error message
 * @return -1 on error, else number of removed songs
 */
int mympd_client_playlist_validate(struct t_partition_state *partition_state, const char *playlist, bool remove, sds *error) {
    MYMPD_LOG_INFO(partition_state->name, "Validating playlist %s", playlist);
    struct t_sds_array *uris = mympd_client_playlist_get_array(partition_state, playlist, error);
    if (uris == NULL) {
        return -1;
    }
    int rc = 0;
    for (unsigned i = uris->length; i > 0; i--) {
        unsigned position = i - 1;
        const char *uri = uris->items[position];
        enum mympd_song_exists_result exists = mympd_client_song_exists(partition_state, uri);
        if (exists == MPD_SONG_CHECK_ERROR) {
            rc = -1;
            break;
        }
        if (exists == MPD_SONG_NOT_FOUND) {
            if (remove == true) {
                mpd_run_playlist_delete(partition_state->conn, playlist, position);
                if (mympd_check_error_and_recover(partition_state, error, "mpd_run_playlist_delete") == false) {
                    rc = -1;
                    break;
                }
                MYMPD_LOG_WARN(partition_state->name, "Playlist \"%s\": %s removed", playlist, uri);
            }
            else {
                MYMPD_LOG_WARN(partition_state->name, "Playlist \"%s\": %s not found", playlist, uri);
            }
            rc++;
        }
    }
    sds_array_free(uris);
    return rc;
}

/**
 * Shuffles a playlist
 * @param partition_state pointer to partition specific states
 * @param playlist playlist to shuffle
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success else false
 */
bool mympd_client_playlist_shuffle(struct t_partition_state *partition_state, const char *playlist, sds *error) {
    assert(error != NULL && *error != NULL);
    MYMPD_LOG_INFO(partition_state->name, "Shuffling playlist %s", playlist);
    // Get the whole playlist as array
    struct t_sds_array *plist_array = mympd_client_playlist_get_array(partition_state, playlist, error);
    if (plist_array == NULL) {
        return false;
    }
    if (plist_array->length <= 2) {
        sds_array_free(plist_array);
        return true;
    }
    // Shuffle the playlist
    if (sds_array_shuffle(plist_array) == false) {
        sds_array_free(plist_array);
        *error = sdscat(*error, "Can not shuffle playlist");
        return false;
    }
    // Add shuffled songs to tmp playlist
    char rand_str[10];
    errno = 0;
    randstring(rand_str, 10);
    if (errno != 0) {
        sds_array_free(plist_array);
        *error = sdscat(*error, "Can not generate random playlist name");
        return false;
    }
    sds playlist_tmp = sdscatfmt(sdsempty(), "%s-tmp-%s", rand_str, playlist);
    bool rc = true;

    // Use command list to add MPD_COMMANDS_MAX songs at once
    for (size_t i = 0; i < plist_array->length; i += MPD_COMMANDS_MAX) {
        if (mpd_command_list_begin(partition_state->conn, false) != true) {
            MYMPD_LOG_ERROR(partition_state->name, "Error starting command list mpd_command_list_begin");
            *error = sdscat(*error, "Error starting MPD command list");
            rc = false;
            break;
        }

        size_t batch_end = i + MPD_COMMANDS_MAX < plist_array->length
            ? i + MPD_COMMANDS_MAX
            : plist_array->length;

        for (size_t j = i; j < batch_end; j++) {
            rc = mpd_send_playlist_add(partition_state->conn, playlist_tmp, plist_array->items[j]);
            if (rc == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_playlist_add");
                break;
            }
        }

        mympd_client_command_list_end_check(partition_state);
        if (mympd_check_error_and_recover(partition_state, error, "mpd_send_playlist_add") == false ||
            rc == false)
        {
            rc = false;
            break;
        }
    }

    sds_array_free(plist_array);
    if (rc == true) {
        rc = playlist_replace(partition_state, playlist_tmp, playlist, error);
    }
    else if (partition_state->conn_state == MPD_CONNECTED) {
        // Failure adding songs to tmp playlist - delete it
        mpd_run_rm(partition_state->conn, playlist_tmp);
        mympd_check_error_and_recover(partition_state, error, "mpd_run_rm");
    }
    FREE_SDS(playlist_tmp);
    return rc;
}

/**
 * Sorts a playlist.
 * Wrapper for playlist_sort that enables the mympd tags afterwards
 * @param partition_state pointer to partition specific states
 * @param playlist playlist to shuffle
 * @param tagstr mpd tag to sort by
 * @param sortdesc sort descending?
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success else false
 */
bool mympd_client_playlist_sort(struct t_partition_state *partition_state, const char *playlist, const char *tagstr, bool sortdesc, sds *error) {
    assert(error != NULL && *error != NULL);
    bool rc = playlist_sort(partition_state, playlist, tagstr, sortdesc, error);
    enable_mpd_tags(partition_state, &partition_state->mpd_state->tags_mympd);
    return rc;
}

/**
 * Enumerates the playlist and set the song count and playlist duration.
 * This function is a wrapper for playlist_content_enumerate_mpd and playlist_content_enumerate_manual.
 * @param partition_state pointer to partition specific states
 * @param plist playlist to enumerate
 * @param count pointer to unsigned for entity count
 * @param duration pointer to unsigned for total playtime
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_client_enum_playlist(struct t_partition_state *partition_state, const char *plist,
        unsigned *count, unsigned *duration, sds *error)
{
    return partition_state->mpd_state->feat.mpd_0_24_0 == true
        ? playlist_content_enumerate_mpd(partition_state, plist, count, duration, error)
        : playlist_content_enumerate_manual(partition_state, plist, count, duration, error);
}

/**
 * Enumerates the playlist and set the song count and playlist duration.
 * This functions uses the playlistlength command of MPD 0.24
 * @param partition_state pointer to partition state
 * @param plist playlist name to enumerate
 * @param count pointer to unsigned for entity count
 * @param duration pointer to unsigned for total playtime
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
static bool playlist_content_enumerate_mpd(struct t_partition_state *partition_state, const char *plist,
        unsigned *count, unsigned *duration, sds *error)
{
    *count = 0;
    *duration = 0;
    if (mpd_send_playlistlength(partition_state->conn, plist)) {
        struct mpd_pair *pair;
        while ((pair = mpd_recv_pair(partition_state->conn)) != NULL) {
            if (strcmp(pair->name, "songs") == 0) {
                str2uint(count, pair->value);
            }
            else if (strcmp(pair->name, "playtime") == 0) {
                str2uint(duration, pair->value);
            }
            mpd_return_pair(partition_state->conn, pair);
        }
    }
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_playlistlength");
}

/**
 * Enumerates the playlist and set the song count and playlist duration.
 * For MPD versions < 0.24.
 * This functions retrieves the complete playlist.
 * @param partition_state pointer to partition state
 * @param plist playlist name to enumerate
 * @param count pointer to unsigned for entity count
 * @param duration pointer to unsigned for total playtime
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
static bool playlist_content_enumerate_manual(struct t_partition_state *partition_state, const char *plist,
        unsigned *count, unsigned *duration, sds *error)
{
    unsigned entity_count = 0;
    unsigned total_time = 0;
    disable_all_mpd_tags(partition_state);
    // MPD < 0.24 does not support the range argument
    if (mpd_send_list_playlist_meta(partition_state->conn, plist)) {
        struct mpd_song *song;
        while ((song = mpd_recv_song(partition_state->conn)) != NULL) {
            total_time += mpd_song_get_duration(song);
            entity_count++;
            mpd_song_free(song);
        }
    }
    *count = entity_count;
    *duration = total_time;
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_list_playlist_meta") &&
        enable_mpd_tags(partition_state, &partition_state->mpd_state->tags_mympd);
}

/**
 * Crops a playlist
 * @param partition_state Pointer to partition specific states
 * @param plist Playlist name
 * @param num_entries May number of songs
 * @return true on success, else false
 */
bool mympd_client_playlist_crop(struct t_partition_state *partition_state, const char *plist, unsigned num_entries) {
    unsigned duration;
    unsigned count;
    if (mympd_client_enum_playlist(partition_state, plist, &count, &duration, NULL) == true) {
        if (count > num_entries) {
            return mpd_run_playlist_delete_range(partition_state->conn, plist, num_entries, UINT_MAX);
        }
        return true;
    }
    return false;
}

/**
 * Clears a playlist
 * @param partition_state pointer to partition specific states
 * @param plist playlist name
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_client_playlist_clear(struct t_partition_state *partition_state, const char *plist, sds *error) {
    mpd_run_playlist_clear(partition_state->conn, plist);
    return mympd_check_error_and_recover(partition_state, error, "mpd_run_playlist_clear");
}

/**
 * Wrapper for mpd_send_list_playlist_range that falls back to mpd_send_list_playlist
 * if not supported by MPD.
 * @param partition_state Pointer to partition specific states
 * @param plist Playlist name
 * @param start Start position (including)
 * @param end End position (excluding)
 * @return true on success, else false
 */
bool mympd_send_list_playlist_range(struct t_partition_state *partition_state,
        const char *plist, unsigned start, unsigned end)
{
    return partition_state->mpd_state->feat.listplaylist_range == true
            ? mpd_send_list_playlist_range(partition_state->conn, plist, start, end)
            : mpd_send_list_playlist(partition_state->conn, plist);
}

/**
 * Wrapper for mpd_send_list_playlist_range_meta that falls back to mpd_send_list_playlist_meta
 * if not supported by MPD.
 * @param partition_state Pointer to partition specific states
 * @param plist Playlist name
 * @param start Start position (including)
 * @param end End position (excluding)
 * @return true on success, else false
 */
bool mympd_send_list_playlist_range_meta(struct t_partition_state *partition_state,
    const char *plist, unsigned start, unsigned end)
{
    return partition_state->mpd_state->feat.listplaylist_range == true
        ? mpd_send_list_playlist_range_meta(partition_state->conn, plist, start, end)
        : mpd_send_list_playlist_meta(partition_state->conn, plist);
}


/**
 * Appends the song URIs of a playlist to an array.
 * Uses the range feature for MPD 0.24+.
 * @param partition_state Pointer to partition specific states
 * @param plist Playlist name
 * @param uris Array to append to
 * @param error Pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
static bool mympd_client_playlist_get_array_append_impl(struct t_partition_state *partition_state,
        const char *plist, struct t_sds_array *uris, sds *error)
{
    unsigned start = 0;
    unsigned pos = 0;
    bool array_error = false;

    do {
        unsigned end = start + MPD_RESULTS_MAX;
        if (mympd_send_list_playlist_range(partition_state, plist, start, end) == true) {
            struct mpd_song *song;
            while ((song = mpd_recv_song(partition_state->conn)) != NULL) {
                if (sds_array_push_cstr(uris, mpd_song_get_uri(song)) == false) {
                    array_error = true;
                    mpd_song_free(song);
                    break;
                }
                mpd_song_free(song);
                pos++;
            }
        }
        if (mympd_check_error_and_recover(partition_state, error, "mympd_send_list_playlist_range") == false) {
            return false;
        }
        start = end;
    } while (partition_state->mpd_state->feat.listplaylist_range == true && pos >= start);

    if (array_error == true) {
        if (error != NULL && *error != NULL) {
            *error = sdscat(*error, "Could not grow playlist array");
        }
        return false;
    }
    return true;
}

/**
 * Appends the song URIs of a playlist to an array.
 * @param partition_state Pointer to partition specific states
 * @param plist Playlist name
 * @param uris Array to append to
 * @param error Pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_client_playlist_get_array_append(struct t_partition_state *partition_state,
        const char *plist, struct t_sds_array *uris, sds *error)
{
    return mympd_client_playlist_get_array_append_impl(partition_state, plist, uris, error);
}

/**
 * Gets the song URIs of a playlist as a newly allocated array.
 * @param partition_state Pointer to partition specific states
 * @param plist Playlist name
 * @param error Pointer to an already allocated sds string for the error message
 * @return Array of URIs, or NULL on error
 */
struct t_sds_array *mympd_client_playlist_get_array(struct t_partition_state *partition_state,
        const char *plist, sds *error)
{
    struct t_sds_array *plist_array = sds_array_new(0);
    if (mympd_client_playlist_get_array_append_impl(partition_state, plist, plist_array, error) == false) {
        sds_array_free(plist_array);
        return NULL;
    }
    return plist_array;
}

/**
 * Parses the provided string to the playlist_sort_type
 * @param str String to parse
 * @return enum playlist_sort_types or PLSORT_UNKNOWN on error
 */
enum playlist_sort_types playlist_parse_sort(const char *str) {
    if (strcmp(str, "Name") == 0) { return PLSORT_NAME; }
    if (strcmp(str, "Last-Modified") == 0) { return PLSORT_LAST_MODIFIED; }
    return PLSORT_UNKNOWN;
}

/**
 * Private functions
 */

/**
 * Sorts a playlist.
 * @param partition_state pointer to partition specific states
 * @param playlist playlist to shuffle
 * @param tagstr mpd tag to sort by
 * @param sortdesc sort descending?
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success else false
 */
static bool playlist_sort(struct t_partition_state *partition_state, const char *playlist, const char *tagstr, bool sortdesc, sds *error) {
    assert(error != NULL && *error != NULL);
    MYMPD_LOG_INFO(partition_state->name, "Sorting playlist \"%s\" by tag \"%s\"", playlist, tagstr);
    struct t_mympd_mpd_tags sort_tags = {
        .len = 1,
        .tags[0] = mpd_tag_name_parse(tagstr),
    };
    bool (*list_command)(struct t_partition_state *partition_state, const char *plist, unsigned start, unsigned end);
    const char *list_command_name;

    enum sort_by_type sort_by = SORT_BY_TAG;
    bool rc = false;
    if (sort_tags.tags[0] != MPD_TAG_UNKNOWN) {
        enable_mpd_tags(partition_state, &sort_tags);
        list_command = mympd_send_list_playlist_range_meta;
        list_command_name = "mympd_send_list_playlist_range_meta";
    }
    else if (strcmp(tagstr, "filename") == 0) {
        list_command = mympd_send_list_playlist_range;
        list_command_name = "mympd_send_list_playlist_range";
        sort_by = SORT_BY_FILENAME;
    }
    else if (strcmp(tagstr, "Last-Modified") == 0) {
        list_command = mympd_send_list_playlist_range;
        list_command_name = "mympd_send_list_playlist_range";
        sort_by = SORT_BY_LAST_MODIFIED;
        //swap sort direction
        sortdesc = sortdesc == true
            ? false
            : true;
    }
    else if (strcmp(tagstr, "Added") == 0) {
        list_command = mympd_send_list_playlist_range;
        list_command_name = "mympd_send_list_playlist_range";
        sort_by = SORT_BY_ADDED;
        //swap sort direction
        sortdesc = sortdesc == true
            ? false
            : true;
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Invalid sort tag: %s", tagstr);
        return false;
    }

    struct t_array *plist = array_new();
    unsigned start = 0;
    unsigned end = start + MPD_RESULTS_MAX;
    unsigned pos = 0;
    bool array_error = false;
    sds key = sdsempty();

    do {
        if (list_command(partition_state, playlist, start, end) == true) {
            struct mpd_song *song;
            while ((song = mpd_recv_song(partition_state->conn)) != NULL) {
                if (array_error == false) {
                    key = get_sort_key(key, sort_by, sort_tags.tags[0], song);
                    if (array_push(plist, key, mpd_song_get_uri(song), 0, NULL) == false) {
                        array_error = true;
                        mpd_song_free(song);
                        break;
                    }
                }
                mpd_song_free(song);
                pos++;
                sdsclear(key);
            }
        }
        if (mympd_check_error_and_recover(partition_state, error, list_command_name) == false) {
            array_free(plist, NULL);
            FREE_SDS(key);
            return false;
        }
        if (array_error == true) {
            *error = sdscat(*error, "Could not build playlist sort array");
            array_free(plist, NULL);
            FREE_SDS(key);
            return false;
        }
        start = end;
        end = end + MPD_RESULTS_MAX;
    } while (partition_state->mpd_state->feat.listplaylist_range && pos >= start);
    FREE_SDS(key);

    if (array_sort_by_key(plist, sortdesc == true ? ARRAY_SORT_DESC : ARRAY_SORT_ASC) == false) {
        array_free(plist, NULL);
        *error = sdscat(*error, "Could not sort playlist array");
        return false;
    }

    char rand_str[10];
    errno = 0;
    randstring(rand_str, 10);
    if (errno != 0) {
        array_free(plist, NULL);
        *error = sdscat(*error, "Can not generate random playlist name");
        return false;
    }
    sds playlist_tmp = sdscatfmt(sdsempty(), "%s-tmp-%s", rand_str, playlist);

    //add sorted songs to tmp playlist
    //uses command list to add MPD_COMMANDS_MAX songs at once
    unsigned i = 0;
    rc = true;
    while (i < plist->length) {
        if (mpd_command_list_begin(partition_state->conn, false) == false) {
            MYMPD_LOG_ERROR(partition_state->name, "Error starting command list mpd_command_list_begin");
            *error = sdscat(*error, "Error starting MPD command list");
            rc = false;
            break;
        }
        unsigned j = 0;
        while (i < plist->length) {
            j++;
            if (mpd_send_playlist_add(partition_state->conn, playlist_tmp, plist->nodes[i].value_p) == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_playlist_add");
                break;
            }
            i++;
            if (j == MPD_COMMANDS_MAX) {
                break;
            }
        }
        mympd_client_command_list_end_check(partition_state);
        if (mympd_check_error_and_recover(partition_state, error, "mpd_send_playlist_add") == false) {
            rc = false;
            break;
        }
    }
    array_free(plist, NULL);
    if (rc == true) {
        rc = playlist_replace(partition_state, playlist_tmp, playlist, error);
    }
    else if (partition_state->conn_state == MPD_CONNECTED) {
        //error adding songs to tmp playlist - delete it
        mpd_run_rm(partition_state->conn, playlist_tmp);
        mympd_check_error_and_recover(partition_state, error, "mpd_run_rm");
    }
    FREE_SDS(playlist_tmp);
    return rc;
}

/**
 * Safely replaces a playlist with a new one
 * @param partition_state pointer to partition specific states
 * @param new_pl name of the new playlist to bring in place
 * @param to_replace_pl name of the playlist to replace
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
static bool playlist_replace(struct t_partition_state *partition_state, const char *new_pl,
    const char *to_replace_pl, sds *error)
{
    sds backup_pl = sdscatfmt(sdsempty(), "%s.bak", new_pl);
    //rename original playlist to old playlist
    mpd_run_rename(partition_state->conn, to_replace_pl, backup_pl);
    if (mympd_check_error_and_recover(partition_state, error, "mpd_run_rename") == false) {
        FREE_SDS(backup_pl);
        return false;
    }
    //rename new playlist to original playlist
    mpd_run_rename(partition_state->conn, new_pl, to_replace_pl);
    if (mympd_check_error_and_recover(partition_state, error, "mpd_run_rename") == false) {
        //restore original playlist if the connection is still usable
        if (partition_state->conn != NULL) {
            mpd_run_rename(partition_state->conn, backup_pl, to_replace_pl);
            mympd_check_error_and_recover(partition_state, error, "mpd_run_rename");
        }
        FREE_SDS(backup_pl);
        return false;
    }
    //delete old playlist
    mpd_run_rm(partition_state->conn, backup_pl);
    FREE_SDS(backup_pl);
    return mympd_check_error_and_recover(partition_state, error, "mpd_run_rm");
}

/**
 * Replaces a playlist, whether or not the destination already exists.
 * @param partition_state partition state
 * @param new_pl playlist to install
 * @param to_replace_pl destination playlist
 * @param error error output
 * @return true on success, else false
 */
bool mympd_client_playlist_replace_if_exists(struct t_partition_state *partition_state, const char *new_pl,
        const char *to_replace_pl, sds *error)
{
    bool exists = false;
    if (mympd_client_playlist_exists(partition_state, to_replace_pl, &exists, error) == false) {
        return false;
    }
    if (exists == true) {
        return playlist_replace(partition_state, new_pl, to_replace_pl, error);
    }
    if (partition_state->conn == NULL) {
        return false;
    }
    mpd_run_rename(partition_state->conn, new_pl, to_replace_pl);
    return mympd_check_error_and_recover(partition_state, error, "mpd_run_rename");
}
