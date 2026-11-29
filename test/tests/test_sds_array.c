/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/random.h"
#include "src/lib/sds/sds_array.h"
#include "src/lib/utf8_wrapper.h"

UTEST(sds_array, test_sds_array_push) {
    struct t_sds_array *array = sds_array_new(0);
    ASSERT_EQ(array->length, 0U);
    unsigned capacity = 16;
    ASSERT_EQ(array->capacity, capacity);
    unsigned len = 2000;

    for (unsigned i = 0; i < len; i++) {
        sds s = sdscatprintf(sdsempty(), "test-%u", i);
        ASSERT_TRUE(sds_array_push(array, s));
    }
    ASSERT_EQ(array->length, len);
    ASSERT_GE(array->capacity, array->length);
    for (unsigned i = 0; i < len; i++) {
        sds s = sdscatprintf(sdsempty(), "test-%u", i);
        ASSERT_STREQ(s, array->items[i]);
        sdsfree(s);
    }
    sds_array_clear(array);
    ASSERT_EQ(array->length, 0U);
    ASSERT_GE(array->capacity, array->length);

    ASSERT_TRUE(sds_array_push(array, sdsnew("test")));
    sds_array_free(array);
}

UTEST(sds_array, test_sds_array_push_copy_helpers) {
    struct t_sds_array *array = sds_array_new(0);
    ASSERT_TRUE(sds_array_push_cstr(array, "copied c string"));

    sds source = sdsnew("copied SDS");
    ASSERT_TRUE(sds_array_push_sdsdup(array, source));
    sdsfree(source);

    ASSERT_STREQ(array->items[0], "copied c string");
    ASSERT_STREQ(array->items[1], "copied SDS");
    sds_array_free(array);
}

UTEST(sds_array, test_sds_array_push_capacity_limit) {
    unsigned max_capacity = UINT_MAX;
    struct t_sds_array at_limit = {
        .length = max_capacity,
        .capacity = max_capacity,
        .items = NULL,
    };
    sds item = sdsnew("too large");
    ASSERT_FALSE(sds_array_push(&at_limit, item));
    ASSERT_FALSE(sds_array_push_cstr(&at_limit, "too large"));
    ASSERT_FALSE(sds_array_push_sdsdup(&at_limit, item));
    sdsfree(item);

    unsigned growth_limit = (2U * ((max_capacity - 8U) / 3U)) + 2U;
    struct t_sds_array growth_would_exceed_limit = {
        .length = growth_limit,
        .capacity = growth_limit,
        .items = NULL,
    };
    item = sdsnew("growth limit");
    ASSERT_FALSE(sds_array_push(&growth_would_exceed_limit, item));
    sdsfree(item);
}

UTEST(sds_array, test_sds_array_shuffle) {
    unsigned len = 2000;
    struct t_sds_array *array = sds_array_new(0);
    for (unsigned i = 0; i < len; i++) {
        sds s = sdscatprintf(sdsempty(), "test-%u", i);
        ASSERT_TRUE(sds_array_push(array, s));
    }
    bool rc = sds_array_shuffle(array);
    ASSERT_TRUE(rc);
    unsigned eq = 0;
    for (unsigned i = 0; i < len; i++) {
        sds s = sdscatprintf(sdsempty(), "test-%u", i);
        if (strcmp(array->items[i], s) == 0) {
            eq++;
        }
        sdsfree(s);
    }
    ASSERT_NE(eq, len);

    ASSERT_EQ(array->length, len);
    ASSERT_GE(array->capacity, array->length);

    sds_array_clear(array);
    rc = sds_array_shuffle(array);
    ASSERT_TRUE(rc);

    sds_array_free(array);
}

UTEST(sds_array, test_sds_array_sort) {
    unsigned len = 2000;
    struct t_sds_array *array = sds_array_new(0);

    char buffer1[101];
    for (unsigned i = 0; i < len; i++) {
        randstring(buffer1, 100);
        ASSERT_TRUE(sds_array_push(array, sdsnew(buffer1)));
    }
    bool rc = sds_array_sort(array, false);
    ASSERT_TRUE(rc);

    for (unsigned i = 0; i < len; i++) {
        for (unsigned j = i + 1; j < len; j++) {
            ASSERT_LE(utf8_wrap_casecmp(array->items[i], sdslen(array->items[i]), array->items[j], sdslen(array->items[j])), 0);
        }
    }
    ASSERT_EQ(array->length, len);
    ASSERT_GE(array->capacity, array->length);

    sds_array_free(array);
}

UTEST(sds_array, split_preserves_empty_tokens) {
    const char input[] = ",alpha,,beta,";
    struct t_sds_array *array = sds_array_split(input, sizeof(input) - 1, ",", 1, false);

    ASSERT_TRUE(array != NULL);
    ASSERT_EQ(array->length, 5U);
    ASSERT_STREQ(array->items[0], "");
    ASSERT_STREQ(array->items[1], "alpha");
    ASSERT_STREQ(array->items[2], "");
    ASSERT_STREQ(array->items[3], "beta");
    ASSERT_STREQ(array->items[4], "");
    sds_array_free(array);
}

UTEST(sds_array, split_multi_byte_separator) {
    const char input[] = "one<->two<->three";
    struct t_sds_array *array = sds_array_split(input, sizeof(input) - 1, "<->", 3, false);

    ASSERT_TRUE(array != NULL);
    ASSERT_EQ(array->length, 3U);
    ASSERT_STREQ(array->items[0], "one");
    ASSERT_STREQ(array->items[1], "two");
    ASSERT_STREQ(array->items[2], "three");
    sds_array_free(array);
}

UTEST(sds_array, split_trims_whitespace) {
    const char input[] = "\t alpha \r,\n beta gamma \f";
    struct t_sds_array *array = sds_array_split(input, sizeof(input) - 1, ",", 1, true);

    ASSERT_TRUE(array != NULL);
    ASSERT_EQ(array->length, 2U);
    ASSERT_STREQ(array->items[0], "alpha");
    ASSERT_STREQ(array->items[1], "beta gamma");
    sds_array_free(array);
}

UTEST(sds_array, split_without_match_and_invalid_input) {
    const char input[] = "abc";
    struct t_sds_array *array = sds_array_split(input, sizeof(input) - 1, "long", 4, false);

    ASSERT_TRUE(array != NULL);
    ASSERT_EQ(array->length, 1U);
    ASSERT_STREQ(array->items[0], "abc");
    sds_array_free(array);

    ASSERT_TRUE(sds_array_split(input, 0, ",", 1, false) == NULL);
    ASSERT_TRUE(sds_array_split(input, sizeof(input) - 1, ",", 0, false) == NULL);
}
