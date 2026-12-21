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

UTEST(http_client, content_type_lookup) {
    struct mg_client_response_t response;
    http_client_response_init(&response);
    list_push(&response.header, "Content-Type", 0, "application/json", NULL);
    list_push(&response.header, "X-Test", 0, "value", NULL);

    ASSERT_STREQ(http_client_get_content_type(&response), "application/json");
    http_client_response_clear(&response);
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
