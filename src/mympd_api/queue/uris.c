/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD queue API for uris
 */

#include "src/mympd_api/queue/uris.h"

#include "src/lib/log.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/queue.h"
#include "src/mympd_client/shortcuts.h"
#include "src/mympd_client/stickerdb/connection.h"
#include "src/mympd_client/stickerdb/stickerdb.h"

#include <limits.h>

/**
 * Inserts an uri to the queue and sets tag values for it.
 * @param partition_state pointer to partition state
 * @param uri uri to add to the queue
 * @param tags list of tags with values to set
 * @param to where to insert the uri
 * @param whence How to interprete the to parameter
 * @param error pointer to an already allocated sds string for the error message
 * @return bool true on success, else false
 */
bool mympd_api_queue_insert_uri_tags(struct t_partition_state *partition_state, sds uri,
        struct t_list *tags, unsigned to, unsigned whence, sds *error)
{
    int id = to == UINT_MAX
        ? mpd_run_add_id(partition_state->conn, uri)
        : mpd_run_add_id_whence(partition_state->conn, uri, to, whence);
    if (id == -1) {
        mympd_check_error_and_recover(partition_state, error, "mpd_run_add_id_whence");
        if (sdslen(*error) == 0) {
            *error = sdscat(*error, "Failure getting inserted song id");
        }
        return false;
    }
    if (mpd_command_list_begin(partition_state->conn, false)) {
        struct t_list_node *current = tags->head;
        while (current != NULL) {
            enum mpd_tag_type tag = mpd_tag_name_iparse(current->key);
            if (mpd_send_add_tag_id(partition_state->conn, (unsigned)id, tag, current->value_p) == false) {
                mympd_set_mpd_failure(partition_state, "Error adding command to command list mpd_send_add_tag_id");
                break;
            }
            current = current->next;
            to++;
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_add_tag_id");
}

/**
 * Appends an uri to the queue and sets tag values for it.
 * @param partition_state pointer to partition state
 * @param uri uri to add to the queue
 * @param tags list of tags with values to set
 * @param error pointer to an already allocated sds string for the error message
 * @return bool true on success, else false
 */
bool mympd_api_queue_append_uri_tags(struct t_partition_state *partition_state, sds uri, struct t_list *tags, sds *error) {
    return mympd_api_queue_insert_uri_tags(partition_state, uri, tags, UINT_MAX, MPD_POSITION_ABSOLUTE, error);
}

/**
 * Replaces the queue with the uri and sets tag values for it.
 * @param partition_state pointer to partition state
 * @param uri uri to add to the queue
 * @param tags list of tags with values to set
 * @param error pointer to an already allocated sds string for the error message
 * @return bool true on success, else false
 */
bool mympd_api_queue_replace_uri_tags(struct t_partition_state *partition_state, sds uri, struct t_list *tags, sds *error) {
    return mympd_client_queue_clear(partition_state, error) &&
        mympd_api_queue_append_uri_tags(partition_state, uri, tags, error);
}

/**
 * Inserts an uri to the queue and resumes playback.
 * @param partition_state pointer to partition state
 * @param stickerdb pointer to stickerdb
 * @param uri uri to add to the queue
 * @param to where to insert the uri
 * @param whence How to interprete the to parameter
 * @param error pointer to an already allocated sds string for the error message
 * @return bool true on success, else false
 */
bool mympd_api_queue_insert_uri_resume(struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        sds uri, unsigned to, unsigned whence, sds *error)
{
    int64_t elapsed = stickerdb_get_int64(stickerdb, STICKER_TYPE_SONG, uri, "elapsed");
    int id = to == UINT_MAX
        ? mpd_run_add_id(partition_state->conn, uri)
        : mpd_run_add_id_whence(partition_state->conn, uri, to, whence);
    if (id == -1) {
        mympd_check_error_and_recover(partition_state, error, "mpd_run_add_id_whence");
        if (sdslen(*error) == 0) {
            *error = sdscat(*error, "Failure getting inserted song id");
        }
        return false;
    }
    if (mpd_command_list_begin(partition_state->conn, false)) {
        mpd_send_play_id(partition_state->conn, (unsigned)id);
        if (elapsed > 0) {
            mpd_send_seek_id(partition_state->conn, (unsigned)id, (unsigned)elapsed);
        }
        mympd_client_command_list_end_check(partition_state);
    }
    else {
        MYMPD_LOG_ERROR(partition_state->name, "Failure starting command list mpd_command_list_begin");
    }
    return mympd_check_error_and_recover(partition_state, error, "mpd_send_seek_id");
}

/**
 * Appends an uri to the queue and resumes playback.
 * @param partition_state pointer to partition state
 * @param stickerdb pointer to stickerdb
 * @param uri uri to add to the queue
 * @param error pointer to an already allocated sds string for the error message
 * @return bool true on success, else false
 */
bool mympd_api_queue_append_uri_resume(struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        sds uri, sds *error)
{
    return mympd_api_queue_insert_uri_resume(partition_state, stickerdb, uri, UINT_MAX, MPD_POSITION_ABSOLUTE, error);
}

/**
 * Replaces the queue with the uri and resumes playback.
 * @param partition_state pointer to partition state
 * @param stickerdb pointer to stickerdb
 * @param uri uri to add to the queue
 * @param error pointer to an already allocated sds string for the error message
 * @return bool true on success, else false
 */
bool mympd_api_queue_replace_uri_resume(struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        sds uri, sds *error)
{
    return mympd_client_queue_clear(partition_state, error) &&
        mympd_api_queue_append_uri_resume(partition_state, stickerdb, uri, error);
}

/**
 * Insert uris into the queue
 * @param partition_state pointer to partition state
 * @param uris uris to insert
 * @param to position to insert
 * @param whence how to interpret the to parameter
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_insert(struct t_partition_state *partition_state, struct t_sds_array *uris, unsigned to, unsigned whence, sds *error) {
    return mympd_client_add_uris_to_queue(partition_state, uris, to, whence, error);
}

/**
 * Appends uris to the queue
 * @param partition_state pointer to partition state
 * @param uris uris to append
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_append(struct t_partition_state *partition_state, struct t_sds_array *uris, sds *error) {
    return mympd_client_add_uris_to_queue(partition_state, uris, UINT_MAX, MPD_POSITION_ABSOLUTE, error);
}

/**
 * Replaces the queue with uris
 * @param partition_state pointer to partition state
 * @param uris uris to add
 * @param error pointer to an already allocated sds string for the error message
 * @return true on success, else false
 */
bool mympd_api_queue_replace(struct t_partition_state *partition_state, struct t_sds_array *uris, sds *error) {
    return mympd_client_queue_clear(partition_state, error) &&
        mympd_api_queue_append(partition_state, uris, error);
}
