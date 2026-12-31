/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD sticker functions
 */

#include "compile_time.h"
#include "src/mympd_client/stickerdb/stickerdb.h"

#include "dist/rax/rax.h"
#include "src/config/stickerdb_state.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_array.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sticker.h"
#include "src/lib/utility.h"
#include "src/mympd_client/stickerdb/connection.h"
#include "src/mympd_client/stickerdb/errorhandler.h"
#include "src/mympd_client/stickerdb/internal.h"

#ifdef MYMPD_DEBUG
#include <assert.h>
#endif
#include <inttypes.h>
#include <limits.h>
#include <poll.h>
#include <string.h>

/**
 * Gets a sticker.
 * You must manage the idle state manually.
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @return pointer to sticker value
 */
sds stickerdb_get_batch(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name) {
    if (is_streamuri(uri) == true) {
        return sdsempty();
    }
    sds value = get_sticker_value(stickerdb, type, uri, name);
    return value;
}

/**
 * Gets a sticker.
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @return pointer to sticker value
 */
sds stickerdb_get(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name) {
    if (is_streamuri(uri) == true) {
        return sdsempty();
    }
    if (stickerdb_connect(stickerdb) == false) {
        return sdsempty();
    }
    sds value = get_sticker_value(stickerdb, type, uri, name);
    stickerdb_enter_idle(stickerdb);
    return value;
}

/**
 * Gets an int64_t value sticker.
 * You must manage the idle state manually.
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @return sticker value or 0 on error
 */
int64_t stickerdb_get_int64_batch(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name) {
    int64_t value = 0;
    if (is_streamuri(uri) == true) {
        return value;
    }
    (void)get_sticker_int64(stickerdb, type, uri, name, &value);
    return value;
}

/**
 * Gets an int64_t value sticker.
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @return sticker value or 0 on error
 */
int64_t stickerdb_get_int64(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name) {
    int64_t value = 0;
    if (is_streamuri(uri) == true) {
        return value;
    }
    if (stickerdb_connect(stickerdb) == false) {
        return false;
    }
    (void)get_sticker_int64(stickerdb, type, uri, name, &value);
    stickerdb_enter_idle(stickerdb);
    return value;
}

/**
 * Gets all sticker names by type
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param sticker_names SDS array to populate
 * @return true on success, else false
 */
bool stickerdb_get_names(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, struct t_sds_array *sticker_names) {
    struct mpd_pair *pair;
    const char *type_name = mympd_sticker_type_name_lookup(type);
    if (type_name == NULL) {
        return false;
    }
    if (stickerdb_connect(stickerdb) == false) {
        return false;
    }
    assert_stickerdb_command_mode(stickerdb);
    bool array_error = false;
    if (mpd_send_stickernamestypes(stickerdb->conn, type_name)) {
        while ((pair = mpd_recv_pair(stickerdb->conn)) != NULL) {
            if (strcmp(pair->name, "name") == 0 && array_error == false) {
                if (sds_array_push_cstr(sticker_names, pair->value) == false) {
                    array_error = true;
                }
            }
            else {
                // ignore type
            }
            mpd_return_pair(stickerdb->conn, pair);
        }
    }
    bool rc = stickerdb_check_error_and_recover(stickerdb, "mpd_send_stickernamestypes");
    stickerdb_enter_idle(stickerdb);
    return rc && array_error == false;
}

/**
 * Gets all stickers.
 * You must manage the idle state manually.
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param sticker pointer to t_sticker struct to populate
 * @param user_defined get user defines stickers?
 * @return Initialized and populated sticker struct or NULL on error
 */
struct t_sticker *stickerdb_get_all_batch(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, struct t_sticker *sticker, bool user_defined) {
    if (is_streamuri(uri) == true) {
        return NULL;
    }
    return get_sticker_all(stickerdb, type, uri, sticker, user_defined);
}

/**
 * Gets all stickers
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param sticker pointer to t_sticker struct to populate
 * @param user_defined get user defines stickers?
 * @return Initialized and populated sticker struct or NULL on error
 */
struct t_sticker *stickerdb_get_all(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, struct t_sticker *sticker, bool user_defined) {
    if (is_streamuri(uri) == true) {
        return NULL;
    }
    if (stickerdb_connect(stickerdb) == false) {
        return NULL;
    }
    sticker = get_sticker_all(stickerdb, type, uri, sticker, user_defined);
    stickerdb_enter_idle(stickerdb);
    return sticker;
}

/**
 * Gets all stickers by name
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param name sticker name
 * @return newly allocated radix tree or NULL on error
 */
rax *stickerdb_find_stickers_by_name(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *name) {
    return stickerdb_find_stickers_by_name_value(stickerdb, type, name, MPD_STICKER_OP_UNKNOWN, NULL);
}

