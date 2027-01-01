/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Configuration handling
 */

#include "compile_time.h"
#include "src/config/config.h"

#include "src/config/cacertstore_find.h"
#include "src/config/config_def.h"
#include "src/config/env.h"
#include "src/config/state_files.h"
#include "src/lib/cache/cache_rax_album.h"
#include "src/lib/filehandler.h"
#include "src/lib/mem.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/utility.h"
#include "src/lib/validate.h"

#include <assert.h>
#include <inttypes.h>
#include <stdbool.h>
#include <time.h>

/**
 * Gets the runtime HTTP host default based on available IPv6 support.
 * @param silent Unused; matches the default resolver signature
 * @return HTTP host default
 */
static const char *config_default_http_host(bool silent) {
    (void)silent;
    #ifdef MYMPD_ENABLE_IPV6
        return get_ipv6_support() == true
            ? CFG_MYMPD_HTTP_HOST_IPV6
            : CFG_MYMPD_HTTP_HOST_IPV4;
    #else
        return CFG_MYMPD_HTTP_HOST_IPV4;
    #endif
}

/**
 * Gets the runtime CA certificate store default.
 * @param silent Suppress the missing-store log message
 * @return CA certificate store path, or NULL if unavailable
 */
static const char *config_default_ca_cert_store(bool silent) {
    return find_ca_cert_store(silent);
}

/**
 * Configuration item definitions
 * Keep each setting's name, type, default, bounds, validator and destination together.
 */
