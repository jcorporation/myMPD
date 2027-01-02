/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief HTTP proxy functions
 */

#include "compile_time.h"
#include "src/webserver/proxy.h"

#include "src/config/config_def.h"
#include "src/lib/cache/cache_disk.h"
#include "src/lib/cache/cache_disk_images.h"
#include "src/lib/log.h"
#include "src/lib/mem.h"
#include "src/lib/mimetype.h"
#include "src/lib/sds/sds_extras.h"
#include "src/webserver/placeholder.h"
#include "src/webserver/response.h"
#include "src/webserver/utility.h"

/**
 * Checks if uri is in proxy whitelist
 * @param uri uri to check
 * @param proxy_acl sds array of proxy acl entries
 * @return true if allowed, else false
 */
bool is_allowed_proxy_uri(const char *uri, struct t_sds_array *proxy_acl) {
    if (proxy_acl == NULL) {
        MYMPD_LOG_WARN(NULL, "Uri \"%s\" is not on whitelist", uri);
        return false;
    }
    for (size_t i = 0; i < proxy_acl->length; i++) {
        if (mg_match(mg_str(uri), mg_str(proxy_acl->items[i]), NULL) == true) {
            MYMPD_LOG_DEBUG(NULL, "Uri \"%s\" is on whitelist", uri);
            return true;
        }
    }
    MYMPD_LOG_WARN(NULL, "Uri \"%s\" is not on whitelist", uri);
    return false;
}

/**
 * Frees the backend data struct
 * @param data backend data to free
 */
void free_backend_nc_data(struct t_backend_nc_data *data) {
    FREE_SDS(data->uri);
    data->frontend_nc = NULL;
}

/**
 * Handles the connection close on backend side
 * @param nc mongoose connection
 */
void handle_backend_close(struct mg_connection *nc) {
    struct t_backend_nc_data *backend_nc_data = (struct t_backend_nc_data *)nc->fn_data;
    MYMPD_LOG_INFO(NULL, "Backend tcp connection \"%lu\" closed", nc->id);
    struct t_mg_user_data *mg_user_data = (struct t_mg_user_data *) nc->mgr->userdata;
    mg_user_data->connection_count--;
    if (backend_nc_data->frontend_nc != NULL) {
        //remove backend connection pointer from frontend connection
        struct t_frontend_nc_data *frontend_nc_data = (struct t_frontend_nc_data *)backend_nc_data->frontend_nc->fn_data;
        frontend_nc_data->backend_nc = NULL;
        //close frontend connection
        backend_nc_data->frontend_nc->is_draining = 1;
    }
    //free backend_nc_data
    free_backend_nc_data(backend_nc_data);
    FREE_PTR(nc->fn_data);
}

/**
 * Sends the request to the backend connection
 * @param nc mongoose backend connection
 */
void send_backend_request(struct mg_connection *nc) {
    struct t_mg_user_data *mg_user_data = (struct t_mg_user_data *) nc->mgr->userdata;
    struct t_backend_nc_data *backend_nc_data = (struct t_backend_nc_data *)nc->fn_data;
    struct mg_str host = mg_url_host(backend_nc_data->uri);
    MYMPD_LOG_INFO(NULL, "Backend connection \"%lu\" established, host \"%.*s\"", nc->id, (int)host.len, host.buf);
    if (mg_url_is_ssl(backend_nc_data->uri)) {
        struct mg_tls_opts tls_opts = {
            .name = host,
        };
        if (mg_user_data->config->cert_check == true) {
            tls_opts.ca = mg_str(mg_user_data->config->ca_certs);
        }
        mg_tls_init(nc, &tls_opts);
    }
    mg_printf(nc, "GET %s HTTP/1.1\r\n"
        "Host: %.*s\r\n"
        "User-Agent: myMPD/"MYMPD_VERSION" (https://github.com/jcorporation/myMPD)\r\n"
        "Accept: */*\r\n"
        "Accept-Encoding: none\r\n"
        "Connection: close\r\n"
        "\r\n",
        mg_url_uri(backend_nc_data->uri),
        (int)host.len, host.buf
    );
    MYMPD_LOG_DEBUG(NULL, "Sending GET %s HTTP/1.1 to backend connection \"%lu\"", mg_url_uri(backend_nc_data->uri), nc->id);
}

/**
 * Creates the backend connection
 * @param nc mongoose frontend connection
 * @param backend_nc pointer to use for backend connection
 * @param uri uri to connection
 * @param fn event handler function
 * @param stream is the backend connection a stream?
 * @return backend connection on success, else NULL
 */
