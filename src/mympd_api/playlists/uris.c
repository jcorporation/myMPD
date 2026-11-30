/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlists API for uris
 */

#include "src/mympd_api/playlists/uris.h"

#include "src/lib/log.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep
#include "src/lib/sds/sds_array.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/playlists.h"
#include "src/mympd_client/shortcuts.h"

#include <limits.h>

/**
 * Inserts uris at defined position to the stored playlist
 * @param partition_state pointer to partition state
 * @param plist stored playlist name
 * @param to position to insert after
 * @param uris list of positions to remove
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_insert(struct t_partition_state *partition_state, sds plist, struct t_sds_array *uris, unsigned to, sds *error) {
    if (uris->length == 0) {
        *error = sdscat(*error, "No uris provided");
        return false;
    }
    if (mpd_command_list_begin(partition_state->conn, false)) {
        for (unsigned i = 0; i < uris->length; i++) {
            bool rc = to == UINT_MAX
                ? mpd_send_playlist_add(partition_state->conn, plist, uris->items[i])
                : mpd_send_playlist_add_to(partition_state->conn, plist, uris->items[i], to);
            if (rc == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_playlist_add_to");
                break;
            }
            if (to != UINT_MAX) {
                to++;
            }
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_playlist_add_to");
}

/**
 * Appends uris to the stored playlist
 * @param partition_state pointer to partition state
 * @param plist stored playlist name
 * @param uris list of positions to remove
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_append(struct t_partition_state *partition_state, sds plist, struct t_sds_array *uris, sds *error) {
    return mympd_api_playlist_content_insert(partition_state, plist, uris, UINT_MAX, error);
}

/**
 * Replaces the stored playlist with uris
 * @param partition_state pointer to partition state
 * @param plist stored playlist name
 * @param uris list of positions to remove
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_replace(struct t_partition_state *partition_state, sds plist, struct t_sds_array *uris, sds *error) {
    return mympd_client_playlist_clear(partition_state, plist, error) &&
        mympd_api_playlist_content_append(partition_state, plist, uris, error);
}
