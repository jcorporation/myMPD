/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD sticker functions
 */

#include "compile_time.h"
#include "src/mympd_client/stickerdb/internal.h"

#include "src/lib/log.h"
#include "src/lib/number/convert.h"
#include "src/lib/sds/sds_extras.h"
#include "src/mympd_client/stickerdb/errorhandler.h"

#include <string.h>

#ifdef MYMPD_DEBUG
    #include "src/lib/mpdclient.h"  // IWYU pragma: keep
    #include <assert.h>

    void assert_stickerdb_command_mode(const struct t_stickerdb_state *stickerdb) {
        assert(stickerdb->conn != NULL);
        assert(stickerdb->conn_state == MPD_CONNECTED);
        assert(stickerdb->in_idle == false);
        (void)stickerdb;
    }
#endif

/**
 * Adds a mpd sticker search value constraint if value is not NULL
 * @param stickerdb pointer to the stickerdb state
 * @param op compare operator
 * @param value sticker value to search
 * @return true on success, else false
 */
bool sticker_search_add_value_constraint(struct t_stickerdb_state *stickerdb, enum mpd_sticker_operator op, const char *value) {
    if (value != NULL) {
        return mpd_sticker_search_add_value_constraint(stickerdb->conn, op, value);
    }
    return true;
}

/**
 * Adds a mpd sticker sort definition, if supported by MPD
 * @param stickerdb pointer to the stickerdb state
 * @param sort mpd sticker sort type
 * @param desc sort descending?
 * @return true on success, else false
 */
bool sticker_search_add_sort(struct t_stickerdb_state *stickerdb, enum mpd_sticker_sort sort, bool desc) {
    if (stickerdb->mpd_state->feat.advsticker == true &&
        sort != MPD_STICKER_SORT_UNKNOWN)
    {
        return mpd_sticker_search_add_sort(stickerdb->conn, sort, desc);
    }
    return true;
}

/**
 * Adds a mpd sticker window definition, if supported by MPD
 * @param stickerdb pointer to the stickerdb state
 * @param start window start (including)
 * @param end window end (excluding)
 * @return true on success, else false
 */
bool sticker_search_add_window(struct t_stickerdb_state *stickerdb, unsigned start, unsigned end) {
    if (stickerdb->mpd_state->feat.advsticker == true) {
        return mpd_sticker_search_add_window(stickerdb->conn, start, end);
    }
    return true;
}

/**
 * Initializes the sticker struct and gets all stickers.
 * You must manage the idle state manually.
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param sticker pointer to t_sticker struct to populate
 * @param user_defined get user defines stickers?
 * @return the initialized and populated sticker struct, or NULL if the read fails
 */
struct t_sticker *get_sticker_all(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type,
        const char *uri, struct t_sticker *sticker, bool user_defined)
{
    struct mpd_pair *pair;
    if (stickerdb->conn == NULL || stickerdb->conn_state != MPD_CONNECTED) {
        return NULL;
    }
    assert_stickerdb_command_mode(stickerdb);
    const char *type_name = mympd_sticker_type_name_lookup(type);
    if (type_name == NULL) {
        return NULL;
    }
    sticker_struct_init(sticker);
    bool send_success = mpd_send_sticker_list(stickerdb->conn, type_name, uri);
    if (send_success == true) {
        while ((pair = mpd_recv_sticker(stickerdb->conn)) != NULL) {
            enum mympd_sticker_names sticker_name = sticker_name_parse(pair->name);
            if (sticker_name != STICKER_UNKNOWN) {
                int num;
                enum str2int_errno rc = str2int(&num, pair->value);
                if (rc == STR2INT_SUCCESS) {
                    sticker->mympd[sticker_name] = num;
                }
                else {
                    MYMPD_LOG_WARN(stickerdb->name, "Invalid value \"%s\" for sticker \"%s\"", pair->value, pair->name);
                    sticker->mympd[sticker_name] = 0;
                }
            }
            else if (user_defined == true) {
                list_push(&sticker->user, pair->name, 0, pair->value, NULL);
            }
            mpd_return_sticker(stickerdb->conn, pair);
        }
    }
    bool response_success = stickerdb_check_error_and_recover(stickerdb, "mpd_send_sticker_list");
    if (send_success == false || response_success == false) {
        sticker_struct_clear(sticker);
        return NULL;
    }
    return sticker;
}