struct mg_connection *create_backend_connection(struct mg_connection *nc, struct mg_connection *backend_nc,
        sds uri, mg_event_handler_t fn, bool stream)
{
    if (backend_nc == NULL) {
        if (stream == false) {
            MYMPD_LOG_INFO(NULL, "Creating new http backend connection to \"%s\"", uri);
        }
        else {
            MYMPD_LOG_INFO(NULL, "Creating new stream backend connection to \"%s\"", uri);
        }
        struct t_backend_nc_data *backend_nc_data = malloc_assert(sizeof(struct t_backend_nc_data));
        backend_nc_data->uri = sdsdup(uri);
        backend_nc_data->frontend_nc = nc;
        backend_nc_data->response_started = false;
        struct t_mg_user_data *mg_user_data = (struct t_mg_user_data *)nc->mgr->userdata;
        mg_user_data->connection_count++;
        backend_nc = stream == false
            ? mg_http_connect(nc->mgr, uri, fn, backend_nc_data)  // http connection with MG_EV_HTTP_MSG event
            : mg_connect(nc->mgr, uri, fn, backend_nc_data); // tcp connection with MG_EV_READ event
        if (backend_nc == NULL) {
            mg_user_data->connection_count--;
            //no backend connection, close frontend connection
            MYMPD_LOG_WARN(NULL, "Failure creating backend connection");
            webserver_send_error(nc, 502, "Failure creating backend connection");
            nc->is_draining = 1;
            //free backend_nc_data
            free_backend_nc_data(backend_nc_data);
            FREE_PTR(backend_nc_data);
        }
        else {
            //save backend connection pointer in frontend connection fn_data
            struct t_frontend_nc_data *frontend_nc_data = (struct t_frontend_nc_data *)nc->fn_data;
            frontend_nc_data->backend_nc = backend_nc;
        }
    }
    if (backend_nc != NULL) {
        //set labels
        backend_nc->data[0] = 'B';
        backend_nc->data[1] = nc->data[1];
        backend_nc->data[2] = nc->data[2];
        MYMPD_LOG_INFO(NULL, "Forwarding client connection \"%lu\" to http backend connection \"%lu\"", nc->id, backend_nc->id);
    }
    return backend_nc;
}

/**
 * Send the request to the backend and
 * forwards the raw data from backend response to frontend connection
 * @param nc mongoose backend connection
 * @param ev mongoose event
 * @param ev_data mongoose ev_data (not used)
 */
void forward_backend_to_frontend_stream(struct mg_connection *nc, int ev, void *ev_data) {
    (void) ev_data;
    struct t_backend_nc_data *backend_nc_data = (struct t_backend_nc_data *)nc->fn_data;
    switch(ev) {
        case MG_EV_CONNECT: {
            send_backend_request(nc);
            break;
        }
        case MG_EV_ERROR:
            MYMPD_LOG_ERROR(NULL, "HTTP connection to \"%s\", connection %lu failed", backend_nc_data->uri, nc->id);
            if (backend_nc_data->frontend_nc != NULL &&
                backend_nc_data->response_started == false)
            {
                backend_nc_data->response_started = true;
                webserver_send_error(backend_nc_data->frontend_nc, 502, "Backend connection failed");
            }
            break;
        case MG_EV_READ:
            if (backend_nc_data->frontend_nc != NULL) {
                backend_nc_data->response_started = true;
                if (mg_send(backend_nc_data->frontend_nc, nc->recv.buf, nc->recv.len) == false) {
                    MYMPD_LOG_ERROR(NULL, "Failed to forward %lu bytes from backend connection %lu to frontend connection %lu for \"%s\"",
                        (unsigned long)nc->recv.len, nc->id, backend_nc_data->frontend_nc->id, backend_nc_data->uri);
                }
            }
            mg_iobuf_del(&nc->recv, 0, nc->recv.len);
            break;
        case MG_EV_CLOSE: {
            if (backend_nc_data->frontend_nc != NULL &&
                backend_nc_data->response_started == false)
            {
                backend_nc_data->response_started = true;
                webserver_send_error(backend_nc_data->frontend_nc, 502, "Backend connection closed before response");
            }
            handle_backend_close(nc);
            break;
        }
    }
}

/**
 * Gets images from the backend, caches and forwards the response
 * @param nc mongoose backend connection
 * @param ev mongoose event
 * @param ev_data mongoose ev_data (not used)
 */
