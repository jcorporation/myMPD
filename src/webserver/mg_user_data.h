/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Webserver utility functions
 */

#ifndef MYMPD_WEBSERVER_MG_USER_DATA_H
#define MYMPD_WEBSERVER_MG_USER_DATA_H

#include "dist/mongoose/mongoose.h"
#include "dist/sds/sds.h"
#include "src/config/config_def.h"
#include "src/lib/list/list.h"
#include "src/lib/lyrics.h"
#include "src/lib/sds/sds_array.h"

#include <stdbool.h>
#ifdef MYMPD_EMBEDDED_ASSETS
#include <stddef.h>

/**
 * Struct holding embedded file information
 */
struct t_embedded_file {
    const char *uri;            //!< URI
    const char *mimetype;       //!< Mime type
    bool compressed;            //!< Data is compressed
    bool cache;                 //!< Add cache header in response
    const unsigned char *data;     //!< The data
    const unsigned int *size;      //!< Pointer to the generated data size
};
#endif

/**
 * Struct for mg_mgr userdata
 */
struct t_mg_user_data {
    struct t_config *config;                 //!< Pointer to myMPD configuration
    sds pics_root_directory;                 //!< Pictures folder
    sds music_directory;                     //!< mpd music directory
    sds playlist_directory;                  //!< mpd playlist directory
    struct t_sds_array *image_names_sm;      //!< sds array of small image names
    struct t_sds_array *image_names_md;      //!< sds array of medium image names
    struct t_sds_array *image_names_lg;      //!< sds array of large image names
    int connection_count;                    //!< number of http connections
    struct t_list stream_uris;               //!< uri for the mpd stream reverse proxy
    struct t_list session_list;              //!< list of myMPD sessions (pin protection mode)
    sds placeholder_booklet;                 //!< name of custom booklet image
    sds placeholder_mympd;                   //!< name of custom mympd image
    sds placeholder_na;                      //!< name of custom not available image
    sds placeholder_stream;                  //!< name of custom stream image
    sds placeholder_playlist;                //!< name of custom playlist image
    sds placeholder_smartpls;                //!< name of custom smart playlist image
    sds placeholder_folder;                  //!< name of custom folder image
    sds placeholder_transparent;             //!< name of custom transparent image
    bool mympd_api_started;                  //!< true if the mympd_api thread is ready, else false
    sds cert_content;                        //!< the server certificate
    sds key_content;                         //!< the server key
    struct mg_tls_opts tls_opts;             //!< Server side tls
    struct t_webradios *webradiodb;          //!< Pointer to WebradioDB in mympd_api thread
    struct t_webradios *webradio_favorites;  //!< Pointer to Webradio favorites in mympd_api thread
#ifdef MYMPD_EMBEDDED_ASSETS
    const struct t_embedded_file *embedded_files; //!< Immutable embedded assets
    size_t embedded_file_count;              //!< Number of embedded assets
#endif
    struct t_lyrics lyrics;                  //!< lyrics settings
    bool doc_local;                          //!< Documentation is locally installed
    struct t_sds_array *proxy_acl;           //!< sds array of proxy acl entries
};

struct t_mg_user_data *webserver_init_mg_user_data(struct t_config *config);
void mg_user_data_free(struct t_mg_user_data *mg_user_data);
void mg_user_data_free_void(void *mg_user_data);

#endif
