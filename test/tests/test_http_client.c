/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "dist/sds/sds.h"
#include "src/lib/http_client/http_client.h"

#include <arpa/inet.h>
#include <pthread.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>

struct test_http_response {
    int listener;
    const char *response;
};

static void *serve_http_response(void *arg) {
    struct test_http_response *test_response = arg;
    int listener = test_response->listener;
    int client = accept(listener, NULL, NULL);
    if (client != -1) {
        char request[1024];
        size_t request_len = 0;
        while (request_len < sizeof(request) - 1) {
            ssize_t bytes_read = recv(client, request + request_len, sizeof(request) - request_len - 1, 0);
            if (bytes_read <= 0) {
                break;
            }
            request_len += (size_t) bytes_read;
            request[request_len] = '\0';
            if (strstr(request, "\r\n\r\n") != NULL) {
                const char *response = test_response->response;
                size_t response_len = strlen(response);
                size_t response_sent = 0;
                while (response_sent < response_len) {
                    ssize_t bytes_sent = send(client, response + response_sent, response_len - response_sent, 0);
                    if (bytes_sent <= 0) {
                        break;
                    }
                    response_sent += (size_t) bytes_sent;
                }
                break;
            }
        }
        (void) close(client);
    }
    (void) close(listener);
    return NULL;
}

UTEST(http_client, content_type_lookup) {
    struct mg_client_response_t response;
    http_client_response_init(&response);
    list_push(&response.header, "Content-Type", 0, "application/json", NULL);
    list_push(&response.header, "X-Test", 0, "value", NULL);

    ASSERT_STREQ(http_client_get_content_type(&response), "application/json");
    http_client_response_clear(&response);
}

UTEST(http_client, truncated_content_length) {
    int listener = socket(AF_INET, SOCK_STREAM, 0);
    ASSERT_NE(-1, listener);

    struct sockaddr_in address = {
        .sin_family = AF_INET,
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
        .sin_port = 0,
    };
    ASSERT_EQ(0, bind(listener, (struct sockaddr *) &address, sizeof(address)));
    ASSERT_EQ(0, listen(listener, 1));
    socklen_t address_len = sizeof(address);
    ASSERT_EQ(0, getsockname(listener, (struct sockaddr *) &address, &address_len));

    struct test_http_response test_response = {
        .listener = listener,
        .response = "HTTP/1.1 200 OK\r\nContent-Length: 12\r\nConnection: close\r\n\r\nshort",
    };
    pthread_t server_thread;
    ASSERT_EQ(0, pthread_create(&server_thread, NULL, serve_http_response, &test_response));

    char uri[64];
    (void) snprintf(uri, sizeof(uri), "http://127.0.0.1:%u/truncated", ntohs(address.sin_port));
    struct mg_client_request_t request = {
        .method = "GET",
        .uri = uri,
        .extra_headers = "",
        .post_data = "",
        .cert_check = false,
    };
    struct mg_client_response_t response;
    http_client_response_init(&response);
    http_client_request(&request, &response);

    int join_rc = pthread_join(server_thread, NULL);
    int response_rc = response.rc;
    int response_code = response.response_code;
    http_client_response_clear(&response);
    ASSERT_EQ(0, join_rc);
    ASSERT_EQ(200, response_code);
    ASSERT_NE(0, response_rc);
}

UTEST(http_client, malformed_content_length) {
    int listener = socket(AF_INET, SOCK_STREAM, 0);
    ASSERT_NE(-1, listener);

    struct sockaddr_in address = {
        .sin_family = AF_INET,
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
        .sin_port = 0,
    };
    ASSERT_EQ(0, bind(listener, (struct sockaddr *) &address, sizeof(address)));
    ASSERT_EQ(0, listen(listener, 1));
    socklen_t address_len = sizeof(address);
    ASSERT_EQ(0, getsockname(listener, (struct sockaddr *) &address, &address_len));

    struct test_http_response test_response = {
        .listener = listener,
        .response = "HTTP/1.1 200 OK\r\nContent-Length: 4294967296\r\nConnection: close\r\n\r\nbody",
    };
    pthread_t server_thread;
    ASSERT_EQ(0, pthread_create(&server_thread, NULL, serve_http_response, &test_response));

    char uri[64];
    (void) snprintf(uri, sizeof(uri), "http://127.0.0.1:%u/malformed", ntohs(address.sin_port));
    struct mg_client_request_t request = {
        .method = "GET",
        .uri = uri,
        .extra_headers = "",
        .post_data = "",
        .cert_check = false,
    };
    struct mg_client_response_t response;
    http_client_response_init(&response);
    http_client_request(&request, &response);

    int join_rc = pthread_join(server_thread, NULL);
    int response_rc = response.rc;
    int response_code = response.response_code;
    http_client_response_clear(&response);
    ASSERT_EQ(0, join_rc);
    ASSERT_EQ(200, response_code);
    ASSERT_NE(0, response_rc);
}

UTEST(http_client, test_http_client) {
    struct mg_client_request_t request = {
        .method = "GET",
        .uri = "https://raw.githubusercontent.com/jcorporation/myMPD/master/README.md",
        .extra_headers = "",
        .post_data = "",
        .cert_check = false
    };

    struct mg_client_response_t response;
    http_client_response_init(&response);
    http_client_request(&request, &response);
    http_client_response_clear(&response);
    ASSERT_EQ(0, response.rc);
}
