/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD sticker functions
 */

#include "src/mympd_client/stickerdb/errorhandler.h"

#include "src/config/stickerdb_state.h"
#include "src/lib/log.h"
#include "src/mympd_client/stickerdb/internal.h"

#ifdef MYMPD_DEBUG
    #include <assert.h>
#endif
#include <inttypes.h>
#include <limits.h>
#include <poll.h>
#include <string.h>

/**
 * Calls mpd_response_finish and checks for an mpd error and tries to recover.
 * @param stickerdb pointer to the stickerdb state
 * @param command command to check for the error
 * @return true on success, else false
 */
bool stickerdb_check_error_and_recover(struct t_stickerdb_state *stickerdb, const char *command) {
    if (stickerdb->conn == NULL) {
        stickerdb->conn_state = MPD_FAILURE;
#ifdef MYMPD_DEBUG
        stickerdb->in_idle = false;
#endif
        return false;
    }
    assert_stickerdb_command_mode(stickerdb);
    if (mpd_response_finish(stickerdb->conn) == true) {
        return true;
    }
    enum mpd_error error = mpd_connection_get_error(stickerdb->conn);
    const char *error_msg = mpd_connection_get_error_message(stickerdb->conn);
    if (error == MPD_ERROR_SERVER) {
        enum mpd_server_error server_error = mpd_connection_get_server_error(stickerdb->conn);
        MYMPD_LOG_ERROR(stickerdb->name, "MPD error for command %s: %s (%d, %d)", command, error_msg , error, server_error);
    }
    else {
        MYMPD_LOG_ERROR(stickerdb->name, "MPD error for command %s: %s (%d)", command, error_msg , error);
    }
    //try to recover from error
    if (mpd_connection_clear_error(stickerdb->conn) == false ||
        mpd_response_finish(stickerdb->conn) == false)
    {
        MYMPD_LOG_ERROR(stickerdb->name, "Unrecoverable MPD error");
        stickerdb->conn_state = MPD_FAILURE;
#ifdef MYMPD_DEBUG
        stickerdb->in_idle = false;
#endif
    }
    else {
        MYMPD_LOG_WARN(stickerdb->name, "Recovered from MPD error");
    }
    return false;
}
