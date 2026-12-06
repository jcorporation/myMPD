/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD settings pushed to webserver
 */

#include "compile_time.h"
#include "src/mympd_api/settings/webserver.h"

#include "src/lib/api/response.h"
#include "src/lib/log.h"
#include "src/lib/mem.h"
#include "src/lib/msg_queue.h"
#include "src/lib/sds/sds_extras.h"

#include <inttypes.h>
#include <string.h>

/**
 * Private declarations
 */

static void set_mg_user_data_request_free(void *data);

// Public functions

/**
 * Pushes some settings to the webserver thread
 * @param mympd_state pointer to central myMPD state
 * @return true on success, else false
 */
bool settings_to_webserver(struct t_mympd_state *mympd_state) {
    struct set_mg_user_data_request *extra = malloc_assert(sizeof(struct set_mg_user_data_request));
    extra->music_directory = sdsdup(mympd_state->mpd_state->music_directory_value);
    extra->playlist_directory = sdsdup(mympd_state->mpd_state->playlist_directory_value);
    extra->image_names_sm = sdsdup(mympd_state->image_names_sm);
    extra->image_names_md = sdsdup(mympd_state->image_names_md);
    extra->image_names_lg = sdsdup(mympd_state->image_names_lg);
    extra->mpd_host = sdsdup(mympd_state->mpd_state->mpd_host);
    extra->webradiodb = mympd_state->webradiodb;
    extra->webradio_favorites = mympd_state->webradio_favorites;
    extra->lyrics.uslt_ext = sdsdup(mympd_state->lyrics.uslt_ext);
    extra->lyrics.sylt_ext = sdsdup(mympd_state->lyrics.sylt_ext);
    extra->lyrics.vorbis_uslt = sdsdup(mympd_state->lyrics.vorbis_uslt);
    extra->lyrics.vorbis_sylt = sdsdup(mympd_state->lyrics.vorbis_sylt);
    list_init(&extra->partitions);
    struct t_partition_state *partition_state = mympd_state->partition_state;
    while (partition_state != NULL) {
        if (sdslen(partition_state->stream_uri) == 0) {
            //ignore custom stream uris
            list_push(&extra->partitions, partition_state->name, (int64_t)partition_state->mpd_stream_port, NULL, NULL);
        }
        partition_state = partition_state->next;
    }
    struct t_work_response *webserver_response = create_response_new(RESPONSE_TYPE_PUSH_CONFIG, 0, 0, INTERNAL_API_WEBSERVER_SETTINGS, MPD_PARTITION_DEFAULT);
    webserver_response->extra = extra;
    webserver_response->extra_free = set_mg_user_data_request_free;
    if (mympd_queue_push(webserver_queue, webserver_response, 0) == false) {
        MYMPD_LOG_ERROR(NULL, "Failed to push request to webserver_queue");
        free_response(webserver_response);
        return false;
    }
    return true;
}

// Private functions

/**
 * Frees a webserver settings request payload.
 * @param data Pointer to set_mg_user_data_request
 */
static void set_mg_user_data_request_free(void *data) {
    struct set_mg_user_data_request *request = data;
    FREE_SDS(request->music_directory);
    FREE_SDS(request->playlist_directory);
    FREE_SDS(request->image_names_sm);
    FREE_SDS(request->image_names_md);
    FREE_SDS(request->image_names_lg);
    FREE_SDS(request->mpd_host);
    FREE_SDS(request->lyrics.uslt_ext);
    FREE_SDS(request->lyrics.sylt_ext);
    FREE_SDS(request->lyrics.vorbis_uslt);
    FREE_SDS(request->lyrics.vorbis_sylt);
    list_clear(&request->partitions);
    FREE_PTR(request);
}
