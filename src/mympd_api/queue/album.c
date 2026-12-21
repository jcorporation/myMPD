/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD queue API for albums
 */

#include "src/mympd_api/queue/album.h"

#include "src/config/partition_state.h"
#include "src/lib/cache/cache_rax_album.h"
#include "src/lib/sds/sds_extras.h"
#include "src/mympd_client/queue.h"
#include "src/mympd_client/search.h"
#include "src/mympd_client/shortcuts.h"

#include <limits.h>

/**
 * Inserts albums into the queue
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param albumids album ids to insert
 * @param to position to insert
 * @param whence how to interpret the to parameter
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_insert_albums(struct t_partition_state *partition_state, struct t_cache *album_cache,
    struct t_sds_array *albumids, unsigned to, unsigned whence, sds *error)
{
    return mympd_client_add_albums_to_queue(partition_state, album_cache, albumids, to, whence, error);
}

/**
 * Appends albums to the queue
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param albumids album ids to append
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_append_albums(struct t_partition_state *partition_state, struct t_cache *album_cache,
        struct t_sds_array *albumids, sds *error)
{
    return mympd_client_add_albums_to_queue(partition_state, album_cache, albumids, UINT_MAX, MPD_POSITION_ABSOLUTE, error);
}

/**
 * Replaces the queue with albums
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param albumids album ids to insert
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_replace_albums(struct t_partition_state *partition_state, struct t_cache *album_cache,
        struct t_sds_array *albumids, sds *error)
{
    return mympd_client_queue_clear(partition_state, error) &&
        mympd_api_queue_append_albums(partition_state, album_cache, albumids, error);
}

/**
 * Inserts songs of an album filtered by tag into the queue
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param albumid album id to insert
 * @param tag MPD tag
 * @param value MPD tag value
 * @param to position to insert
 * @param whence how to interpret the to parameter
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_insert_album_tag(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds albumid, enum mpd_tag_type tag, sds value, unsigned to, unsigned whence, sds *error)
{
    struct t_album *mpd_album = album_cache_get_album(album_cache, albumid);
    if (mpd_album == NULL) {
        *error = sdscat(*error, "Album not found");
        return false;
    }
    sds expression = get_search_expression_album_tag(sdsempty(), partition_state->mpd_state->tag_albumartist,
        mpd_album, tag, value, &partition_state->config->albums);
    const char *sort = NULL;
    bool sortdesc = false;
    bool rc = mympd_client_search_add_to_queue(partition_state, expression, to, whence, sort, sortdesc, error);
    FREE_SDS(expression);
    return rc;
}

/**
 * Appends songs of an album filtered by tag to the queue
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param albumid album id to append
 * @param tag MPD tag
 * @param value MPD tag value
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_append_album_tag(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds albumid, enum mpd_tag_type tag, sds value, sds *error)
{
    return mympd_api_queue_insert_album_tag(partition_state, album_cache, albumid, tag, value, UINT_MAX, MPD_POSITION_ABSOLUTE, error);
}

/**
 * Replaces the queue with an album filted by tag
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param albumid album id to insert
 * @param tag MPD tag
 * @param value MPD tag value
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_replace_album_tag(struct t_partition_state *partition_state,struct t_cache *album_cache,
        sds albumid, enum mpd_tag_type tag, sds value, sds *error)
{
    return mympd_client_queue_clear(partition_state, error) &&
        mympd_api_queue_append_album_tag(partition_state, album_cache, albumid, tag, value, error);
}

/**
 * Inserts a range of song from an album into the queue
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param albumid album id to insert
 * @param start start of the range (including)
 * @param end end of the range (excluded)
 * @param to position to insert
 * @param whence how to interpret the to parameter
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_insert_album_range(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds albumid, unsigned start, int end, unsigned to, unsigned whence, sds *error)
{
    struct t_album *mpd_album = album_cache_get_album(album_cache, albumid);
    if (mpd_album == NULL) {
        *error = sdscat(*error, "Album not found");
        return false;
    }
    unsigned end_uint = end == -1
        ? UINT_MAX
        : (unsigned)end;
    sds expression = get_search_expression_album(sdsempty(), partition_state->mpd_state->tag_albumartist,
        mpd_album, &partition_state->config->albums);
    const char *sort = "Disc";
    bool sortdesc = false;
    bool rc = mympd_client_search_add_to_queue_window(partition_state, expression, to, whence,
        sort, sortdesc, start, end_uint, error);
    FREE_SDS(expression);
    return rc;
}

/**
 * Appends a range of song from an album to the queue
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param albumid album id to append
 * @param start start of the range (including)
 * @param end end of the range (excluded)
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_append_album_range(struct t_partition_state *partition_state, struct t_cache *album_cache,
        sds albumid, unsigned start, int end, sds *error)
{
    return mympd_api_queue_insert_album_range(partition_state, album_cache, albumid, start, end, UINT_MAX, MPD_POSITION_ABSOLUTE, error);
}

/**
 * Replaces the queue with a range of song from an album
 * @param partition_state pointer to partition state
 * @param album_cache pointer to album cache
 * @param albumid album id to insert
 * @param start start of the range (including)
 * @param end end of the range (excluded)
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_replace_album_range(struct t_partition_state *partition_state,struct t_cache *album_cache,
        sds albumid, unsigned start, int end, sds *error)
{
    return mympd_client_queue_clear(partition_state, error) &&
        mympd_api_queue_append_album_range(partition_state, album_cache, albumid, start, end, error);
}
