/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlists API for searches
 */

#include "src/mympd_api/playlists/search.h"

#include "src/mympd_client/playlists.h"
#include "src/mympd_client/search.h"

#include <limits.h>

/**
 * Inserts search results into a playlist
 * @param partition_state pointer to partition state
 * @param expression mpd search expression
 * @param plist stored playlist name
 * @param to position to insert
 * @param sort sort by tag
 * @param sort_desc sort descending?
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_insert_search(struct t_partition_state *partition_state, sds expression, sds plist,
        unsigned to, const char *sort, bool sort_desc, sds *error)
{
    return mympd_client_search_add_to_plist(partition_state, expression, plist, to, sort, sort_desc, error);
}

/**
 * Appends the search results to the queue
 * @param partition_state pointer to partition state
 * @param expression mpd search expression
 * @param plist stored playlist name
 * @param sort sort by tag
 * @param sort_desc sort descending?
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_append_search(struct t_partition_state *partition_state, sds expression, sds plist,
        const char *sort, bool sort_desc, sds *error)
{
    return mympd_api_playlist_content_insert_search(partition_state, expression, plist, UINT_MAX, sort, sort_desc, error);
}

/**
 * Replaces the queue with the search result
 * @param partition_state pointer to partition state
 * @param expression mpd search expression
 * @param plist stored playlist name
 * @param sort sort by tag
 * @param sort_desc sort descending?
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_replace_search(struct t_partition_state *partition_state, sds expression, sds plist,
        const char *sort, bool sort_desc, sds *error)
{
    return mympd_client_playlist_clear(partition_state, plist, error) &&
        mympd_api_playlist_content_append_search(partition_state, expression, plist, sort, sort_desc, error);
}
