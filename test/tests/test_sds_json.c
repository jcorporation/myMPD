/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include <string.h>

#include "dist/utest/utest.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_json.h"

UTEST(sds_json, test_sds_catjson_plain) {
    sds s = sdsempty();
    const char *str = "test\"test";
    size_t len = strlen(str);
    s = sds_catjson_plain(s, str, len);
    ASSERT_STREQ("test\\\"test", s);
    ASSERT_EQ(strlen(s), sdslen(s));
    sdsfree(s);
}

UTEST(sds_json, test_sds_catjson_plain_long) {
    sds s = sdsempty();
    const char *str = "\"\"\"\"\"test\"\"\"\"\"\"test\"\"\"\"";
    size_t len = strlen(str);
    s = sds_catjson_plain(s, str, len);
    ASSERT_STREQ("\\\"\\\"\\\"\\\"\\\"test\\\"\\\"\\\"\\\"\\\"\\\"test\\\"\\\"\\\"\\\"", s);
    ASSERT_EQ(strlen(s), sdslen(s));
    sdsfree(s);
}

UTEST(sds_json, test_sds_catjsonchar) {
    sds s = sdsempty();
    s = sds_catjsonchar(s, '\n');
    ASSERT_STREQ("\\n", s);
    ASSERT_EQ(strlen(s), sdslen(s));
    sdsfree(s);
}

UTEST(sds_json, test_sds_catjson) {
    sds s = sdsempty();
    const char *str = "test\"test";
    size_t len = strlen(str);
    s = sds_catjson(s, str, len);
    ASSERT_STREQ("\"test\\\"test\"", s);
    ASSERT_EQ(strlen(s), sdslen(s));
    sdsfree(s);
}

UTEST(sds_json, escapes_control_characters) {
    const struct {
        unsigned char input;
        unsigned char escaped[2];
        size_t escaped_len;
    } cases[] = {
        {0x5c, {0x5c, 0x5c}, 2},
        {0x22, {0x5c, 0x22}, 2},
        {0x08, {0x5c, 'b'}, 2},
        {0x0c, {0x5c, 'f'}, 2},
        {0x0a, {0x5c, 'n'}, 2},
        {0x0d, {0x5c, 'r'}, 2},
        {0x09, {0x5c, 't'}, 2},
        {0x0b, {0, 0}, 0},
        {0x07, {0, 0}, 0},
        {'x', {'x', 0}, 1}
    };
    sds actual = sdsempty();
    sds expected = sdsempty();
    char input[sizeof(cases) / sizeof(cases[0])];

    for (size_t i = 0; i < sizeof(cases) / sizeof(cases[0]); i++) {
        input[i] = (char)cases[i].input;
        actual = sds_catjsonchar(actual, (char)cases[i].input);
        expected = sdscatlen(expected, (const char *)cases[i].escaped, cases[i].escaped_len);
    }
    ASSERT_STREQ(expected, actual);

    FREE_SDS(actual);
    actual = sds_catjson_plain(sdsempty(), input, sizeof(input));
    ASSERT_STREQ(expected, actual);

    FREE_SDS(actual);
    FREE_SDS(expected);
}

UTEST(sds_json, unescape_supported_and_invalid_sequences) {
    const struct {
        unsigned char encoded[2];
        char decoded;
    } cases[] = {
        {{0x5c, 0x22}, 0x22},
        {{0x5c, 0x5c}, 0x5c},
        {{0x5c, '/'}, '/'},
        {{0x5c, 'b'}, 0x08},
        {{0x5c, 'f'}, 0x0c},
        {{0x5c, 'n'}, 0x0a},
        {{0x5c, 'r'}, 0x0d},
        {{0x5c, 't'}, 0x09}
    };
    sds dst = sdsempty();

    for (size_t i = 0; i < sizeof(cases) / sizeof(cases[0]); i++) {
        sdsclear(dst);
        ASSERT_TRUE(sds_json_unescape((const char *)cases[i].encoded,
            sizeof(cases[i].encoded), &dst));
        ASSERT_EQ(sdslen(dst), 1U);
        ASSERT_EQ(dst[0], cases[i].decoded);
    }

    const char trailing_escape[] = {0x5c};
    const char invalid_escape[] = {0x5c, 'x'};
    const char short_unicode_escape[] = {0x5c, 'u', '0', '0', 'a'};
    ASSERT_FALSE(sds_json_unescape(trailing_escape, sizeof(trailing_escape), &dst));
    ASSERT_FALSE(sds_json_unescape(invalid_escape, sizeof(invalid_escape), &dst));
    ASSERT_FALSE(sds_json_unescape(short_unicode_escape, sizeof(short_unicode_escape), &dst));

    FREE_SDS(dst);
}

UTEST(sds_json, test_sds_json_unescape) {
    sds s = sdsempty();
    const char *str = "test\"test";
    size_t len = strlen(str);
    s = sds_catjson_plain(s, str, len);
    ASSERT_STREQ("test\\\"test", s);
    sds dst = sdsempty();
    bool rc = sds_json_unescape(s, sdslen(s), &dst);
    ASSERT_TRUE(rc);
    ASSERT_STREQ(str, dst);
    ASSERT_EQ(strlen(dst), sdslen(dst));
    sdsfree(s);
    sdsfree(dst);
}
