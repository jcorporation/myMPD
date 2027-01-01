/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD playlists API
 */

#ifndef MYMPD_API_PLAYLISTS_H
#define MYMPD_API_PLAYLISTS_H

#include "dist/rax/rax.h"
#include "src/mympd_client/playlists.h"

#include <dirent.h>

/**
 * Playlist delete criteria
 */
enum plist_delete_criterias {
    PLAYLIST_DELETE_UNKNOWN = -1,
    PLAYLIST_DELETE_EMPTY,
    PLAYLIST_DELETE_SMARTPLS,
    PLAYLIST_DELETE_ALL,
};

struct t_partition_state;
struct t_stickerdb_state;
struct t_cache;
struct t_fields;
struct t_sds_array;
struct t_array;

enum plist_delete_criterias parse_plist_delete_criteria(const char *str);
bool playlist_list_smartpls_dir(const char *partition_name, DIR *smartpls_dir, const char *smartpls_path,
        const char *searchstr_utf8, size_t searchstr_len, struct t_array *entity_list, rax *seen_sort_keys, bool *array_error);

sds mympd_api_playlist_list(struct t_partition_state *partition_state, struct t_stickerdb_state *stickerdb,
        sds buffer, unsigned request_id, unsigned offset, unsigned limit, sds searchstr, enum playlist_types type,
        enum playlist_sort_types sort, bool sortdesc, const struct t_fields *tagcols);
sds mympd_api_playlist_rename(struct t_partition_state *partition_state, sds buffer,
        unsigned request_id, const char *old_playlist, const char *new_playlist);
bool mympd_api_playlist_delete(struct t_partition_state *partition_state, struct t_sds_array *playlists, sds *error);
sds mympd_api_playlist_delete_all(struct t_partition_state *partition_state, sds buffer,
        unsigned request_id, enum plist_delete_criterias criteria);

#endif
