/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD queue API for playlists
 */

#include "src/mympd_api/queue/playlists.h"

#include "src/lib/log.h"
#include "src/lib/sds/sds_array.h"
#include "src/lib/utility.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/queue.h"
#include "src/mympd_client/shortcuts.h"

#include <limits.h>

/**
 * Inserts a playlist range into the queue
 * @param partition_state pointer to partition state
 * @param plist playlist to insert
 * @param to position to insert
 * @param whence how to interpret the to parameter
 * @param start start of the range (including)
 * @param end end of the range (excluded)
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_insert_plist_range(struct t_partition_state *partition_state, sds plist,
        unsigned to, unsigned whence, unsigned start, int end, sds *error) {
    plist = resolv_mympd_uri(plist, partition_state->mpd_state->mpd_host, partition_state->config, false);
    unsigned end_uint = end == -1
        ? UINT_MAX
        : (unsigned)end;
    if (to == UINT_MAX) {
        mpd_send_load_range(partition_state->conn, plist, start, end_uint);
    }
    else {
        mpd_send_load_range_to(partition_state->conn, plist, start, end_uint, to, whence);
    }
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_load_range_to");
}

/**
 * Appends a playlist range to the queue
 * @param partition_state pointer to partition state
 * @param plist playlist to append
 * @param start start of the range (including)
 * @param end end of the range (excluded)
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_append_plist_range(struct t_partition_state *partition_state, sds plist,
        unsigned start, int end, sds *error)
{
    return mympd_api_queue_insert_plist_range(partition_state, plist, UINT_MAX, MPD_POSITION_ABSOLUTE, start, end, error);
}

/**
 * Replaces the queue with a playlist range
 * @param partition_state pointer to partition state
 * @param plist playlist to add
 * @param start start of the range (including)
 * @param end end of the range (excluded)
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_replace_plist_range(struct t_partition_state *partition_state, sds plist,
        unsigned start, int end, sds *error)
{
    return mympd_client_queue_clear(partition_state, error) &&
        mympd_api_queue_append_plist_range(partition_state, plist, start, end, error);
}

/**
 * Insert playlists into the queue
 * @param partition_state pointer to partition state
 * @param plists playlists to insert
 * @param to position to insert
 * @param whence how to interpret the to parameter
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_insert_plists(struct t_partition_state *partition_state, struct t_sds_array *plists, unsigned to, unsigned whence, sds *error) {
    if (plists->length == 0) {
        *error = sdscat(*error, "No playlists provided");
        return false;
    }
    if (mpd_command_list_begin(partition_state->conn, false)) {
        // Repeated inserts at a fixed position prepend each group; reverse those requests to preserve input order.
        // Inserting before the current song uses a moving anchor, so forward order is preserved there.
        bool reverse = to != UINT_MAX && whence != MPD_POSITION_BEFORE_CURRENT;
        for (unsigned n = 0; n < plists->length; n++) {
            unsigned i = reverse ? plists->length - n - 1 : n;
            plists->items[i] = resolv_mympd_uri(plists->items[i], partition_state->mpd_state->mpd_host, partition_state->config, false);
            bool rc = to == UINT_MAX
                ? mpd_send_load(partition_state->conn, plists->items[i])
                : mpd_send_load_range_to(partition_state->conn, plists->items[i], 0, UINT_MAX, to, whence);
            if (rc == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_load_range_to");
                break;
            }
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_load_range_to");
}

/**
 * Appends playlists to the queue
 * @param partition_state pointer to partition state
 * @param plists playlists to append
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_append_plists(struct t_partition_state *partition_state, struct t_sds_array *plists, sds *error) {
    return mympd_api_queue_insert_plists(partition_state, plists, UINT_MAX, MPD_POSITION_ABSOLUTE, error);
}

/**
 * Replaces the queue with playlists
 * @param partition_state pointer to partition state
 * @param plists playlists to add
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_replace_plists(struct t_partition_state *partition_state, struct t_sds_array *plists, sds *error) {
    return mympd_client_queue_clear(partition_state, error) &&
        mympd_api_queue_append_plists(partition_state, plists, error);
}
