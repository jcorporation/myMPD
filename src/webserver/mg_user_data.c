/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Webserver utility functions
 */

#include "compile_time.h"
#include "src/webserver/mg_user_data.h"

#include "dist/mongoose/mongoose.h"
#include "src/config/cert.h"
#include "src/lib/filehandler.h"
#include "src/lib/mem.h"
#include "src/lib/sds/sds_array.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include <stdbool.h>

#ifdef MYMPD_EMBEDDED_ASSETS
    #include "embedded_files.c"

#define EMBEDDED_FILE(uri, mimetype, compressed, cache, name) \
    {uri, mimetype, compressed, cache, name##_data, &name##_size}

static const struct t_embedded_file embedded_files[] = {
    EMBEDDED_FILE("/", "text/html; charset=utf-8", true, false, index_html),
    EMBEDDED_FILE("/css/combined.css", "text/css; charset=utf-8", true, false, combined_css),
    EMBEDDED_FILE("/js/combined.js", "application/javascript; charset=utf-8", true, false, combined_js),
    EMBEDDED_FILE("/sw.js", "application/javascript; charset=utf-8", true, false, sw_js),
    EMBEDDED_FILE("/mympd.webmanifest", "application/manifest+json", true, false, mympd_webmanifest),
    EMBEDDED_FILE("/assets/coverimage-notavailable.svg", "image/svg+xml", true, true, coverimage_notavailable_svg),
    EMBEDDED_FILE("/assets/MaterialIcons-Regular.woff2", "font/woff2", false, true, MaterialIcons_Regular_woff2),
    EMBEDDED_FILE("/assets/coverimage-stream.svg", "image/svg+xml", true, true, coverimage_stream_svg),
    EMBEDDED_FILE("/assets/coverimage-booklet.svg", "image/svg+xml", true, true, coverimage_booklet_svg),
    EMBEDDED_FILE("/assets/coverimage-mympd.svg", "image/svg+xml", true, true, coverimage_mympd_svg),
    EMBEDDED_FILE("/assets/coverimage-playlist.svg", "image/svg+xml", true, true, coverimage_playlist_svg),
    EMBEDDED_FILE("/assets/coverimage-smartpls.svg", "image/svg+xml", true, true, coverimage_smartpls_svg),
    EMBEDDED_FILE("/assets/coverimage-transparent.svg", "image/svg+xml", true, true, coverimage_transparent_svg),
    EMBEDDED_FILE("/assets/coverimage-folder.svg", "image/svg+xml", true, true, coverimage_folder_svg),
    EMBEDDED_FILE("/assets/mympd-background-dark.svg", "image/svg+xml", true, true, mympd_background_dark_svg),
    EMBEDDED_FILE("/assets/mympd-background-light.svg", "image/svg+xml", true, true, mympd_background_light_svg),
    EMBEDDED_FILE("/assets/appicon-192.png", "image/png", false, true, appicon_192_png),
    EMBEDDED_FILE("/assets/appicon-512.png", "image/png", false, true, appicon_512_png),
    EMBEDDED_FILE("/assets/ligatures.json", "application/json", true, true, ligatures_json),
    EMBEDDED_FILE("/assets/openrpc.json", "application/json", true, true, openrpc_json),
#ifdef I18N_bg_BG
    EMBEDDED_FILE("/assets/i18n/bg-BG.json", "application/json", true, true, i18n_bg_BG_json),
#endif
#ifdef I18N_de_DE
    EMBEDDED_FILE("/assets/i18n/de-DE.json", "application/json", true, true, i18n_de_DE_json),
#endif
#ifdef I18N_en_US
    EMBEDDED_FILE("/assets/i18n/en-US.json", "application/json", true, true, i18n_en_US_json),
#endif
#ifdef I18N_es_AR
    EMBEDDED_FILE("/assets/i18n/es-AR.json", "application/json", true, true, i18n_es_AR_json),
#endif
#ifdef I18N_es_ES
    EMBEDDED_FILE("/assets/i18n/es-ES.json", "application/json", true, true, i18n_es_ES_json),
#endif
#ifdef I18N_es_VE
    EMBEDDED_FILE("/assets/i18n/es-VE.json", "application/json", true, true, i18n_es_VE_json),
#endif
#ifdef I18N_fi_FI
    EMBEDDED_FILE("/assets/i18n/fi-FI.json", "application/json", true, true, i18n_fi_FI_json),
#endif
#ifdef I18N_fr_FR
    EMBEDDED_FILE("/assets/i18n/fr-FR.json", "application/json", true, true, i18n_fr_FR_json),
#endif
#ifdef I18N_it_IT
    EMBEDDED_FILE("/assets/i18n/it-IT.json", "application/json", true, true, i18n_it_IT_json),
#endif
#ifdef I18N_ja_JP
    EMBEDDED_FILE("/assets/i18n/ja-JP.json", "application/json", true, true, i18n_ja_JP_json),
#endif
#ifdef I18N_ko_KR
    EMBEDDED_FILE("/assets/i18n/ko-KR.json", "application/json", true, true, i18n_ko_KR_json),
#endif
#ifdef I18N_nl_NL
    EMBEDDED_FILE("/assets/i18n/nl-NL.json", "application/json", true, true, i18n_nl_NL_json),
#endif
#ifdef I18N_pl_PL
    EMBEDDED_FILE("/assets/i18n/pl-PL.json", "application/json", true, true, i18n_pl_PL_json),
#endif
#ifdef I18N_ru_RU
    EMBEDDED_FILE("/assets/i18n/ru-RU.json", "application/json", true, true, i18n_ru_RU_json),
#endif
#ifdef I18N_zh_Hans
    EMBEDDED_FILE("/assets/i18n/zh-Hans.json", "application/json", true, true, i18n_zh_Hans_json),
#endif
};

#undef EMBEDDED_FILE
#endif

// Private definitions

static bool read_certs(struct t_mg_user_data *mg_user_data, struct t_config *config);

// Public functions

/**
 * Mallocs and initializes the mg_user_data struct for the webserver
 * @param config pointer to myMPD config
 * @return struct t_mg_user_data* or NULL on error
 */
struct t_mg_user_data *webserver_init_mg_user_data(struct t_config *config) {
    struct t_mg_user_data *mg_user_data = malloc_assert(sizeof(struct t_mg_user_data));
    mg_user_data->cert_content = NULL;
    mg_user_data->key_content = NULL;
    if (config->ssl == true &&
        read_certs(mg_user_data, config) == false)
    {
        FREE_SDS(mg_user_data->cert_content);
        FREE_SDS(mg_user_data->key_content);
        FREE_PTR(mg_user_data);
        return NULL;
    }

    mg_user_data->config = config;
    mg_user_data->pics_root_directory = sdscatfmt(sdsempty(), "/pics=%S/%s", config->workdir, DIR_WORK_PICS);
    mg_user_data->music_directory = sdsempty();
    mg_user_data->playlist_directory = sdsempty();
    mg_user_data->placeholder_booklet = sdsnew("/assets/coverimage-booklet.svg");
    mg_user_data->placeholder_mympd = sdsnew("/assets/coverimage-mympd.svg");
    mg_user_data->placeholder_na = sdsnew("/assets/coverimage-notavailable.svg");
    mg_user_data->placeholder_stream = sdsnew("/assets/coverimage-stream.svg");
    mg_user_data->placeholder_playlist = sdsnew("/assets/coverimage-playlist.svg");
    mg_user_data->placeholder_smartpls = sdsnew("/assets/coverimage-smartpls.svg");
    mg_user_data->placeholder_folder = sdsnew("/assets/coverimage-folder.svg");
    mg_user_data->placeholder_transparent = sdsnew("/assets/coverimage-transparent.svg");
    mg_user_data->image_names_sm = sds_array_split(MYMPD_IMAGE_NAMES_SM, strlen(MYMPD_IMAGE_NAMES_SM), ",", 1, true);
    mg_user_data->image_names_md = sds_array_split(MYMPD_IMAGE_NAMES_MD, strlen(MYMPD_IMAGE_NAMES_MD), ",", 1, true);
    mg_user_data->image_names_lg = sds_array_split(MYMPD_IMAGE_NAMES_LG, strlen(MYMPD_IMAGE_NAMES_LG), ",", 1, true);
    mg_user_data->proxy_acl = sds_array_split(config->proxy_acl, strlen(config->proxy_acl), ",", 1, true);
    mg_user_data->lyrics.uslt_ext = sdsempty();
    mg_user_data->lyrics.sylt_ext = sdsempty();
    mg_user_data->lyrics.vorbis_uslt = sdsempty();
    mg_user_data->lyrics.vorbis_sylt = sdsempty();
    mg_user_data->connection_count = 2; // listening + wakeup
    list_init(&mg_user_data->stream_uris);
    list_init(&mg_user_data->session_list);
    mg_user_data->mympd_api_started = false;
    mg_user_data->webradiodb = NULL;
    mg_user_data->webradio_favorites = NULL;
    #ifdef MYMPD_EMBEDDED_ASSETS
        mg_user_data->embedded_files = embedded_files;
        mg_user_data->embedded_file_count = sizeof(embedded_files) / sizeof(embedded_files[0]);
    #endif
    #ifdef MYMPD_DOC_HTML
        mg_user_data->doc_local = testdir("Local documentation", MYMPD_HTML_DOCDIR, false, false) == DIR_EXISTS;
    #else
        mg_user_data->doc_local = false;
    #endif

    return mg_user_data;
}

/**
 * Frees the members of mg_user_data struct and the struct itself
 * @param mg_user_data pointer to mg_user_data struct
 */
void mg_user_data_free(struct t_mg_user_data *mg_user_data) {
    FREE_SDS(mg_user_data->pics_root_directory);
    FREE_SDS(mg_user_data->music_directory);
    FREE_SDS(mg_user_data->playlist_directory);
    sds_array_free(mg_user_data->image_names_sm);
    sds_array_free(mg_user_data->image_names_md);
    sds_array_free(mg_user_data->image_names_lg);
    sds_array_free(mg_user_data->proxy_acl);
    list_clear(&mg_user_data->stream_uris);
    list_clear(&mg_user_data->session_list);
    FREE_SDS(mg_user_data->placeholder_booklet);
    FREE_SDS(mg_user_data->placeholder_mympd);
    FREE_SDS(mg_user_data->placeholder_na);
    FREE_SDS(mg_user_data->placeholder_stream);
    FREE_SDS(mg_user_data->placeholder_playlist);
    FREE_SDS(mg_user_data->placeholder_smartpls);
    FREE_SDS(mg_user_data->placeholder_folder);
    FREE_SDS(mg_user_data->placeholder_transparent);
    FREE_SDS(mg_user_data->cert_content);
    FREE_SDS(mg_user_data->key_content);
    FREE_SDS(mg_user_data->lyrics.uslt_ext);
    FREE_SDS(mg_user_data->lyrics.sylt_ext);
    FREE_SDS(mg_user_data->lyrics.vorbis_uslt);
    FREE_SDS(mg_user_data->lyrics.vorbis_sylt);
    FREE_PTR(mg_user_data);
}

/**
 * Frees the members of mg_user_data struct and the struct itself
 * @param mg_user_data pointer to mg_user_data struct
 */
void mg_user_data_free_void(void *mg_user_data) {
    mg_user_data_free((struct t_mg_user_data *)mg_user_data);
}

/**
 * Private functions
 */

/**
 * Reads the ssl key and certificate from disc
 * @param mg_user_data pointer to mongoose user data
 * @param config pointer to myMPD config
 * @return true on success, else false
 */
static bool read_certs(struct t_mg_user_data *mg_user_data, struct t_config *config) {
    int nread = 0;
    mg_user_data->cert_content = sds_getfile(sdsempty(), config->ssl_cert, SSL_FILE_MAX, false, true, &nread);
    if (nread <= 0) {
        MYMPD_LOG_ERROR(NULL, "Failure reading ssl certificate from disc");
        return false;
    }
    nread = 0;
    mg_user_data->key_content = sds_getfile(sdsempty(), config->ssl_key, SSL_FILE_MAX, false, true, &nread);
    if (nread <= 0) {
        MYMPD_LOG_ERROR(NULL, "Failure reading ssl key from disc");
        return false;
    }
    sds cert_details = certificate_get_detail(mg_user_data->cert_content);
    if (sdslen(cert_details) > 0) {
        MYMPD_LOG_INFO(NULL, "Certificate: %s", cert_details);
    }
    FREE_SDS(cert_details);
    if (config->custom_cert == false &&
        config->ssl_send_chain == true)
    {
        nread = 0;
        sds ca_filename = sdscatfmt(sdsempty(), "%S/%s/ca.pem", config->workdir, DIR_WORK_SSL);
        sds ca_content = sds_getfile(sdsempty(), ca_filename, SSL_FILE_MAX, false, true, &nread);
        if (nread <= 0) {
            MYMPD_LOG_ERROR(NULL, "Failure reading ssl ca certificate from disc");
            FREE_SDS(ca_filename);
            FREE_SDS(ca_content);
            return false;
        }
        // Build the chain for mongoose
        mg_user_data->cert_content = sdscatfmt(mg_user_data->cert_content, "\n%S\n", ca_content);
        FREE_SDS(ca_filename);
        FREE_SDS(ca_content);
    }
    memset(&mg_user_data->tls_opts, 0, sizeof(mg_user_data->tls_opts));
    mg_user_data->tls_opts.cert = mg_str(mg_user_data->cert_content);
    mg_user_data->tls_opts.key = mg_str(mg_user_data->key_content);
    return true;
}
