/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Last played implementation
 */

#include "compile_time.h"
#include "src/lib/last_played.h"

#include "src/config/partition_state.h"
#include "src/lib/filehandler.h"
#include "src/lib/list/list.h"
#include "src/lib/log.h"
#include "src/lib/mpack.h"
#include "src/lib/sds/sds_extras.h"

#include <unistd.h>

/*
 * Public functions
 */

/**
 * Saves the last played list to disc
 * @param partition_state pointer to partition state
 * @return true on success, else false
 */
bool last_played_file_save(struct t_partition_state *partition_state) {
    MYMPD_LOG_INFO(partition_state->name, "Saving %u last_played entries to disc", partition_state->last_played.length);
    mpack_writer_t writer;
    sds tmp_file = sdscatfmt(sdsempty(), "%S/%S/%s.XXXXXX",
        partition_state->config->workdir, partition_state->state_dir, FILENAME_LAST_PLAYED);
    FILE *fp = open_tmp_file(tmp_file);
    if (fp == NULL) {
        FREE_SDS(tmp_file);
        return false;
    }
    // init mpack
    mpack_writer_init_stdfile(&writer, fp, true);
    mpack_writer_set_error_handler(&writer, log_mpack_write_error);

    mpack_start_array(&writer, partition_state->last_played.length);
    struct t_list_node *current = partition_state->last_played.head;
    while (current != NULL) {
        mpack_build_map(&writer);
        mpack_write_kv(&writer, "Last-Played", current->value_i);
        mpack_write_kv(&writer, "uri", current->key);
        mpack_complete_map(&writer);
        current = current->next;
    }
    mpack_finish_array(&writer);
    // finish writing
    bool rc = mpack_writer_destroy(&writer) != mpack_ok
        ? false
        : true;

    if (rc == false) {
        rm_file(tmp_file);
        MYMPD_LOG_ERROR(partition_state->name, "An error occurred encoding the data");
        FREE_SDS(tmp_file);
        return false;
    }
    // rename tmp file
    sds filepath = sdscatlen(sdsempty(), tmp_file, sdslen(tmp_file) - 7);
    errno = 0;
    if (rename(tmp_file, filepath) == -1) {
        MYMPD_LOG_ERROR(NULL, "Rename file from \"%s\" to \"%s\" failed", tmp_file, filepath);
        MYMPD_LOG_ERRNO(NULL, errno);
        rm_file(tmp_file);
        rc = false;
    }
    FREE_SDS(filepath);
    FREE_SDS(tmp_file);
    return rc;
}

/**
 * Reads the last played list from disc
 * @param partition_state pointer to partition state
 * @return true on success, else false
 */
bool last_played_file_read(struct t_partition_state *partition_state) {
    sds filepath = sdscatfmt(sdsempty(), "%S/%s/%s",
        partition_state->config->workdir, partition_state->state_dir, FILENAME_LAST_PLAYED);
    if (is_file_silent(filepath, false) == false) {
        FREE_SDS(filepath);
        return false;
    }

    mpack_tree_t tree;
    mpack_tree_init_filename(&tree, filepath, 0);
    mpack_tree_set_error_handler(&tree, log_mpack_node_error);
    FREE_SDS(filepath);
    mpack_tree_parse(&tree);
    struct t_list staged_last_played = {0};
    list_init(&staged_last_played);
    bool rc = mpack_tree_error(&tree) == mpack_ok;
    size_t len = 0;
    if (rc == true) {
        len = mpack_node_array_length(mpack_tree_root(&tree));
        rc = mpack_tree_error(&tree) == mpack_ok;
    }
    for (size_t i = 0; i < len && rc == true; i++) {
        mpack_node_t entry = mpack_node_array_at(mpack_tree_root(&tree), i);
        int64_t last_played = mpack_node_i64(mpack_node_map_cstr(entry, "Last-Played"));
        mpack_node_t entry_uri = mpack_node_map_cstr(entry, "uri");
        const char *uri = mpack_node_str(entry_uri);
        size_t uri_len = mpack_node_strlen(entry_uri);
        if (mpack_tree_error(&tree) != mpack_ok ||
            list_push_len(&staged_last_played, uri, uri_len, last_played, NULL, 0, NULL) == false)
        {
            rc = false;
        }
    }
    // clean up and check for errors
    if (mpack_tree_destroy(&tree) != mpack_ok) {
        rc = false;
    }
    if (rc == true) {
        struct t_list old_last_played = partition_state->last_played;
        partition_state->last_played = staged_last_played;
        list_clear(&old_last_played);
        MYMPD_LOG_INFO(partition_state->name, "Read %u last_played entries from disc", partition_state->last_played.length);
    }
    else {
        list_clear(&staged_last_played);
        MYMPD_LOG_WARN(partition_state->name, "Reading last played list from disc failed");
    }
    return rc;
}
