/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD settings common functions
 */

#include "src/mympd_api/settings/common.h"

#include "src/config/state_files.h"
#include "src/config/statefiles_def.h"
#include "src/lib/json/json_query.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/mympd_api/jukebox.h"
#include "src/mympd_client/errorhandler.h"
#include "src/mympd_client/presets.h"
#include "src/mympd_client/shortcuts.h"
#include "src/mympd_client/tags.h"

#include <inttypes.h>
#include <string.h>

/** @cond INTERNAL */
struct t_statefile_key {
    const char *key;
    const char *filename;
};

#define STATEFILE_KEY(key, filename, type, field, default_value, validator, min, max) {key, filename},
static const struct t_statefile_key statefile_keys[] = {
    MYMPD_GLOBAL_STATE_MPD_ITEMS(STATEFILE_KEY)
    MYMPD_GLOBAL_STATE_STICKERDB_ITEMS(STATEFILE_KEY)
    MYMPD_GLOBAL_STATE_SETTINGS_BEFORE_VIEWS(STATEFILE_KEY)
    MYMPD_GLOBAL_STATE_SETTINGS_AFTER_VIEWS(STATEFILE_KEY)
    MYMPD_PARTITION_STATE_ITEMS(STATEFILE_KEY)
    {"name", "name"},
};
#undef STATEFILE_KEY
/** @endcond */

/**
 * Resolves an API setting key to its state file name.
 * @param key API setting key
 * @return state filename, or NULL when the key is not persisted
 */
const char *mympd_api_statefile_name(const char *key) {
    for (size_t i = 0; i < sizeof statefile_keys / sizeof statefile_keys[0]; i++) {
        if (strcmp(key, statefile_keys[i].key) == 0) {
            return statefile_keys[i].filename;
        }
    }
    return NULL;
}

/**
 * Writes a setting state file and notifies connected clients on failure.
 * @param workdir working directory
 * @param dir state directory
 * @param filename state filename
 * @param value setting value
 * @param partition partition for the notification
 * @return true on success, else false
 */
bool mympd_api_settings_statefile_write(sds workdir, const char *dir, const char *filename, sds value, const char *partition) {
    bool rc = state_file_write_sds(workdir, dir, filename, value);
    if (rc == false) {
        send_jsonrpc_notify(JSONRPC_FACILITY_GENERAL, JSONRPC_SEVERITY_ERROR, partition,
            "Settings could not be saved");
    }
    return rc;
}

/**
 * Helper function to set an error message
 * @param error pointer to t_json_parse_error
 * @param path jsonrpc path
 * @param key setting key
 * @param value setting value
 * @param message the message to print, leave empty for generic invalid message
 */
void set_invalid_value(struct t_json_parse_error *error, const char *path, sds key, sds value, const char *message) {
    error->message = message[0] == '\0'
        ? sdscatfmt(sdsempty(), "Invalid value for \"%S\"", key)
        : sdsnew(message);
    error->path = sdscatfmt(sdsempty(), "%s.%S", path, key);
    MYMPD_LOG_WARN(NULL, "Invalid value for \"%s\": \"%s\"", key, value);
}

/**
 * Helper function to set an error message
 * @param error pointer to t_json_parse_error
 * @param path jsonrpc path
 * @param key setting key
 */
void set_invalid_field(struct t_json_parse_error *error, const char *path, sds key) {
    error->message = sdscatfmt(sdsempty(), "Invalid field: \"%s\"", key);
    error->path = sdscatfmt(sdsempty(), "%s.%S", path, key);
    MYMPD_LOG_WARN(NULL, "%s", error->message);
}

/**
 * Enables the set_conn_options flag for all partitions
 * @param mympd_state pointer to central myMPD state
 */
void enable_set_conn_options(struct t_mympd_state *mympd_state) {
    struct t_partition_state *partition_state = mympd_state->partition_state;
    while (partition_state != NULL) {
        partition_state->set_conn_options = true;
        partition_state = partition_state->next;
    }
}