/**
 * Gets all stickers by name and value
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param name sticker name
 * @param op compare operator: MPD_STICKER_OP_EQ, MPD_STICKER_OP_GT, MPD_STICKER_OP_LT
 * @param value sticker value
 * @return newly allocated radix tree or NULL on error
 */
rax *stickerdb_find_stickers_by_name_value(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type,
        const char *name, enum mpd_sticker_operator op, const char *value)
{
    if (stickerdb_connect(stickerdb) == false) {
        return NULL;
    }
    assert_stickerdb_command_mode(stickerdb);
    const char *type_name = mympd_sticker_type_name_lookup(type);
    if (type_name == NULL) {
        stickerdb_enter_idle(stickerdb);
        return NULL;
    }
    rax *stickers = raxNew();
    struct mpd_pair *pair;
    ssize_t name_len = (ssize_t)strlen(name) + 1;
    if (mpd_sticker_search_begin(stickerdb->conn, type_name, NULL, name) == false ||
        sticker_search_add_value_constraint(stickerdb, op, value) == false)
    {
        if (stickerdb_check_error_and_recover(stickerdb, "mpd_sticker_search_begin or sticker_search_add_value_constraint") == true) {
            MYMPD_LOG_ERROR(stickerdb->name, "Could not create sticker search command");
        }
        mpd_sticker_search_cancel(stickerdb->conn);
        stickerdb_enter_idle(stickerdb);
        stickerdb_free_find_result(stickers);
        return NULL;
    }
    sds file = sdsempty();
    if (mpd_sticker_search_commit(stickerdb->conn) == true) {
        while ((pair = mpd_recv_pair(stickerdb->conn)) != NULL) {
            if (strcmp(pair->name, "file") == 0) {
                file = sds_replace(file, pair->value);
            }
            else if (strcmp(pair->name, "sticker") == 0) {
                sds sticker_value = sdsnew(pair->value);
                sdsrange(sticker_value, name_len, -1);
                raxInsert(stickers, (unsigned char *)file, sdslen(file), sticker_value, NULL);
            }
            mpd_return_sticker(stickerdb->conn, pair);
        }
    }
    FREE_SDS(file);
    bool rc = stickerdb_check_error_and_recover(stickerdb, "mpd_send_sticker_list");
    stickerdb_enter_idle(stickerdb);
    if (rc == false) {
        stickerdb_free_find_result(stickers);
        return NULL;
    }
    MYMPD_LOG_DEBUG("stickerdb", "Found %" PRIu64 " stickers for %s",
            stickers->numele, name);
    return stickers;
}

/**
 * Gets a sorted list of stickers by name and value
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param baseuri baseuri for search
 * @param name sticker name
 * @param op mpd sticker compare operator
 * @param value sticker value or NULL to get all stickers with this name
 * @param sort sticker sort type
 * @param sort_desc sort descending?
 * @param start window start (including)
 * @param end window end (excluding), use UINT_MAX for open end
 * @return new allocated struct t_list
 */
struct t_list *stickerdb_find_stickers_sorted(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type,
        const char *baseuri, const char *name, enum mpd_sticker_operator op, const char *value,
        enum mpd_sticker_sort sort, bool sort_desc, unsigned start, unsigned end)
{
    if (stickerdb_connect(stickerdb) == false) {
        return NULL;
    }
    assert_stickerdb_command_mode(stickerdb);
    const char *type_name = mympd_sticker_type_name_lookup(type);
    if (type_name == NULL) {
        stickerdb_enter_idle(stickerdb);
        return NULL;
    }
    struct mpd_pair *pair;
    ssize_t name_len = (ssize_t)strlen(name) + 1;
    if (mpd_sticker_search_begin(stickerdb->conn, type_name, baseuri, name) == false ||
        sticker_search_add_value_constraint(stickerdb, op, value) == false ||
        sticker_search_add_sort(stickerdb, sort, sort_desc) == false ||
        sticker_search_add_window(stickerdb, start, end) == false)
    {
        if (stickerdb_check_error_and_recover(stickerdb, "mpd_sticker_search_begin or sticker_search_add_*") == true) {
            MYMPD_LOG_ERROR(stickerdb->name, "Could not create sorted sticker search command");
        }
        mpd_sticker_search_cancel(stickerdb->conn);
        stickerdb_enter_idle(stickerdb);
        return NULL;
    }
    struct t_list *stickers = list_new();
    sds key = sdsempty();
    if (mpd_sticker_search_commit(stickerdb->conn) == true) {
        while ((pair = mpd_recv_pair(stickerdb->conn)) != NULL) {
            if (strcmp(pair->name, "sticker") == 0) {
                sds sticker_value = sdsnew(pair->value);
                sdsrange(sticker_value, name_len, -1);
                list_push(stickers, key, 0, sticker_value, NULL);
                FREE_SDS(sticker_value);
            }
            else {
                key = sds_replace(key, pair->value);
            }
            mpd_return_sticker(stickerdb->conn, pair);
        }
    }
    FREE_SDS(key);
    bool rc = stickerdb_check_error_and_recover(stickerdb, "mpd_send_sticker_list");
    stickerdb_enter_idle(stickerdb);
    if (rc == false) {
        list_free(stickers);
        return NULL;
    }
    MYMPD_LOG_DEBUG("stickerdb", "Found %u stickers for %s", stickers->length, name);
    return stickers;
}

