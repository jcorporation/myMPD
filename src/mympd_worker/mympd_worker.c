/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD worker thread implementation
 */

#include "compile_time.h"
#include "src/mympd_worker/mympd_worker.h"

#include "dist/sds/sds.h"
#include "src/config/mympd_state.h"
#include "src/lib/api/api.h"
#include "src/lib/api/request.h"
#include "src/lib/api/response.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/mem.h"
#include "src/lib/msg_queue.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/thread.h"
#include "src/mympd_client/connection.h"
#include "src/mympd_client/stickerdb/connection.h"
#include "src/mympd_client/stickerdb/stickerdb.h"
#include "src/mympd_worker/api.h"
#include "src/mympd_worker/jukebox.h"

#include <pthread.h>
#include <string.h>

/**
 * Private definitions
 */

static void *mympd_worker_run(void *arg);
static void mympd_worker_respond_error(struct t_work_request *request, const char *message);
static void mympd_worker_notify_cache_error(void);
static void mympd_worker_notify_jukebox_error(struct t_mympd_worker_state *mympd_worker_state, const char *message);

/**
 * Public functions
 */

/**
 * Starts the worker thread in detached state.
 * @param mympd_state pointer to mympd_state struct
 * @param partition_state pointer to partition_state struct
 * @param request the work request
 * @return true on success, else false
 */
bool mympd_worker_start(struct t_mympd_state *mympd_state, struct t_partition_state *partition_state,
        struct t_work_request *request)
{
    MYMPD_LOG_NOTICE(NULL, "Starting mympd_worker thread for %s", get_cmd_id_method_name(request->cmd_id));
    if (worker_thread_reserve(&mympd_worker_threads, MAX_MPD_WORKER_THREADS) == false) {
        MYMPD_LOG_ERROR(NULL, "Too many worker threads are already running");
        return false;
    }
    pthread_t mympd_worker_thread;
    pthread_attr_t attr;
    if (pthread_attr_init(&attr) != 0) {
        MYMPD_LOG_ERROR(NULL, "Can not init mympd_worker thread attribute");
        worker_thread_release(&mympd_worker_threads);
        return false;
    }
    if (pthread_attr_setdetachstate(&attr, PTHREAD_CREATE_DETACHED) != 0) {
        MYMPD_LOG_ERROR(NULL, "Can not set mympd_worker thread to detached");
        if (pthread_attr_destroy(&attr) != 0) {
            MYMPD_LOG_ERROR(NULL, "Can not destroy mympd_worker thread attributes");
        }
        worker_thread_release(&mympd_worker_threads);
        return false;
    }
    //create mpd worker state from mympd_state
    struct t_mympd_worker_state *mympd_worker_state = malloc_assert(sizeof(struct t_mympd_worker_state));
    mympd_worker_state->mympd_only = check_cmd_acl(request->cmd_id, API_MYMPD_WORKER_ONLY);
    mympd_worker_state->request = request;
    mympd_worker_state->config = mympd_state->config;

    mympd_worker_state->smartpls = mympd_state->smartpls == true ?
        mympd_state->mpd_state->feat.playlists
        : false;
    mympd_worker_state->smartpls_sort = sdsdup(mympd_state->smartpls_sort);
    mympd_worker_state->smartpls_prefix = sdsdup(mympd_state->smartpls_prefix);
    mympd_worker_state->tag_disc_empty_is_first = mympd_state->tag_disc_empty_is_first;
    mympd_mpd_tags_clone(&mympd_state->smartpls_generate_tag_types, &mympd_worker_state->smartpls_generate_tag_types);
    mympd_worker_state->album_cache = &mympd_state->album_cache;
    mympd_worker_state->repopulate_pfds = false;

    if (mympd_worker_state->mympd_only == true) {
        mympd_worker_state->mpd_state = NULL;
        mympd_worker_state->partition_state = NULL;
        mympd_worker_state->stickerdb = NULL;
    }
    else {
        //mpd state
        mympd_worker_state->mpd_state = malloc_assert(sizeof(struct t_mpd_state));
        mympd_mpd_state_copy(mympd_state->mpd_state, mympd_worker_state->mpd_state);

        // partition state
        mympd_worker_state->partition_state = malloc_assert(sizeof(struct t_partition_state));
        partition_state_default(mympd_worker_state->partition_state, partition_state->name,
                mympd_worker_state->mpd_state, mympd_worker_state->config);
        mympd_worker_state->partition_state->repopulate_pfds = &mympd_worker_state->repopulate_pfds;
        // copy jukebox settings
        jukebox_state_copy(&partition_state->jukebox, &mympd_worker_state->partition_state->jukebox);
        // use mpd state from worker
        mympd_worker_state->partition_state->mpd_state = mympd_worker_state->mpd_state;

        // stickerdb
        mympd_worker_state->stickerdb = malloc_assert(sizeof(struct t_partition_state));
        stickerdb_state_default(mympd_worker_state->stickerdb, mympd_worker_state->config);
        mympd_worker_state->stickerdb->repopulate_pfds = &mympd_worker_state->repopulate_pfds;
        // do not use the shared mpd_state - we can connect to another mpd server for stickers
        mympd_worker_state->stickerdb->mpd_state = malloc_assert(sizeof(struct t_mpd_state));
        mympd_mpd_state_copy(mympd_state->stickerdb->mpd_state, mympd_worker_state->stickerdb->mpd_state);
    }

