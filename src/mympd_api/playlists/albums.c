/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlists API for albums
 */

#include "src/mympd_api/playlists/albums.h"

#include "src/config/partition_state.h"
#include "src/lib/cache/cache_rax_album.h"
#include "src/lib/sds/sds_array.h"
#include "src/lib/sds/sds_extras.h"
#include "src/mympd_client/playlists.h"
#include "src/mympd_client/search.h"

/**
 * Insert albums into a playlist
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param plist stored playlist name
 * @param albumids album ids to insert
 * @param to position to insert
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_insert_albums(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds plist, struct t_sds_array *albumids, unsigned to, sds *error) {
    if (albumids->length == 0) {
        *error = sdscat(*error, "No album ids provided");
        return false;
    }
    bool rc = true;
    sds expression = sdsempty();
    // Repeated inserts at a fixed playlist position prepend each album, so reverse the requests.
    for (unsigned n = 0; n < albumids->length; n++) {
        unsigned i = to == UINT_MAX ? n : albumids->length - n - 1;
        struct t_album *mpd_album = album_cache_get_album(album_cache, albumids->items[i]);
        if (mpd_album == NULL) {
            rc = false;
            *error = sdscat(*error, "Album not found");
            break;
        }
        expression = get_search_expression_album(expression, partition_state->mpd_state->tag_albumartist, mpd_album,
            &partition_state->config->albums);
        const char *sort = NULL;
        bool sortdesc = false;
        rc = mympd_client_search_add_to_plist(partition_state, expression, plist, to, sort, sortdesc, error);
        if (rc == false) {
            break;
        }
    }
    FREE_SDS(expression);
    return rc;
}

/**
 * Appends albums to a playlist
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param plist stored playlist name
 * @param albumids album ids to append
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_append_albums(struct t_partition_state *partition_state, struct t_cache *album_cache, sds plist, struct t_sds_array *albumids, sds *error) {
    return mympd_api_playlist_content_insert_albums(partition_state, album_cache, plist, albumids, UINT_MAX, error);
}

/**
 * Replaces the playlist with albums
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param plist stored playlist name
 * @param albumids album ids to insert
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_replace_albums(struct t_partition_state *partition_state, struct t_cache *album_cache, sds plist, struct t_sds_array *albumids, sds *error) {
    return mympd_client_playlist_clear(partition_state, plist, error) &&
        mympd_api_playlist_content_append_albums(partition_state, album_cache, plist, albumids, error);
}

/**
 * Insert songs of an album filtered by tag into a playlist
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param plist stored playlist name
 * @param albumid album id to insert
 * @param tag MPD tag
 * @param value MPD tag value
 * @param to position to insert
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_insert_album_tag(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds plist, sds albumid, enum mpd_tag_type tag, sds value, unsigned to, sds *error)
{
    struct t_album *mpd_album = album_cache_get_album(album_cache, albumid);
    if (mpd_album == NULL) {
        *error = sdscat(*error, "Album not found");
        return false;
    }
    sds expression = get_search_expression_album_tag(sdsempty(), partition_state->mpd_state->tag_albumartist, mpd_album,
        tag, value, &partition_state->config->albums);
    const char *sort = NULL;
    bool sortdesc = false;
    bool rc = mympd_client_search_add_to_plist(partition_state, expression, plist, to, sort, sortdesc, error);
    FREE_SDS(expression);
    return rc;
}

/**
 * Appends songs of an album filted by tag to a playlist
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param plist stored playlist name
 * @param albumid album id to append
 * @param tag MPD tag
 * @param value MPD tag value
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_append_album_tag(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds plist, sds albumid, enum mpd_tag_type tag, sds value, sds *error)
{
    return mympd_api_playlist_content_insert_album_tag(partition_state, album_cache, plist, albumid, tag, value, UINT_MAX, error);
}

/**
 * Replaces the playlist with songs of an album filtered by tag
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param plist stored playlist name
 * @param albumid album id to insert
 * @param tag MPD tag
 * @param value MPD tag value
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_playlist_content_replace_album_tag(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds plist, sds albumid, enum mpd_tag_type tag, sds value, sds *error)
{
    return mympd_client_playlist_clear(partition_state, plist, error) &&
        mympd_api_playlist_content_append_album_tag(partition_state, album_cache, plist, albumid, tag, value, error);
}