/**
 * Frees the sticker find result
 * @param stickers pointer to stickers rax tree
 */
void stickerdb_free_find_result(rax *stickers) {
    if (stickers == NULL) {
        return;
    }
    raxIterator iter;
    raxStart(&iter, stickers);
    raxSeek(&iter, "^", NULL, 0);
    while (raxNext(&iter)) {
        FREE_SDS(iter.data);
    }
    raxStop(&iter);
    raxFree(stickers);
}

/**
 * Sets a sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @param value sticker value
 * @return true on success, else false
 */
bool stickerdb_set(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, const char *value) {
    if (is_streamuri(uri) == true) {
        return true;
    }
    if (stickerdb_connect(stickerdb) == false) {
        return false;
    }
    bool rc = set_sticker_value(stickerdb, type, uri, name, value);
    stickerdb_enter_idle(stickerdb);
    return rc;
}

/**
 * Sets a sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @param value sticker value
 * @return true on success, else false
 */
bool stickerdb_set_int64(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, int64_t value) {
    if (is_streamuri(uri) == true) {
        return true;
    }
    if (stickerdb_connect(stickerdb) == false) {
        return false;
    }
    bool rc = set_sticker_int64(stickerdb, type, uri, name, value);
    stickerdb_enter_idle(stickerdb);
    return rc;
}

/**
 * Decrements a sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @param value value to decrement
 * @return true on success, else false
 */
bool stickerdb_dec(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, unsigned value) {
    if (is_streamuri(uri) == true) {
        return true;
    }
    if (stickerdb_connect(stickerdb) == false) {
        return false;
    }
    bool rc = dec_sticker(stickerdb, type, uri, name, value);
    stickerdb_enter_idle(stickerdb);
    return rc;
}

/**
 * Increments a sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @param value value to increment
 * @return true on success, else false
 */
bool stickerdb_inc(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, unsigned value) {
    if (is_streamuri(uri) == true) {
        return true;
    }
    if (stickerdb_connect(stickerdb) == false) {
        return false;
    }
    bool rc = inc_sticker(stickerdb, type, uri, name, value);
    stickerdb_enter_idle(stickerdb);
    return rc;
}

/**
 * Sets the myMPD elapsed timestamp sticker for songs.
 * @param stickerdb pointer to the stickerdb state
 * @param uri sticker uri
 * @param elapsed timestamp
 * @return true on success, else false
 */
bool stickerdb_set_elapsed(struct t_stickerdb_state *stickerdb, const char *uri, time_t elapsed) {
    return stickerdb_set_int64(stickerdb, STICKER_TYPE_SONG, uri, sticker_name_lookup(STICKER_ELAPSED), (int64_t)elapsed);
}

/**
 * Increments a counter and sets a timestamp
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name_inc sticker name for counter
 * @param name_timestamp sticker name for timestamp
 * @param timestamp timestamp to set
 * @return true on success, else false
 */
bool stickerdb_inc_set(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri,
        enum mympd_sticker_names name_inc, enum mympd_sticker_names name_timestamp, time_t timestamp)
{
    if (is_streamuri(uri) == true) {
        return true;
    }
    if (stickerdb_connect(stickerdb) == false) {
        return false;
    }
    bool rc = set_sticker_int64(stickerdb, type, uri, sticker_name_lookup(name_timestamp), (int64_t)timestamp) &&
        inc_sticker(stickerdb, type, uri, sticker_name_lookup(name_inc), 1);
    stickerdb_enter_idle(stickerdb);
    return rc;
}

/**
 * Increments the myMPD play count and sets the last played time
 * @param stickerdb pointer to the stickerdb state
 * @param uri sticker uri
 * @param timestamp timestamp to set
 * @return true on success, else false
 */
bool stickerdb_inc_play_count(struct t_stickerdb_state *stickerdb, const char *uri, time_t timestamp) {
    return stickerdb_inc_set(stickerdb, STICKER_TYPE_SONG, uri, STICKER_PLAY_COUNT, STICKER_LAST_PLAYED, timestamp);
}