/**
 * Gets a string value from sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @return string on success, or NULL if the read fails
 */
sds get_sticker_value(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name) {
    if (stickerdb->conn == NULL || stickerdb->conn_state != MPD_CONNECTED) {
        return NULL;
    }
    assert_stickerdb_command_mode(stickerdb);
    const char *type_name = mympd_sticker_type_name_lookup(type);
    if (type_name == NULL) {
        return NULL;
    }
    sds value = sdsempty();
    bool send_success = mpd_send_sticker_list(stickerdb->conn, type_name, uri);
    if (send_success == true) {
        struct mpd_pair *pair;
        while ((pair = mpd_recv_sticker(stickerdb->conn)) != NULL) {
            if (strcmp(pair->name, name) == 0) {
                value = sdscat(value, pair->value);
            }
            mpd_return_sticker(stickerdb->conn, pair);
        }
    }
    bool response_success = stickerdb_check_error_and_recover(stickerdb, "mpd_send_sticker_list");
    if (send_success == false || response_success == false) {
        FREE_SDS(value);
        return NULL;
    }
    return value;
}

/**
 * Gets an int64t value from sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @param value pointer to the output value
 * @return true on success, else false
 */
bool get_sticker_int64(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, int64_t *value) {
    struct mpd_pair *pair;
    int64_t parsed_value = 0;
    if (stickerdb->conn == NULL || stickerdb->conn_state != MPD_CONNECTED) {
        return false;
    }
    assert_stickerdb_command_mode(stickerdb);
    const char *type_name = mympd_sticker_type_name_lookup(type);
    if (type_name == NULL) {
        return false;
    }
    bool send_success = mpd_send_sticker_list(stickerdb->conn, type_name, uri);
    bool parse_success = true;
    if (send_success) {
        while ((pair = mpd_recv_sticker(stickerdb->conn)) != NULL) {
            if (strcmp(pair->name, name) == 0 &&
                str2int64(&parsed_value, pair->value) != STR2INT_SUCCESS)
            {
                MYMPD_LOG_WARN(stickerdb->name, "Invalid value \"%s\" for sticker \"%s\"", pair->value, name);
                parse_success = false;
            }
            mpd_return_sticker(stickerdb->conn, pair);
        }
    }
    bool response_success = stickerdb_check_error_and_recover(stickerdb, "mpd_send_sticker_list");
    if (send_success == false || response_success == false || parse_success == false) {
        return false;
    }
    *value = parsed_value;
    return true;
}

/**
 * Sets a sticker string value
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @param value string to set
 * @return true on success, else false
 */
bool set_sticker_value(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, const char *value) {
    if (stickerdb->conn == NULL || stickerdb->conn_state != MPD_CONNECTED) {
        return false;
    }
    assert_stickerdb_command_mode(stickerdb);
    const char *type_name = mympd_sticker_type_name_lookup(type);
    if (type_name == NULL) {
        return false;
    }
    MYMPD_LOG_INFO(stickerdb->name, "Setting sticker %s: \"%s\" -> %s: %s", type_name, uri, name, value);
    mpd_run_sticker_set(stickerdb->conn, type_name, uri, name, value);
    return stickerdb_check_error_and_recover(stickerdb, "mpd_run_sticker_set");
}

/**
 * Sets an int64_t sticker value
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @param value number to set
 * @return true on success, else false
 */
bool set_sticker_int64(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, int64_t value) {
    sds value_str = sdsfromlonglong((long long)value);
    if (stickerdb->config->stickers_pad_int == true &&
        stickerdb->mpd_state->feat.advsticker == false)
    {
        sds pad_str = sdsempty();
        size_t value_len = sdslen(value_str);
        if (value_len < PADDING_LENGTH) {
            for (size_t i = 0, j = PADDING_LENGTH - value_len; i < j; i++) {
                pad_str = sds_catchar(pad_str, '0');
            }
        }
        pad_str = sdscatsds(pad_str, value_str);
        FREE_SDS(value_str);
        value_str = pad_str;
    }
    bool rc = set_sticker_value(stickerdb, type, uri, name, value_str);
    FREE_SDS(value_str);
    return rc;
}