#define CONFIG_ITEM_DEFINITIONS(X) \
    X(CI_ALBUM_GROUP_TAG, "album_group_tag", CIT_S, s, "Date", 0, 0, vcb_isalnum, ALBUM_GROUP_TAG, albums.group_tag, NULL) \
    X(CI_ALBUM_MODE, "album_mode", CIT_S, s, "adv", 0, 0, vcb_isalnum, ALBUM_MODE, albums.mode, NULL) \
    X(CI_ALBUM_UNKNOWN, "album_unknown", CIT_B, b, false, 0, 0, NULL, BOOL, albums.unknown, NULL) \
    X(CI_CA_CERT_STORE, "ca_cert_store", CIT_S, s, "", 0, 0, vcb_isfilepath, STRING, ca_cert_store, config_default_ca_cert_store) \
    X(CI_CACHE_COVER_KEEP_DAYS, "cache_cover_keep_days", CIT_I, i, 31, CACHE_AGE_MIN, CACHE_AGE_MAX, NULL, INT, cache_cover_keep_days, NULL) \
    X(CI_CACHE_HTTP_KEEP_DAYS, "cache_http_keep_days", CIT_I, i, 31, CACHE_AGE_MIN, CACHE_AGE_MAX, NULL, INT, cache_http_keep_days, NULL) \
    X(CI_CACHE_LYRICS_KEEP_DAYS, "cache_lyrics_keep_days", CIT_I, i, 31, CACHE_AGE_MIN, CACHE_AGE_MAX, NULL, INT, cache_lyrics_keep_days, NULL) \
    X(CI_CACHE_MISC_KEEP_DAYS, "cache_misc_keep_days", CIT_I, i, 1, 1, CACHE_AGE_MAX, NULL, INT, cache_misc_keep_days, NULL) \
    X(CI_CACHE_THUMBS_KEEP_DAYS, "cache_thumbs_keep_days", CIT_I, i, 31, CACHE_AGE_MIN, CACHE_AGE_MAX, NULL, INT, cache_thumbs_keep_days, NULL) \
    X(CI_CERT_CHECK, "cert_check", CIT_B, b, true, 0, 0, NULL, BOOL, cert_check, NULL) \
    X(CI_CUSTOM_CERT, "custom_cert", CIT_B, b, false, 0, 0, NULL, BOOL, custom_cert, NULL) \
    X(CI_CUSTOM_CSS, "custom_css", CIT_S, s, "", 0, 0, vcb_istext, STRING, custom_css, NULL) \
    X(CI_CUSTOM_JS, "custom_js", CIT_S, s, "", 0, 0, vcb_istext, STRING, custom_js, NULL) \
    X(CI_HTTP, "http", CIT_B, b, true, 0, 0, NULL, BOOL, http, NULL) \
    X(CI_HTTP_HOST, "http_host", CIT_S, s, "", 0, 0, vcb_isname, STRING, http_host, config_default_http_host) \
    X(CI_HTTP_PORT, "http_port", CIT_I, i, 8080, 0, MPD_PORT_MAX, NULL, INT, http_port, NULL) \
    X(CI_JUKEBOX_QUEUE_LENGTH_ALBUM, "jukebox_queue_length_album", CIT_I, i, 25, 5, 250, NULL, UINT, jukebox_queue_length_album, NULL) \
    X(CI_JUKEBOX_QUEUE_LENGTH_ALBUM_MIN, "jukebox_queue_length_album_min", CIT_I, i, 5, 5, 125, NULL, UINT, jukebox_queue_length_album_min, NULL) \
    X(CI_JUKEBOX_QUEUE_LENGTH_SONG, "jukebox_queue_length_song", CIT_I, i, 100, 10, 1000, NULL, UINT, jukebox_queue_length_song, NULL) \
    X(CI_JUKEBOX_QUEUE_LENGTH_SONG_MIN, "jukebox_queue_length_song_min", CIT_I, i, 10, 10, 500, NULL, UINT, jukebox_queue_length_song_min, NULL) \
    X(CI_LOGLEVEL, "loglevel", CIT_I, i, CFG_MYMPD_LOGLEVEL, LOGLEVEL_MIN, LOGLEVEL_MAX, NULL, INT, loglevel, NULL) \
    X(CI_MYMPD_URI, "mympd_uri", CIT_S, s, "auto", 0, 0, vcb_isname, STRING, mympd_uri, NULL) \
    X(CI_PIN_HASH, "pin_hash", CIT_S, s, "", 0, 0, vcb_isalnum, STRING, pin_hash, NULL) \
    X(CI_PLIST_LEN_MAX, "plist_len_max", CIT_I, i, MPD_PLIST_LENGTH, 0, MPD_PLIST_LENGTH_MAX, NULL, UINT, plist_len_max, NULL) \
    X(CI_SMARTPLS_PER_TAG_VALUE_MAX, "smartpls_per_tag_value_max", CIT_I, i, CFG_SMARTPLS_TAG, 0, CFG_SMARTPLS_TAG_MAX, NULL, UINT, smartpls_per_tag_value_max, NULL) \
    X(CI_SSL, "ssl", CIT_B, b, true, 0, 0, NULL, BOOL, ssl, NULL) \
    X(CI_SSL_CERT, "ssl_cert", CIT_S, s, "", 0, 0, vcb_isfilepath, STRING, ssl_cert, NULL) \
    X(CI_SSL_KEY, "ssl_key", CIT_S, s, "", 0, 0, vcb_isfilepath, STRING, ssl_key, NULL) \
    X(CI_SSL_PORT, "ssl_port", CIT_I, i, 8443, 0, MPD_PORT_MAX, NULL, INT, ssl_port, NULL) \
    X(CI_SSL_SAN, "ssl_san", CIT_S, s, "", 0, 0, vcb_isname, STRING, ssl_san, NULL) \
    X(CI_SSL_SEND_CHAIN, "ssl_send_chain", CIT_B, b, false, 0, 0, NULL, BOOL, ssl_send_chain, NULL) \
    X(CI_STATE_SAVE, "state_save", CIT_B, b, true, 0, 0, NULL, BOOL, state_save, NULL) \
    X(CI_STICKERS, "stickers", CIT_B, b, true, 0, 0, NULL, BOOL, stickers, NULL) \
    X(CI_STICKERS_PAD_INT, "stickers_pad_int", CIT_B, b, false, 0, 0, NULL, BOOL, stickers_pad_int, NULL) \
    X(CI_WEBRADIODB, "webradiodb", CIT_B, b, true, 0, 0, NULL, BOOL, webradiodb, NULL) \
    X(CI_PROXY_ACL, "proxy_acl", CIT_S, s, CFG_PROXY_ACL, 0, 0, NULL, STRING, proxy_acl, NULL) \
    X(CI_LAST_PLAYED_COUNT, "last_played_count", CIT_I, i, CFG_LAST_PLAYED_COUNT, 0, CFG_LAST_PLAYED_COUNT_MAX, NULL, UINT, last_played_count, NULL)