/**
 * Sets the played status stickers for a song
 * @param stickerdb pointer to the stickerdb state
 * @param uri sticker uri
 * @return bool true on success, else false
 */
bool stickerdb_set_played(struct t_stickerdb_state *stickerdb, const char *uri) {
    if (stickerdb_connect(stickerdb) == false) {
        return false;
    }
    assert_stickerdb_command_mode(stickerdb);

    time_t duration = 0;
    if (mpd_send_list_meta(stickerdb->conn, uri)) {
        struct mpd_song *song;
        if ((song = mpd_recv_song(stickerdb->conn)) != NULL) {
            duration = mpd_song_get_duration(song);
            mpd_song_free(song);
        }
    }
    if (stickerdb_check_error_and_recover(stickerdb, "mpd_send_list_meta") == false) {
        stickerdb_enter_idle(stickerdb);
        return false;
    }

    time_t now = time(NULL);
    bool rc = set_sticker_int64(stickerdb, STICKER_TYPE_SONG, uri, sticker_name_lookup(STICKER_LAST_PLAYED), (int64_t)now) &&
        inc_sticker(stickerdb, STICKER_TYPE_SONG, uri, sticker_name_lookup(STICKER_PLAY_COUNT), 1) &&
        set_sticker_int64(stickerdb, STICKER_TYPE_SONG, uri, sticker_name_lookup(STICKER_ELAPSED), (int64_t)duration);

    stickerdb_enter_idle(stickerdb);
    return rc;
}

/**
 * Removes the played status stickers for a song
 * @param stickerdb pointer to the stickerdb state
 * @param uri sticker uri
 * @return bool true on success, else false
 */
bool stickerdb_reset_played(struct t_stickerdb_state *stickerdb, const char *uri) {
    if (stickerdb_connect(stickerdb) == false) {
        return false;
    }
    assert_stickerdb_command_mode(stickerdb);
    enum mympd_sticker_names names[] = {
        STICKER_PLAY_COUNT,
        STICKER_SKIP_COUNT,
        STICKER_LAST_PLAYED,
        STICKER_LAST_SKIPPED,
        STICKER_ELAPSED,
        STICKER_UNKNOWN,  // Must be the last
    };
    bool rc = true;
    for (unsigned i = 0; i < STICKER_COUNT; i++) {
        if (names[i] == STICKER_UNKNOWN) {
            break;
        }
        if (remove_sticker(stickerdb, STICKER_TYPE_SONG, uri, sticker_name_lookup(names[i])) == false) {
            rc = false;
        }
    }
    bool idle_rc = stickerdb_enter_idle(stickerdb);
    return rc && idle_rc;
}

/**
 * Increments the myMPD skip count and sets the last skipped time
 * @param stickerdb pointer to the stickerdb state
 * @param uri sticker uri
 * @return true on success, else false
 */
bool stickerdb_inc_skip_count(struct t_stickerdb_state *stickerdb, const char *uri) {
    time_t timestamp = time(NULL);
    return stickerdb_inc_set(stickerdb, STICKER_TYPE_SONG, uri, STICKER_SKIP_COUNT, STICKER_LAST_SKIPPED, timestamp);
}

/**
 * Sets the myMPD like sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param value 0 = hate, 1 = neutral, 2 = like
 * @return true on success, else false
 */
bool stickerdb_set_like(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, enum sticker_like value) {
    if (value < STICKER_LIKE_MIN || value > STICKER_LIKE_MAX) {
        return false;
    }
    return stickerdb_set_int64(stickerdb, type, uri, sticker_name_lookup(STICKER_LIKE), (int64_t)value);
}

/**
 * Sets the myMPD rating sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param value 0 - 10 stars
 * @return true on success, else false
 */
bool stickerdb_set_rating(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, int value) {
    if (value < STICKER_RATING_MIN || value > STICKER_RATING_MAX) {
        return false;
    }
    return stickerdb_set_int64(stickerdb, type, uri, sticker_name_lookup(STICKER_RATING), (int64_t)value);
}

/**
 * Removes a sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @return bool true on success, else false
 */
bool stickerdb_remove(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name) {
    if (is_streamuri(uri) == true) {
        return true;
    }
    if (stickerdb_connect(stickerdb) == false) {
        return false;
    }
    bool rc = remove_sticker(stickerdb, type, uri, name);
    stickerdb_enter_idle(stickerdb);
    return rc;
}

/**
 * Checks if stickers should be fetched
 * @param featSticker Flag indicating enabled sticker support
 * @param stickers Pointer to t_stickers struct
 * @return bool true if stickers should be fetched, else false
 */
bool stickerdb_check_get_sticker(bool featSticker, const struct t_stickers *stickers) {
    if (featSticker == false ||
        (stickers->len == 0 && stickers->user_defined == false))
    {
        return false;
    }
    return true;
}
