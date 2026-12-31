/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD sticker functions
 */

#include "compile_time.h"
#include "src/mympd_client/stickerdb/connection.h"

#include "src/config/stickerdb_state.h"
#include "src/lib/api/notify.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"
#include "src/mympd_api/requests.h"
#include "src/mympd_client/stickerdb/errorhandler.h"
#include "src/mympd_client/stickerdb/internal.h"

#ifdef MYMPD_DEBUG
#include <assert.h>
#endif
#include <inttypes.h>
#include <limits.h>
#include <poll.h>
#include <string.h>

// Private definitions

static bool get_sticker_types(struct t_stickerdb_state *stickerdb);
static bool stickerdb_connect_mpd(struct t_stickerdb_state *stickerdb);
static bool check_sticker_support(struct t_stickerdb_state *stickerdb, bool *supported);

// Public functions

/**
 * This function connects to mpd sticker instance on demand
 * or exits the idle mode
 * @param stickerdb pointer to the stickerdb state
 * @return true on success, else false
 */
bool stickerdb_connect(struct t_stickerdb_state *stickerdb) {
#ifdef MYMPD_DEBUG
    assert(stickerdb->conn_state != MPD_CONNECTED || stickerdb->conn != NULL);
    assert(stickerdb->conn_state != MPD_DISCONNECTED || stickerdb->conn == NULL);
    // MPD_FAILURE may be set to defer disconnect until this next stickerdb call.
    assert(stickerdb->in_idle == false ||
        (stickerdb->conn != NULL &&
         (stickerdb->conn_state == MPD_CONNECTED || stickerdb->conn_state == MPD_FAILURE)));
#endif
    if (stickerdb->config->stickers == false) {
        MYMPD_LOG_WARN("stickerdb", "Stickers are disabled by config");
        return false;
    }
    if (stickerdb->conn_state == MPD_FAILURE) {
        MYMPD_LOG_DEBUG("stickerdb", "Disconnecting from MPD");
        stickerdb_disconnect(stickerdb);
    }
    if (stickerdb->conn_state == MPD_CONNECTED) {
        // already connected
        MYMPD_LOG_DEBUG("stickerdb", "Connected, leaving idle mode");
#ifdef MYMPD_DEBUG
        assert(stickerdb->in_idle == true);
        if (stickerdb->in_idle == true && stickerdb_exit_idle(stickerdb) == true) {
#else
        if (stickerdb_exit_idle(stickerdb) == true) {
#endif
            return true;
        }
        // stickerdb connection broken
        stickerdb_disconnect(stickerdb);
    }
    // try to connect
    MYMPD_LOG_INFO(stickerdb->name, "Creating mpd connection for %s", stickerdb->name);
    if (stickerdb_connect_mpd(stickerdb) == false) {
        MYMPD_LOG_DEBUG("stickerdb", "Connecting to MPD");
        stickerdb_disconnect(stickerdb);
        return false;
    }
    // check version
    if (mpd_connection_cmp_server_version(stickerdb->conn, MPD_VERSION_MIN_MAJOR, MPD_VERSION_MIN_MINOR, MPD_VERSION_MIN_PATCH) < 0) {
        MYMPD_LOG_DEBUG("stickerdb", "Checking version");
        MYMPD_LOG_EMERG(stickerdb->name, MPD_TOO_OLD_MSG);
        send_jsonrpc_notify(JSONRPC_FACILITY_MPD, JSONRPC_SEVERITY_CRIT, MPD_PARTITION_ALL, "MPD version is too old");
        stickerdb_disconnect(stickerdb);
        mympd_api_request_sticker_features(false, false);
        return false;
    }
    // check for sticker support
    bool stickers_supported;
    if (check_sticker_support(stickerdb, &stickers_supported) == false) {
        stickerdb_disconnect(stickerdb);
        return false;
    }
    stickerdb->mpd_state->feat.stickers = stickers_supported;
    if (stickers_supported == false) {
        MYMPD_LOG_WARN("stickerdb", "MPD does not support stickers");
        stickerdb_disconnect(stickerdb);
        send_jsonrpc_notify(JSONRPC_FACILITY_MPD, JSONRPC_SEVERITY_CRIT, MPD_PARTITION_ALL, "MPD does not support stickers");
        mympd_api_request_sticker_features(false, false);
        return false;
    }
    if (mpd_connection_cmp_server_version(stickerdb->conn, 0, 24, 0) >= 0) {
        MYMPD_LOG_INFO(stickerdb->name, "Enabling advanced sticker commands");
        stickerdb->mpd_state->feat.advsticker = true;
    }
    else {
        MYMPD_LOG_INFO(stickerdb->name, "Disabling advanced sticker commands");
        stickerdb->mpd_state->feat.advsticker = false;
    }
    if (get_sticker_types(stickerdb) == false) {
        stickerdb_disconnect(stickerdb);
        return false;
    }
    mympd_api_request_sticker_features(stickerdb->mpd_state->feat.stickers,
        stickerdb->mpd_state->feat.advsticker);
    *stickerdb->repopulate_pfds = true;
    MYMPD_LOG_DEBUG("stickerdb", "MPD connected and waiting for commands");
    return true;
}

/**
 * Disconnects from MPD
 * @param stickerdb pointer to stickerdb state
 */
void stickerdb_disconnect(struct t_stickerdb_state *stickerdb) {
    if (stickerdb->conn != NULL) {
        MYMPD_LOG_INFO(stickerdb->name, "Disconnecting from mpd");
        mpd_connection_free(stickerdb->conn);
    }
    stickerdb->conn = NULL;
    stickerdb->conn_state = MPD_DISCONNECTED;
#ifdef MYMPD_DEBUG
    stickerdb->in_idle = false;
    assert(stickerdb->conn == NULL);
    assert(stickerdb->conn_state == MPD_DISCONNECTED);
    assert(stickerdb->in_idle == false);
#endif
    *stickerdb->repopulate_pfds = true;
}

/**
 * Discards waiting idle events for the stickerdb connection.
 * This prevents the connection to timeout.
 * @param stickerdb pointer to the stickerdb state
 * @return true on success, else false
 */
bool stickerdb_idle(struct t_stickerdb_state *stickerdb) {
    MYMPD_LOG_DEBUG("stickerdb", "Discarding idle events");
    mympd_api_request_trigger_event_emit(TRIGGER_MPD_STICKER, MPD_PARTITION_DEFAULT, NULL, 0);
    if (stickerdb_exit_idle(stickerdb) == false) {
        stickerdb_disconnect(stickerdb);
        return false;
    }
    return stickerdb_enter_idle(stickerdb);
}

/**
 * Enters the idle mode
 * @param stickerdb pointer to the stickerdb state
 * @return true on success, else false
 */
bool stickerdb_enter_idle(struct t_stickerdb_state *stickerdb) {
    MYMPD_LOG_DEBUG("stickerdb", "Entering idle mode");
    if (stickerdb->conn == NULL || stickerdb->conn_state != MPD_CONNECTED) {
#ifdef MYMPD_DEBUG
        assert(stickerdb->in_idle == false);
#endif
        stickerdb_disconnect(stickerdb);
        return false;
    }
#ifdef MYMPD_DEBUG
    assert(stickerdb->in_idle == false);
    if (stickerdb->in_idle == true) {
        stickerdb_disconnect(stickerdb);
        return false;
    }
#endif
    assert_stickerdb_command_mode(stickerdb);
    // the idle events are discarded in the mympd api loop
    if (mpd_send_idle_mask(stickerdb->conn, MPD_IDLE_STICKER) == false) {
        MYMPD_LOG_ERROR("stickerdb", "Error entering idle mode: %s", mpd_connection_get_error_message(stickerdb->conn));
        stickerdb_disconnect(stickerdb);
        return false;
    }
#ifdef MYMPD_DEBUG
    stickerdb->in_idle = true;
    assert(stickerdb->conn != NULL);
    assert(stickerdb->conn_state == MPD_CONNECTED);
    assert(stickerdb->in_idle == true);
#endif
    return true;
}

/**
 * Exits the idle mode, ignoring all idle events
 * @param stickerdb pointer to the stickerdb state
 * @return true on success, else false
 */
bool stickerdb_exit_idle(struct t_stickerdb_state *stickerdb) {
    MYMPD_LOG_DEBUG("stickerdb", "Exiting idle mode");
    if (stickerdb->conn == NULL || stickerdb->conn_state != MPD_CONNECTED) {
#ifdef MYMPD_DEBUG
        assert(stickerdb->in_idle == false);
#endif
        return false;
    }
#ifdef MYMPD_DEBUG
    assert(stickerdb->in_idle == true);
    if (stickerdb->in_idle == false) {
        MYMPD_LOG_ERROR("stickerdb", "Cannot exit idle mode: idle command is not pending");
        stickerdb->conn_state = MPD_FAILURE;
        return false;
    }
#endif
    if (mpd_send_noidle(stickerdb->conn) == false) {
        MYMPD_LOG_ERROR("stickerdb", "Error exiting idle mode: %s", mpd_connection_get_error_message(stickerdb->conn));
#ifdef MYMPD_DEBUG
        stickerdb->in_idle = false;
#endif
        stickerdb->conn_state = MPD_FAILURE;
        return false;
    }
#ifdef MYMPD_DEBUG
    stickerdb->in_idle = false;
#endif
    if (stickerdb_check_error_and_recover(stickerdb, "mpd_send_noidle") == false) {
        stickerdb->conn_state = MPD_FAILURE;
        return false;
    }
    assert_stickerdb_command_mode(stickerdb);
    return true;
}

// Private functions

/**
 * Populates the sticker_types list
 * @param stickerdb pointer to the stickerdb state
 * @return true on success, else false
 */
static bool get_sticker_types(struct t_stickerdb_state *stickerdb) {
    assert_stickerdb_command_mode(stickerdb);
    list_clear(&stickerdb->mpd_state->sticker_types);
    if (stickerdb->mpd_state->feat.advsticker == false) {
        list_push(&stickerdb->mpd_state->sticker_types, "song", 0, NULL, NULL);
        return true;
    }
    struct mpd_pair *pair;
    if (mpd_send_stickertypes(stickerdb->conn)) {
        while ((pair = mpd_recv_pair(stickerdb->conn)) != NULL) {
            list_push(&stickerdb->mpd_state->sticker_types, pair->value, 0, NULL, NULL);
            mpd_return_pair(stickerdb->conn, pair);
        }
    }
    return stickerdb_check_error_and_recover(stickerdb, "mpd_send_stickertypes");
}

/**
 * Creates the connection to MPD
 * @param stickerdb pointer to the stickerdb state
 * @return true on success, else false
 */
static bool stickerdb_connect_mpd(struct t_stickerdb_state *stickerdb) {
#ifdef MYMPD_DEBUG
    stickerdb->in_idle = false;
#endif
    if (stickerdb->mpd_state->mpd_host[0] == '/') {
        MYMPD_LOG_NOTICE(stickerdb->name, "Connecting to socket \"%s\"", stickerdb->mpd_state->mpd_host);
    }
    else {
        MYMPD_LOG_NOTICE(stickerdb->name, "Connecting to \"%s:%d\"", stickerdb->mpd_state->mpd_host, stickerdb->mpd_state->mpd_port);
    }
    stickerdb->conn = mpd_connection_new(stickerdb->mpd_state->mpd_host, stickerdb->mpd_state->mpd_port, stickerdb->mpd_state->mpd_timeout);
    if (stickerdb->conn == NULL) {
        MYMPD_LOG_ERROR(stickerdb->name, "Connection failed: out-of-memory");
        stickerdb->conn_state = MPD_FAILURE;
        sds buffer = jsonrpc_event(sdsempty(), JSONRPC_EVENT_MPD_DISCONNECTED);
        ws_notify(buffer, MPD_PARTITION_ALL);
        FREE_SDS(buffer);
        return false;
    }
    if (mpd_connection_get_error(stickerdb->conn) != MPD_ERROR_SUCCESS) {
        MYMPD_LOG_ERROR(stickerdb->name, "Connection: %s", mpd_connection_get_error_message(stickerdb->conn));
        sds buffer = jsonrpc_notify_phrase(sdsempty(), JSONRPC_FACILITY_MPD,
            JSONRPC_SEVERITY_ERROR, "MPD connection error: %{error}", 2,
            "error", mpd_connection_get_error_message(stickerdb->conn));
        ws_notify(buffer, MPD_PARTITION_ALL);
        FREE_SDS(buffer);
        mpd_connection_free(stickerdb->conn);
        stickerdb->conn = NULL;
        stickerdb->conn_state = MPD_FAILURE;
        return false;
    }
    if (sdslen(stickerdb->mpd_state->mpd_pass) > 0) {
        MYMPD_LOG_DEBUG(stickerdb->name, "Password set, authenticating to MPD");
        if (mpd_run_password(stickerdb->conn, stickerdb->mpd_state->mpd_pass) == false) {
            MYMPD_LOG_ERROR(stickerdb->name, "MPD connection: %s", mpd_connection_get_error_message(stickerdb->conn));
            stickerdb->conn_state = MPD_FAILURE;
            sds buffer = jsonrpc_notify_phrase(sdsempty(), JSONRPC_FACILITY_MPD,
                JSONRPC_SEVERITY_ERROR, "MPD connection error: %{error}", 2,
                "error", mpd_connection_get_error_message(stickerdb->conn));
            ws_notify(buffer, MPD_PARTITION_ALL);
            FREE_SDS(buffer);
            return false;
        }
        MYMPD_LOG_INFO(stickerdb->name, "Successfully authenticated to MPD");
    }
    else {
        MYMPD_LOG_DEBUG(stickerdb->name, "No password set");
    }

    MYMPD_LOG_NOTICE(stickerdb->name, "Connected to MPD");
    stickerdb->conn_state = MPD_CONNECTED;
#ifdef MYMPD_DEBUG
    stickerdb->in_idle = false;
#endif
    assert_stickerdb_command_mode(stickerdb);
    return true;
}

/**
 * Check for sticker support
 * @param stickerdb pointer to the stickerdb state
 * @param supported output whether stickers are supported
 * @return true if the support check succeeded, else false
 */
static bool check_sticker_support(struct t_stickerdb_state *stickerdb, bool *supported) {
    assert_stickerdb_command_mode(stickerdb);
    *supported = false;
    if (mpd_send_allowed_commands(stickerdb->conn) == false) {
        if (stickerdb_check_error_and_recover(stickerdb, "mpd_send_allowed_commands") == true) {
            MYMPD_LOG_ERROR(stickerdb->name, "Failed to send mpd_send_allowed_commands");
        }
        return false;
    }
    struct mpd_pair *pair;
    while ((pair = mpd_recv_command_pair(stickerdb->conn)) != NULL) {
        if (strcmp(pair->value, "sticker") == 0) {
            mpd_return_pair(stickerdb->conn, pair);
            *supported = true;
            break;
        }
        mpd_return_pair(stickerdb->conn, pair);
    }
    return stickerdb_check_error_and_recover(stickerdb, "mpd_send_allowed_commands");
}