/** Expands a configuration definition into its enum identifier. */
#define CONFIG_ITEM_ENUM(id, filename, value_type, value_member, default_value, minimum, maximum, validator, setter, field, default_string) id,
/** Identifiers used to index the configuration metadata table. */
enum config_item {
    CONFIG_ITEM_DEFINITIONS(CONFIG_ITEM_ENUM)
    CI_COUNT,
};
#undef CONFIG_ITEM_ENUM

/**
 * Config item types
 */
enum config_item_type {
    CIT_B,  //!< Bool
    CIT_I,  //!< Integer
    CIT_S,  //!< SDS string
};

/**
 * Default config values
 */
struct t_config_value_default {
    enum config_item_type t;  //!< Config item type
    union {
        const char *s;        //!< SDS string
        int i;                //!< Integer
        bool b;               //!< Bool
    };
};

/**
 * Config values
 */
struct t_config_value {
    enum config_item_type t;  //!< Config item type
    union {
        sds s;                //!< SDS string
        int i;                //!< Integer
        bool b;               //!< Bool
    };
};

/**
 * Config defaults
 */
struct t_config_default {
    const char *file;                     //!< Config filename
    struct t_config_value_default value;  //!< Default config value
    int min;                              //!< Minimum value for integer
    int max;                              //!< Maximum value for integer
    validate_callback vcb;                //!< Validation callback for strings
    const char *(*default_string)(bool silent); //!< Runtime default for string values
};

/** Expands a configuration definition into a metadata table entry. */
#define CONFIG_ITEM_DEFAULT(id, filename, value_type, value_member, default_value, minimum, maximum, validator, setter, field, resolver) \
    [id] = {.file = (filename), .value = {.t = (value_type), .value_member = (default_value)}, .min = (minimum), .max = (maximum), .vcb = (validator), .default_string = (resolver)},
/** Metadata for every configuration item. */
static const struct t_config_default config_default[] = {
    CONFIG_ITEM_DEFINITIONS(CONFIG_ITEM_DEFAULT)
};
#undef CONFIG_ITEM_DEFAULT

/**
 * Compile time initialization check
 */
#define IFV_N (sizeof config_default/sizeof config_default[0])
_Static_assert(IFV_N == CI_COUNT, "Unexpected size");

/**
 * Resolves a string's static or runtime-derived default.
 * @param ci Config item enum
 * @param silent Suppress messages from runtime default lookup
 * @return Default string, or NULL when no runtime default is available
 */
static const char *get_config_default_string(enum config_item ci, bool silent) {
    if (config_default[ci].default_string != NULL) {
        return config_default[ci].default_string(silent);
    }
    return config_default[ci].value.s;
}

/**
 * Removes unknown files from the configuration directory.
 * @param workdir myMPD working directory
 * @return true on success, else false
 */
bool mympd_config_files_cleanup(sds workdir) {
    const char *allowed_files[CI_COUNT + 2];
    for (enum config_item i = 0; i < CI_COUNT; i++) {
        allowed_files[i] = config_default[i].file;
    }
    allowed_files[CI_COUNT] = FILENAME_CUSTOM_CSS;
    allowed_files[CI_COUNT + 1] = FILENAME_CUSTOM_JS;

    sds config_dir = sdscatfmt(sdsempty(), "%S/%s", workdir, DIR_WORK_CONFIG);
    bool rc = clean_directory_except(config_dir, allowed_files,
        sizeof allowed_files / sizeof allowed_files[0]);
    FREE_SDS(config_dir);
    return rc;
}

