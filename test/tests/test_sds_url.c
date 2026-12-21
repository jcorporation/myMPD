/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_url.h"

#include <libgen.h>

UTEST(sds_url, test_sds_urldecode) {
    sds test_input = sdsnew("/Musict/Led%20Zeppelin/1975%20-%20Physical%20Graffiti%20%5B1994%2C%20Atlantic%2C%207567-92442-2%5D/CD%201/folder.jpg");
    sds s = sds_urldecode(sdsempty(), test_input, sdslen(test_input), false);
    ASSERT_STREQ("/Musict/Led Zeppelin/1975 - Physical Graffiti [1994, Atlantic, 7567-92442-2]/CD 1/folder.jpg", s);
    ASSERT_EQ(strlen(s), sdslen(s));
    FREE_SDS(test_input);
    FREE_SDS(s);
}

UTEST(sds_url, test_sds_urldecode_malformed) {
    sds test_input = sdsnew("%");
    sds s = sds_urldecode(sdsempty(), test_input, sdslen(test_input), false);
    ASSERT_TRUE(s == NULL);
    FREE_SDS(test_input);

    test_input = sdsnew("x%20y");
    s = sds_urldecode(sdsempty(), test_input, sdslen(test_input), false);
    ASSERT_STREQ("x y", s);
    FREE_SDS(test_input);
    FREE_SDS(s);

    test_input = sdsnew("%F0%28%8C%28");
    s = sds_urldecode(sdsempty(), test_input, sdslen(test_input), false);
    #ifdef MYMPD_ENABLE_UTF8
        ASSERT_TRUE(s == NULL);
    #else
        ASSERT_TRUE(s != NULL);
        ASSERT_EQ(sdslen(s), 4U);
        FREE_SDS(s);
    #endif
    FREE_SDS(test_input);

    test_input = sdsnew("value%00suffix");
    s = sds_urldecode(sdsempty(), test_input, sdslen(test_input), false);
    ASSERT_TRUE(s == NULL);
    FREE_SDS(test_input);

    test_input = sdsnew("%C3%BC");
    s = sds_urldecode(sdsempty(), test_input, sdslen(test_input), false);
    ASSERT_STREQ(s, "\xc3\xbc");
    FREE_SDS(test_input);
    FREE_SDS(s);
}

UTEST(sds_url, test_sds_urlencode_invalid_length) {
    sds test_input = sdsnew("test");
    sds s = sds_urlencode(sdsempty(), test_input, SIZE_MAX);
    ASSERT_EQ(sdslen(s), 0U);
    FREE_SDS(test_input);
    FREE_SDS(s);
}

UTEST(sds_url, test_sds_urlencode) {
    sds test_input = sdsnew("/Musict/Led Zeppelin/1975 - Physical Graffiti [1994, Atlantic, 7567-92442-2]/CD 1/folder.jpg");
    sds s = sds_urlencode(sdsempty(), test_input, sdslen(test_input));
    ASSERT_STREQ("/Musict/Led%20Zeppelin/1975%20-%20Physical%20Graffiti%20%5B1994%2C%20Atlantic%2C%207567-92442-2%5D/CD%201/folder.jpg", s);
    ASSERT_EQ(strlen(s), sdslen(s));
    FREE_SDS(test_input);
    FREE_SDS(s);
}
