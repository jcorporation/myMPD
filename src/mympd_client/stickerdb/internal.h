/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief MPD sticker functions
 */

#ifndef MYMPD_MPD_CLIENT_STICKERDB_INTERNAL_H
#define MYMPD_MPD_CLIENT_STICKERDB_INTERNAL_H

#include "src/config/stickerdb_state.h"

#include <stdbool.h>

struct t_stickerdb_state;

#ifdef MYMPD_DEBUG
    void assert_stickerdb_command_mode(const struct t_stickerdb_state *stickerdb);
#else
    /** No-op when MYMPD_DEBUG is disabled. */
    #define assert_stickerdb_command_mode(stickerdb) ((void)0)
#endif

bool sticker_search_add_value_constraint(struct t_stickerdb_state *stickerdb, enum mpd_sticker_operator op, const char *value);
bool sticker_search_add_sort(struct t_stickerdb_state *stickerdb, enum mpd_sticker_sort sort, bool desc);
bool sticker_search_add_window(struct t_stickerdb_state *stickerdb, unsigned start, unsigned end);

// Returns the populated sticker struct, or NULL if the read fails.
struct t_sticker *get_sticker_all(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, struct t_sticker *sticker, bool user_defined);
// Returns an empty string when the sticker is missing, or NULL if the read fails.
sds get_sticker_value(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name);
bool get_sticker_int64(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, int64_t *value);
bool set_sticker_value(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, const char *value);
bool set_sticker_int64(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, int64_t value);
bool dec_sticker(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, unsigned value);
bool inc_sticker(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name, unsigned value);
bool remove_sticker(struct t_stickerdb_state *stickerdb, enum mympd_sticker_type type, const char *uri, const char *name);

#endif
