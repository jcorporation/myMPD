/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief myMPD webradio favorites API
 */

#include "src/mympd_api/webradio_favorites.h"

#include "dist/rax/rax.h"
#include "src/lib/log.h"

#include <string.h>
#include <time.h>

/**
 * Saves a webradio favorite. Removes the old_name and overwrites favorites with same name.
 * @param webradio_favorites Webradio favorites struct
 * @param webradio webradio struct to save
 * @param old_name old webradio name
 * @param error Pointer to sds string for error message
 * @return true on success, else false
 */
bool mympd_api_webradio_favorite_save(struct t_webradios *webradio_favorites, struct t_webradio_data *webradio, sds old_name, sds *error) {
    if (webradio->uris.head == NULL) {
        *error = sdscat(*error, "Could not save webradio favorite");
        return false;
    }

    void *existing_uri_idx;
    if (raxFind(webradio_favorites->idx_uris, (unsigned char *)webradio->uris.head->key, sdslen(webradio->uris.head->key), &existing_uri_idx) == 1) {
        struct t_webradio_data *existing_webradio = (struct t_webradio_data *)existing_uri_idx;
        if (sdslen(old_name) == 0 ||
            strcmp(existing_webradio->name, old_name) != 0)
        {
            *error = sdscat(*error, "URI is already saved as webradio favorite");
            MYMPD_LOG_ERROR(NULL, "URI is already saved as webradio favorite");
            return false;
        }
    }

    struct t_sds_array *old_names = sds_array_new(2);
    if (sdslen(old_name) > 0) {
        if (sds_array_push_sdsdup(old_names, old_name) == false) {
            sds_array_free(old_names);
            *error = sdscat(*error, "Could not save webradio favorite");
            return false;
        }
        void *data;
        if (raxFind(webradio_favorites->db, (unsigned char *)old_name, sdslen(old_name), &data) == 1) {
            // preserve added timestamp
            struct t_webradio_data *old_radio = (struct t_webradio_data *)data;
            webradio->added = old_radio->added;
        }
    }

    if (sds_array_push_sdsdup(old_names, webradio->name) == false) {
        sds_array_free(old_names);
        *error = sdscat(*error, "Could not save webradio favorite");
        return false;
    }
    mympd_api_webradio_favorite_delete(webradio_favorites, old_names);
    sds_array_free(old_names);

    webradio->last_modified = time(NULL);
    if (webradio->added == -1) {
        webradio->added = webradio->last_modified;
    }

    if (raxTryInsert(webradio_favorites->db, (unsigned char *)webradio->name, sdslen(webradio->name), webradio, NULL) == 1) {
        // write uri index
        if (raxTryInsert(webradio_favorites->idx_uris, (unsigned char *)webradio->uris.head->key, sdslen(webradio->uris.head->key), webradio, NULL) == 0) {
            raxRemove(webradio_favorites->db, (unsigned char *)webradio->name, sdslen(webradio->name), NULL);
            MYMPD_LOG_ERROR("NULL", "Failure updating webradio favorites index");
            *error = sdscat(*error, "Failure updating webradio favorites index");
            return false;
        }
        return true;
    }
    MYMPD_LOG_ERROR("NULL", "Failure saving webradio favorite");
    *error = sdscat(*error, "Could not save webradio favorite");
    return false;
}

/**
 * Deletes webradio favorites
 * @param webradio_favorites Webradio favorites struct
 * @param names array of webradio IDs to delete
 * @returns Number of removed favorites
 */
int mympd_api_webradio_favorite_delete(struct t_webradios *webradio_favorites, struct t_sds_array *names) {
    int deleted = 0;
    for (unsigned i = 0; i < names->length; i++) {
        void *data = NULL;
        sds name = names->items[i];
        if (raxRemove(webradio_favorites->db, (unsigned char *)name, sdslen(name), &data) == 1) {
            deleted++;
            struct t_webradio_data *webradio = (struct t_webradio_data *)data;
            // remove uri index
            raxRemove(webradio_favorites->idx_uris, (unsigned char *)webradio->uris.head->key, sdslen(webradio->uris.head->key), NULL);
            webradio_data_free(webradio);
        }
    }
    return deleted;
}