/** @cond INTERNAL */
#define CONFIG_SET_BOOL(field) config->field = value->b;
#define CONFIG_SET_INT(field) config->field = value->i;
#define CONFIG_SET_UINT(field) config->field = (unsigned)value->i;
#define CONFIG_SET_STRING(field) config->field = value->s;
#define CONFIG_SET_ALBUM_MODE(field) \
    config->field = parse_album_mode(value->s); \
    FREE_SDS(value->s);
#define CONFIG_SET_ALBUM_GROUP_TAG(field) \
    config->field = mpd_tag_name_iparse(value->s); \
    FREE_SDS(value->s);
#define CONFIG_ITEM_SET(id, filename, value_type, value_member, default_value, minimum, maximum, validator, setter, field, resolver) \
    case id: \
        assert(value->t == (value_type)); \
        CONFIG_SET_##setter(field) \
        break;

/**
 * Applies a loaded config value to its destination in t_config.
 * Most assignments are generated from CONFIG_ITEM_DEFINITIONS; album values need parsing.
 * @param config Config to update
 * @param ci Config item enum
 * @param value Config value to apply
 */
static void set_config(struct t_config *config, enum config_item ci, struct t_config_value *value) {
    switch (ci) {
        CONFIG_ITEM_DEFINITIONS(CONFIG_ITEM_SET)
        case CI_COUNT:
            assert(NULL);
            // This should not occur
    }
}

#undef CONFIG_ITEM_SET
#undef CONFIG_SET_ALBUM_GROUP_TAG
#undef CONFIG_SET_ALBUM_MODE
#undef CONFIG_SET_STRING
#undef CONFIG_SET_UINT
#undef CONFIG_SET_INT
#undef CONFIG_SET_BOOL
/** @endcond */

/**
 * Frees the config struct
 * @param config pointer to config struct
 */
void mympd_config_free(struct t_config *config) {
    // Command line options
    FREE_SDS(config->cachedir);
    FREE_SDS(config->workdir);
    // Configuration
    FREE_SDS(config->ca_certs);
    FREE_SDS(config->ca_cert_store);
    FREE_SDS(config->custom_css);
    FREE_SDS(config->custom_js);
    FREE_SDS(config->http_host);
    FREE_SDS(config->mympd_uri);
    FREE_SDS(config->pin_hash);
    FREE_SDS(config->ssl_cert);
    FREE_SDS(config->ssl_key);
    FREE_SDS(config->ssl_san);
    FREE_SDS(config->proxy_acl);
    // Struct itself
    FREE_PTR(config);
}

/**
 * Sets the initial default values for config struct
 * This function is used before reading command line arguments
 * @param config pointer to config struct
 */
void mympd_config_defaults_initial(struct t_config *config) {
    //command line options
    config->log_to_syslog = CFG_MYMPD_LOG_TO_SYSLOG;
    config->cachedir = sdsnew(MYMPD_CACHE_DIR);
    config->workdir = sdsnew(MYMPD_WORK_DIR);
    //not configurable
    config->bootstrap = false;
    config->startup_time = time(NULL);
    //set all other sds strings to NULL
    config->ca_certs = NULL;
    config->ca_cert_store = NULL;
    config->custom_css = NULL;
    config->custom_js = NULL;
    config->http_host = NULL;
    config->mympd_uri = NULL;
    config->pin_hash = NULL;
    config->ssl_cert = NULL;
    config->ssl_key = NULL;
    config->ssl_san = NULL;
    config->proxy_acl = NULL;
}


/**
 * Reads the myMPD configuration from environment or files
 * This function is used after reading command line arguments.
 * @param config pointer to config struct
 * @return true on success, else false
 */