    //create the worker thread
    int thread_rc = pthread_create(&mympd_worker_thread, &attr, mympd_worker_run, mympd_worker_state);
    if (pthread_attr_destroy(&attr) != 0) {
        MYMPD_LOG_ERROR(NULL, "Can not destroy mympd_worker thread attributes");
    }
    if (thread_rc != 0) {
        MYMPD_LOG_ERROR(NULL, "Can not create mympd_worker thread");
        mympd_worker_state->request = NULL;
        mympd_worker_state_free(mympd_worker_state);
        worker_thread_release(&mympd_worker_threads);
        return false;
    }
    return true;
}

/**
 * Private functions
 */

/**
 * Responds to a worker request that could not be executed.
 * @param request the work request
 * @param message error message
 */
static void mympd_worker_respond_error(struct t_work_request *request, const char *message) {
    struct t_work_response *response = create_response(request);
    response->data = jsonrpc_respond_message(response->data, request->cmd_id, request->id,
            JSONRPC_FACILITY_MPD, JSONRPC_SEVERITY_ERROR, message);
    push_response(response);
}

/**
 * Notifies the API thread that an album-cache build failed.
 */
static void mympd_worker_notify_cache_error(void) {
    struct t_work_request *request = create_request(REQUEST_TYPE_DISCARD, 0, 0,
            INTERNAL_API_ALBUMCACHE_ERROR, "", MPD_PARTITION_DEFAULT);
    if (mympd_queue_push(mympd_api_queue, request, 0) == false) {
        MYMPD_LOG_ERROR(NULL, "Failed to push request to mympd_api_queue");
        free_request(request);
    }
}

/**
 * Notifies the API thread when a jukebox refill worker fails before its API handler.
 * @param mympd_worker_state worker state
 * @param message error message
 */
static void mympd_worker_notify_jukebox_error(struct t_mympd_worker_state *mympd_worker_state, const char *message) {
    enum mympd_cmd_ids cmd_id = mympd_worker_state->request->cmd_id;
    if (cmd_id == MYMPD_API_JUKEBOX_REFILL ||
        cmd_id == MYMPD_API_JUKEBOX_REFILL_ADD)
    {
        sds error = sdsnew(message);
        mympd_worker_jukebox_error(mympd_worker_state, error);
        FREE_SDS(error);
    }
}

/**
 * This is the main function of the worker thread.
 * @param arg void pointer to the mympd_worker_state
 * @return NULL
 */
static void *mympd_worker_run(void *arg) {
    thread_logname = sdscatprintf(sdsempty(), "worker%02d", mympd_worker_threads);
    set_threadname(thread_logname);
    thread_logline = sdsempty();

    struct t_mympd_worker_state *mympd_worker_state = (struct t_mympd_worker_state *) arg;
    if (mympd_worker_state->mympd_only == true) {
        //call api handler
        mympd_worker_api(mympd_worker_state);
    }
    else if (mympd_client_connect(mympd_worker_state->partition_state) == true) {
        bool rc = true;
        if (strcmp(mympd_worker_state->partition_state->name, MPD_PARTITION_DEFAULT) != 0) {
            if (mpd_run_switch_partition(mympd_worker_state->partition_state->conn, mympd_worker_state->partition_state->name) == false) {
                MYMPD_LOG_ERROR(MPD_PARTITION_DEFAULT, "Could not switch to partition \"%s\"", mympd_worker_state->partition_state->name);
                mympd_worker_respond_error(mympd_worker_state->request, "Could not switch MPD partition");
                if (mympd_worker_state->request->cmd_id == MYMPD_API_CACHES_CREATE) {
                    mympd_worker_notify_cache_error();
                }
                mympd_worker_notify_jukebox_error(mympd_worker_state, "Could not switch MPD partition");
                rc = false;
            }
        }
        if (rc == true) {
            //call api handler
            mympd_worker_api(mympd_worker_state);
        }
        //disconnect
        mympd_client_disconnect_silent(mympd_worker_state->partition_state);
        if (mympd_worker_state->stickerdb->conn != NULL) {
            stickerdb_disconnect(mympd_worker_state->stickerdb);
        }
    }
    else {
        const char *method = get_cmd_id_method_name(mympd_worker_state->request->cmd_id);
        MYMPD_LOG_ERROR(NULL, "Running mympd_worker failed for %s", method);
        mympd_worker_respond_error(mympd_worker_state->request, "Could not connect to MPD");
        // Notify mympd_api thread
        if (mympd_worker_state->request->cmd_id == MYMPD_API_CACHES_CREATE) {
            mympd_worker_notify_cache_error();
        }
        mympd_worker_notify_jukebox_error(mympd_worker_state, "Could not connect to MPD");
    }
    MYMPD_LOG_NOTICE(NULL, "Stopping mympd_worker thread");
    mympd_worker_state_free(mympd_worker_state);
    worker_thread_release(&mympd_worker_threads);
    FREE_SDS(thread_logname);
    FREE_SDS(thread_logline);
    return NULL;
}
