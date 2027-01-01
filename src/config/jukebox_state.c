/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Central myMPD state for the mympd_api thread
 */

#include "compile_time.h"
#include "src/config/jukebox_state.h"

#include "src/lib/mem.h"
#include "src/lib/sds/sds_extras.h"

#include <stdatomic.h>

/** Shared lifetime for the queue-fill flag used by API and worker state copies. */
struct t_jukebox_filling_state {
    atomic_uint references; //!< number of jukebox state copies holding this status
    atomic_bool filling;    //!< whether a queue fill is in progress
};

/**
 * Releases a reference to the shared filling status.
 * @param jukebox_state state whose reference is released
 */
static void jukebox_filling_state_release(struct t_jukebox_state *jukebox_state) {
    struct t_jukebox_filling_state *filling_state = jukebox_state->filling_state;
    if (atomic_fetch_sub(&filling_state->references, 1) == 1) {
        FREE_PTR(filling_state);
    }
    jukebox_state->filling_state = NULL;
}

/**
 * Sets jukebox state defaults
 * @param jukebox_state pointer to t_jukebox_state struct
 */
void jukebox_state_default(struct t_jukebox_state *jukebox_state) {
    jukebox_state->queue = list_new();
    jukebox_state->mode = JUKEBOX_OFF;
    jukebox_state->playlist = sdsnew(MYMPD_JUKEBOX_PLAYLIST);
    jukebox_state->uniq_tag.len = 1;
    jukebox_state->uniq_tag.tags[0] = MYMPD_JUKEBOX_UNIQ_TAG;
    jukebox_state->last_played = MYMPD_JUKEBOX_LAST_PLAYED;
    jukebox_state->queue_length = MYMPD_JUKEBOX_QUEUE_LENGTH;
    jukebox_state->ignore_hated = MYMPD_JUKEBOX_IGNORE_HATED;
    jukebox_state->filter_include = sdsempty();
    jukebox_state->filter_exclude = sdsempty();
    jukebox_state->min_song_duration = MYMPD_JUKEBOX_MIN_SONG_DURATION;
    jukebox_state->max_song_duration = MYMPD_JUKEBOX_MAX_SONG_DURATION;
    jukebox_state->filling_state = malloc_assert(sizeof(*jukebox_state->filling_state));
    atomic_init(&jukebox_state->filling_state->references, 1);
    atomic_init(&jukebox_state->filling_state->filling, false);
    jukebox_state->last_error = sdsempty();
    jukebox_state->consecutive_errors = 0;
    jukebox_state->autostart = true;
}

/**
 * Frees the t_jukebox_state struct
 * @param jukebox_state pointer to t_jukebox_state struct
 */
void jukebox_state_free(struct t_jukebox_state *jukebox_state) {
    FREE_SDS(jukebox_state->playlist);
    FREE_SDS(jukebox_state->filter_include);
    FREE_SDS(jukebox_state->filter_exclude);
    FREE_SDS(jukebox_state->last_error);
    list_free(jukebox_state->queue);
    jukebox_filling_state_release(jukebox_state);
}

/**
 * Copies the jukebox settings
 * @param src source
 * @param dst destination
 */
void jukebox_state_copy(struct t_jukebox_state *src, struct t_jukebox_state *dst) {
    dst->mode = src->mode;
    dst->playlist = sds_replace(dst->playlist, src->playlist);
    dst->filter_include = sds_replace(dst->filter_include, src->filter_include);
    dst->filter_exclude = sds_replace(dst->filter_exclude, src->filter_exclude);
    dst->uniq_tag.tags[0] = src->uniq_tag.tags[0];
    dst->last_played = src->last_played;
    dst->ignore_hated = src->ignore_hated;
    dst->min_song_duration = src->min_song_duration;
    dst->max_song_duration = src->max_song_duration;
    if (dst->filling_state != src->filling_state) {
        atomic_fetch_add(&src->filling_state->references, 1);
        jukebox_filling_state_release(dst);
        dst->filling_state = src->filling_state;
    }
    struct t_list_node *current = src->queue->head;
    while (current != NULL) {
        list_push(dst->queue, current->key, current->value_i, current->value_p, current->user_data);
        current = current->next;
    }
}

/**
 * Gets the shared queue-filling status.
 * @param jukebox_state jukebox state
 * @return true while a worker is filling the queue, else false
 */
bool jukebox_state_is_filling(const struct t_jukebox_state *jukebox_state) {
    return atomic_load(&jukebox_state->filling_state->filling);
}

/**
 * Sets the shared queue-filling status.
 * @param jukebox_state jukebox state
 * @param filling true while a queue fill is in progress, else false
 */
void jukebox_state_set_filling(struct t_jukebox_state *jukebox_state, bool filling) {
    atomic_store(&jukebox_state->filling_state->filling, filling);
}