/**
 * Decrements a sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @param value valute to decrement
 * @return true on success, else false
 */
bool dec_sticker(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, unsigned value) {
    if (stickerdb->conn == NULL || stickerdb->conn_state != MPD_CONNECTED) {
        return false;
    }
    assert_stickerdb_command_mode(stickerdb);
    if (stickerdb->mpd_state->feat.advsticker == true) {
        const char *type_name = mympd_sticker_type_name_lookup(type);
        if (type_name == NULL) {
            return false;
        }
        mpd_run_sticker_dec(stickerdb->conn, type_name, uri, name, value);
        return stickerdb_check_error_and_recover(stickerdb, "mpd_run_sticker_dec");
    }
    // MPD < 0.24
    int64_t cur_value;
    if (get_sticker_int64(stickerdb, type, uri, name, &cur_value) == false) {
        return false;
    }
    if (INT64_MIN + value > cur_value) {
        MYMPD_LOG_ERROR(stickerdb->name, "Decrementing sticker would underflow: %" PRId64 " - %u", cur_value, value);
        return set_sticker_int64(stickerdb, type, uri, name, INT64_MIN);
    }
    int64_t new_value = cur_value - value;
    return set_sticker_int64(stickerdb, type, uri, name, new_value);
}

/**
 * Increments a sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @param value valute to increment
 * @return true on success, else false
 */
bool inc_sticker(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, unsigned value) {
    if (stickerdb->conn == NULL || stickerdb->conn_state != MPD_CONNECTED) {
        return false;
    }
    assert_stickerdb_command_mode(stickerdb);
    if (stickerdb->mpd_state->feat.advsticker == true) {
        const char *type_name = mympd_sticker_type_name_lookup(type);
        if (type_name == NULL) {
            return false;
        }
        mpd_run_sticker_inc(stickerdb->conn, type_name, uri, name, value);
        return stickerdb_check_error_and_recover(stickerdb, "mpd_run_sticker_inc");
    }
    // MPD < 0.24
    int64_t cur_value;
    if (get_sticker_int64(stickerdb, type, uri, name, &cur_value) == false) {
        return false;
    }
    if (cur_value > INT64_MAX - value) {
        MYMPD_LOG_ERROR(stickerdb->name, "Incrementing sticker would overflow: %" PRId64 " + %u", cur_value, value);
        return set_sticker_int64(stickerdb, type, uri, name, INT64_MAX);
    }
    int64_t new_value = cur_value + value;
    return set_sticker_int64(stickerdb, type, uri, name, new_value);
}

/**
 * Removes a sticker
 * @param stickerdb pointer to the stickerdb state
 * @param type MPD sticker type
 * @param uri sticker uri
 * @param name sticker name
 * @return true on success, else false
 */
bool remove_sticker(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name) {
    if (stickerdb->conn == NULL || stickerdb->conn_state != MPD_CONNECTED) {
        return false;
    }
    assert_stickerdb_command_mode(stickerdb);
    const char *type_name = mympd_sticker_type_name_lookup(type);
    if (type_name == NULL) {
        return false;
    }
    MYMPD_LOG_INFO(stickerdb->name, "Removing sticker: \"%s\" -> %s", uri, name);
    mpd_run_sticker_delete(stickerdb->conn, type_name, uri, name);
    // Deleting a sticker that does not exist is not an error
    if (mpd_connection_get_error(stickerdb->conn) == MPD_ERROR_SERVER &&
        mpd_connection_get_server_error(stickerdb->conn) == MPD_SERVER_ERROR_NO_EXIST)
    {
        mpd_connection_clear_error(stickerdb->conn);
    }
    return stickerdb_check_error_and_recover(stickerdb, "mpd_run_sticker_delete");
}
