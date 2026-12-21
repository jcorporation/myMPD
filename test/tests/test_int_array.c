/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

#include "dist/utest/utest.h"
#include "src/lib/number/int_array.h"

#include <stdint.h>
#include <string.h>

UTEST(int_array, push_sort_and_access) {
    struct t_int_array *array = int_array_new(0);
    ASSERT_TRUE(int_array_push(array, 0));
    ASSERT_TRUE(int_array_push(array, INT64_MAX));
    ASSERT_TRUE(int_array_push(array, -1));
    ASSERT_TRUE(int_array_push(array, INT64_MIN));
    ASSERT_TRUE(int_array_push(array, 1));

    ASSERT_EQ(int_array_node_at(array, 0), 0);
    ASSERT_EQ(int_array_node_at(array, array->length), 0);

    ASSERT_TRUE(int_array_sort(array, false));
    ASSERT_EQ(array->items[0], INT64_MIN);
    ASSERT_EQ(array->items[1], -1);
    ASSERT_EQ(array->items[2], 0);
    ASSERT_EQ(array->items[3], 1);
    ASSERT_EQ(array->items[4], INT64_MAX);

    ASSERT_TRUE(int_array_sort(array, true));
    ASSERT_EQ(array->items[0], INT64_MAX);
    ASSERT_EQ(array->items[1], 1);
    ASSERT_EQ(array->items[2], 0);
    ASSERT_EQ(array->items[3], -1);
    ASSERT_EQ(array->items[4], INT64_MIN);
    int_array_free(array);
}

UTEST(int_array, shuffle_two_items) {
    struct t_int_array *array = int_array_new(0);
    ASSERT_TRUE(int_array_push(array, 1));
    ASSERT_TRUE(int_array_push(array, 2));

    bool saw_swap = false;
    for (unsigned i = 0; i < 64 && saw_swap == false; i++) {
        ASSERT_TRUE(int_array_shuffle(array));
        saw_swap = array->items[0] == 2;
    }
    ASSERT_TRUE(saw_swap);
    int_array_free(array);
}

UTEST(int_array, shuffle_preserves_values) {
    const unsigned len = 128;
    struct t_int_array *array = int_array_new(0);
    for (unsigned i = 0; i < len; i++) {
        ASSERT_TRUE(int_array_push(array, (int64_t)i));
    }

    ASSERT_TRUE(int_array_shuffle(array));
    bool seen[128] = {false};
    for (unsigned i = 0; i < array->length; i++) {
        int64_t value = array->items[i];
        ASSERT_TRUE(value >= 0 && value < len);
        ASSERT_FALSE(seen[value]);
        seen[value] = true;
    }
    for (unsigned i = 0; i < len; i++) {
        ASSERT_TRUE(seen[i]);
    }

    int_array_free(array);
}

UTEST(int_array, split_trimmed_int64_values) {
    const char *input = " -9223372036854775808, 0, 9223372036854775807 ";
    struct t_int_array *array = int_array_split(input, strlen(input), ",", 1, true);
    ASSERT_FALSE(array == NULL);
    ASSERT_EQ(array->length, 3U);
    ASSERT_EQ(array->items[0], INT64_MIN);
    ASSERT_EQ(array->items[1], 0);
    ASSERT_EQ(array->items[2], INT64_MAX);
    int_array_free(array);
}

UTEST(int_array, split_rejects_invalid_value) {
    const char *input = "12,not-an-int,34";
    struct t_int_array *array = int_array_split(input, strlen(input), ",", 1, true);
    ASSERT_TRUE(array == NULL);
}