void forward_backend_to_frontend_covercache(struct mg_connection *nc, int ev, void *ev_data) {
    struct t_backend_nc_data *backend_nc_data = (struct t_backend_nc_data *)nc->fn_data;
    switch(ev) {
        case MG_EV_CONNECT: {
            send_backend_request(nc);
            break;
        }
        case MG_EV_ERROR: {
            MYMPD_LOG_ERROR(NULL, "HTTP connection to \"%s\", connection %lu failed", backend_nc_data->uri, nc->id);
            if (backend_nc_data->frontend_nc != NULL &&
                backend_nc_data->response_started == false)
            {
                backend_nc_data->response_started = true;
                webserver_redirect_placeholder_image(backend_nc_data->frontend_nc, PLACEHOLDER_NA);
            }
            break;
        }
        case MG_EV_HTTP_MSG: {
            if (backend_nc_data->frontend_nc == NULL) {
                MYMPD_LOG_DEBUG(NULL, "Discarding response, no frontend connection found");
                break;
            }
            backend_nc_data->response_started = true;
            struct mg_http_message *hm = (struct mg_http_message *) ev_data;
            int response_code = 0;
            if (mg_str_to_num(hm->uri, 10, &response_code, sizeof(response_code)) == false) {
                MYMPD_LOG_ERROR(NULL, "Connection \"%lu\": invalid response code", nc->id);
            }
            if (hm->body.len > 0 &&
                response_code == 200)
            {
                MYMPD_LOG_DEBUG(NULL, "Got %lu bytes from connection \"%lu\", response code %d", (unsigned long)hm->body.len, nc->id, response_code);
                const struct mg_str *content_length_str = mg_http_get_header(hm, "Content-Length");
                unsigned content_length = 0;
                if (content_length_str != NULL) {
                    if (mg_str_to_num(*content_length_str, 10, &content_length, sizeof(content_length)) == true) {
                        MYMPD_LOG_DEBUG(NULL, "Connection \"%lu\": Content-Length: %u", nc->id, content_length);
                    }
                    else {
                        MYMPD_LOG_ERROR(NULL, "Connection \"%lu\": Invalid content length", nc->id);
                    }
                }
                const struct mg_str *content_type = mg_http_get_header(hm, "Content-Type");
                if (content_type != NULL) {
                    MYMPD_LOG_DEBUG(NULL, "Connection \"%lu\": Content-Type: %.*s", nc->id, (int)content_type->len, content_type->buf);
                }
                if (content_length > 0 &&
                    content_length != hm->body.len)
                {
                    MYMPD_LOG_ERROR(NULL, "Invalid response size from connection \"%lu\", received %lu bytes, expected %u bytes",
                        nc->id, (unsigned long)hm->body.len, content_length);
                    webserver_redirect_placeholder_image(backend_nc_data->frontend_nc, PLACEHOLDER_NA);
                    nc->is_draining = 1;
                    break;
                }
                sds binary = sdsnewlen(hm->body.buf, hm->body.len);
                const char *mime_type = get_mime_type_by_magic_stream(binary);
                struct t_mg_user_data *mg_user_data = (struct t_mg_user_data *) nc->mgr->userdata;
                struct t_config *config = mg_user_data->config;
                //cache the image
                if (config->cache_cover_keep_days != CACHE_DISK_DISABLED) {
                    sds filename = cache_disk_images_write_file(config->cachedir, DIR_CACHE_COVER, backend_nc_data->uri, mime_type, binary, 0);
                    FREE_SDS(filename);
                }
                FREE_SDS(binary);
                //send to frontend
                sds headers = sdscatfmt(sdsempty(), "%s"
                    "Content-Type: %s\r\n"
                    "Connection: %s\r\n",
                    EXTRA_HEADERS_IMAGE,
                    mime_type,
                    (backend_nc_data->frontend_nc->data[2] == 'C' ? "close" : "keep-alive")
                );
                webserver_send_data(backend_nc_data->frontend_nc, hm->body.buf, hm->body.len, headers);
                FREE_SDS(headers);
            }
            else {
                MYMPD_LOG_ERROR(NULL, "Invalid response from connection \"%lu\", response code %d", nc->id, response_code);
                webserver_redirect_placeholder_image(backend_nc_data->frontend_nc, PLACEHOLDER_NA);
            }
            //Tell mongoose to close this connection
            nc->is_draining = 1;
            break;
        }
        case MG_EV_CLOSE: {
            if (backend_nc_data->frontend_nc != NULL &&
                backend_nc_data->response_started == false)
            {
                backend_nc_data->response_started = true;
                webserver_redirect_placeholder_image(backend_nc_data->frontend_nc, PLACEHOLDER_NA);
            }
            handle_backend_close(nc);
            break;
        }
    }
}