bool mympd_config_read(struct t_config *config) {
    sds env_var = sdsempty();
    sds cfg_file = sdsempty();
    for (enum config_item i = 0; i < CI_COUNT; i++) {
        env_var = sdscatfmt(env_var, "MYMPD_%s", config_default[i].file);
        sdstoupper(env_var);
        cfg_file = sdscatfmt(cfg_file, "%s/%s/%s", config->workdir, DIR_WORK_CONFIG, config_default[i].file);
        struct t_config_value value;
        value.t = config_default[i].value.t;
        bool rc;
        switch (config_default[i].value.t) {
            case CIT_B:
                value.b = getenv_bool(env_var, config_default[i].value.b, &rc);
                if (rc == true) {
                    // Overwrite config file
                    try_rm_file(cfg_file);
                    value.b = state_file_rw_bool(config->workdir, DIR_WORK_CONFIG, config_default[i].file, value.b, true);
                }
                else {
                    value.b = state_file_rw_bool(config->workdir, DIR_WORK_CONFIG, config_default[i].file, config_default[i].value.b, true);
                }
                break;
            case CIT_I:
                value.i = getenv_int(env_var, config_default[i].value.i, config_default[i].min, config_default[i].max, &rc);
                if (rc == true) {
                    // Overwrite config file
                    try_rm_file(cfg_file);
                    value.i = state_file_rw_int(config->workdir, DIR_WORK_CONFIG, config_default[i].file, value.i, config_default[i].min, config_default[i].max, true);
                }
                else {
                    value.i = state_file_rw_int(config->workdir, DIR_WORK_CONFIG, config_default[i].file, config_default[i].value.i, config_default[i].min, config_default[i].max, true);
                }
                break;
            case CIT_S: {
                const char *def = get_config_default_string(i, false);
                value.s = getenv_string(env_var, def, config_default[i].vcb, &rc);
                if (rc == true) {
                    // Overwrite config file
                    try_rm_file(cfg_file);
                    value.s = state_file_rw_string_sds(config->workdir, DIR_WORK_CONFIG, config_default[i].file, value.s, config_default[i].vcb, true);
                }
                else {
                    FREE_SDS(value.s);
                    value.s = state_file_rw_string(config->workdir, DIR_WORK_CONFIG, config_default[i].file, def, config_default[i].vcb, true);
                }
                break;
            }
        }
        set_config(config, i, &value);
        sdsclear(env_var);
        sdsclear(cfg_file);
    }
    FREE_SDS(env_var);
    FREE_SDS(cfg_file);

    // Handle custom certificates
    if (config->custom_cert == false) {
        FREE_SDS(config->ssl_cert);
        FREE_SDS(config->ssl_key);
        config->ssl_cert = sdscatfmt(sdsempty(), "%S/%s/server.pem", config->workdir, DIR_WORK_SSL);
        config->ssl_key = sdscatfmt(sdsempty(), "%S/%s/server.key", config->workdir, DIR_WORK_SSL);
    }

    mympd_config_files_cleanup(config->workdir);

    // Enforce jukebox queue length's
    if (config->jukebox_queue_length_album <= config->jukebox_queue_length_album_min) {
        MYMPD_LOG_ERROR(NULL, "Jukebox album queue length must be greater than minimum");
        config->jukebox_queue_length_album_min = config->jukebox_queue_length_album / 2;
    }
    if (config->jukebox_queue_length_song <= config->jukebox_queue_length_song_min) {
        MYMPD_LOG_ERROR(NULL, "Jukebox song queue length must be greater than minimum");
        config->jukebox_queue_length_song_min = config->jukebox_queue_length_song / 2;
    }

    return true;
}

/**
 * Dumps the default myMPD configuration
 */
void mympd_config_dump_default(void) {
    printf("Default configuration:\n");
    for (enum config_item i = 0; i < CI_COUNT; i++) {
        switch (config_default[i].value.t) {
            case CIT_B:
                printf("    %s: %s\n", config_default[i].file, (config_default[i].value.b == true ? "true" : "false"));
                break;
            case CIT_I:
                printf("    %s: %d\n", config_default[i].file, config_default[i].value.i);
                break;
            case CIT_S: {
                const char *default_value = get_config_default_string(i, true);
                printf("    %s: %s\n", config_default[i].file, default_value != NULL ? default_value : "");
                break;
            }
        }
    }
}
