/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/mem.h"
#include "src/lib/utf8_wrapper.h"

static const char *utf8_str_valid = "Abc123";
static const char *utf8_str_valid_unicode = "M\xc3\xbc";
static const char *utf8_str_invalid = "\xf0\x28\x8c\x28";
static const char *utf8_str_truncated = "\xf0\x9f";

UTEST(utf8wrap, test_utf8_wrap_validate) {
    size_t len = strlen(utf8_str_valid);
    bool rc = utf8_wrap_validate(utf8_str_valid, len);
    ASSERT_TRUE(rc);

    len = strlen(utf8_str_valid_unicode);
    ASSERT_TRUE(utf8_wrap_validate(utf8_str_valid_unicode, len));

    len = strlen(utf8_str_invalid);
    #ifdef MYMPD_ENABLE_UTF8
        ASSERT_FALSE(utf8_wrap_validate(utf8_str_invalid, len));
        ASSERT_FALSE(utf8_wrap_validate(utf8_str_truncated, strlen(utf8_str_truncated)));
    #else
        ASSERT_TRUE(utf8_wrap_validate(utf8_str_invalid, len));
        ASSERT_TRUE(utf8_wrap_validate(utf8_str_truncated, strlen(utf8_str_truncated)));
    #endif
}

UTEST(utf8wrap, utf8_wrap_casefold) {
    size_t newlen;
    size_t len = strlen(utf8_str_valid);
    char *lower = utf8_wrap_casefold(utf8_str_valid, len, &newlen);
    ASSERT_EQ(len, newlen);
    ASSERT_STREQ(lower, "abc123");
    FREE_PTR(lower);

    len = strlen(utf8_str_invalid);
    lower = utf8_wrap_casefold(utf8_str_invalid, len, &newlen);
    ASSERT_EQ(len, newlen);
    ASSERT_STREQ(lower, utf8_str_invalid);
    FREE_PTR(lower);
}

UTEST(utf8wrap, utf8_wrap_normalize) {
    size_t newlen;
    size_t len = strlen(utf8_str_valid);
    char *lower = utf8_wrap_normalize(utf8_str_valid, len, &newlen);
    ASSERT_EQ(len, newlen);
    ASSERT_STREQ(lower, "abc123");
    FREE_PTR(lower);

    len = strlen(utf8_str_invalid);
    lower = utf8_wrap_normalize(utf8_str_invalid, len, &newlen);
    ASSERT_EQ(len, newlen);
    ASSERT_STREQ(lower, utf8_str_invalid);
    FREE_PTR(lower);
}

UTEST(utf8wrap, utf8_wrap_casecmp) {
    errno = 0;
    size_t len = strlen(utf8_str_valid);
    int rc = utf8_wrap_casecmp(utf8_str_valid, len, "abc123", len);
    ASSERT_EQ(rc, 0);
    ASSERT_EQ(errno, 0);

    errno = 0;
    rc = utf8_wrap_casecmp(utf8_str_valid, len, "abc", 3);
    ASSERT_NE(rc, 0);
    ASSERT_EQ(errno, 0);

    errno = 0;
    len = strlen(utf8_str_invalid);
    rc = utf8_wrap_casecmp("abc", 3, utf8_str_invalid, len);
    #ifdef MYMPD_ENABLE_UTF8
        ASSERT_EQ(rc, 0);
        ASSERT_EQ(errno, EINVAL);
    #else
        ASSERT_NE(rc, 0);
    #endif

    errno = 0;
    rc = utf8_wrap_casecmp(utf8_str_truncated, strlen(utf8_str_truncated), "ab", 2);
    #ifdef MYMPD_ENABLE_UTF8
        ASSERT_EQ(rc, 0);
        ASSERT_EQ(errno, EINVAL);
    #else
        ASSERT_NE(rc, 0);
    #endif

    errno = 0;
    rc = utf8_wrap_casecmp(utf8_str_invalid, len, "abc", 3);
    #ifdef MYMPD_ENABLE_UTF8
        ASSERT_EQ(rc, 0);
        ASSERT_EQ(errno, EINVAL);
    #else
        ASSERT_NE(rc, 0);
    #endif
}
