/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/list/list.h"
#include "src/lib/mem.h"

#include <limits.h>
#include <stdio.h>
#include <string.h>

static unsigned freed_user_data_count;

static void test_list_user_data_free_cb(struct t_list_node *current) {
    (void)current;
    freed_user_data_count++;
}

static void test_list_user_data_free_ptr_cb(struct t_list_node *current) {
    FREE_PTR(current->user_data);
    freed_user_data_count++;
}

UTEST(list, test_list_push) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    list_push(&test_list, "last", 6, "value6", NULL);
    expected_len++;
    ASSERT_STREQ("last", test_list.tail->key);
    current = list_node_at(&test_list, test_list.length - 1);
    ASSERT_STREQ(current->key, test_list.tail->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_max_size) {
    struct t_list at_limit = {
        .length = UINT_MAX,
        .head = NULL,
        .tail = NULL,
    };
    ASSERT_FALSE(list_push_len(&at_limit, "key", 3, 0, NULL, 0, NULL));
    ASSERT_FALSE(list_insert(&at_limit, "key", 0, NULL, NULL));
    ASSERT_EQ(at_limit.length, UINT_MAX);

    struct t_list dst = {
        .length = UINT_MAX - 1U,
        .head = NULL,
        .tail = NULL,
    };
    struct t_list src = {
        .length = 2,
        .head = NULL,
        .tail = NULL,
    };
    ASSERT_FALSE(list_append(&dst, &src));
    ASSERT_EQ(dst.length, UINT_MAX - 1U);
}

UTEST(list, test_list_insert) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    list_insert(&test_list, "first", -1, "value-1", NULL);
    expected_len++;
    ASSERT_STREQ("first", test_list.head->key);
    current = list_node_at(&test_list, 0);
    ASSERT_STREQ(current->key, test_list.head->key);

    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_insert_empty) {
    struct t_list test_list;
    list_init(&test_list);

    list_insert(&test_list, "first", -1, "value-1", NULL);
    unsigned expected_len = 1;
    ASSERT_STREQ("first", test_list.head->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_remove_node) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);

    struct t_list_node *current;
    //remove middle item
    list_remove_node(&test_list, 3);
    current = list_node_at(&test_list, 4);
    ASSERT_STREQ("key5", current->key);
    expected_len--;
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    //remove last item
    list_remove_node(&test_list, test_list.length - 1);
    ASSERT_STREQ("key4", test_list.tail->key);
    expected_len--;
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    //remove first item
    list_remove_node(&test_list, 0);
    ASSERT_STREQ("key1", test_list.head->key);
    expected_len--;
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_remove_nody_by_key) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);

    struct t_list_node *current;
    //remove middle item
    list_remove_node_by_key(&test_list, "key3");
    current = list_node_at(&test_list, 3);
    ASSERT_STREQ("key4", current->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len - 1), true);

    list_clear(&test_list);
}

UTEST(list, test_list_remove_by_key_keeps_borrowed_user_data) {
    struct t_list test_list;
    list_init(&test_list);
    int borrowed_data = 42;
    ASSERT_TRUE(list_push(&test_list, "borrowed", 0, "value", &borrowed_data));

    ASSERT_TRUE(list_remove_node_by_key(&test_list, "borrowed"));
    ASSERT_EQ(borrowed_data, 42);
    list_clear(&test_list);
}

UTEST(list, test_list_replace) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    //replace middle item
    list_replace(&test_list, 4, "replace0", 0, NULL, NULL);
    current = list_node_at(&test_list, 4);
    ASSERT_STREQ("replace0", current->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    //replace last item
    list_replace(&test_list, test_list.length - 1, "replace1", 0, NULL, NULL);
    ASSERT_STREQ("replace1", test_list.tail->key);
    current = list_node_at(&test_list, 5);
    ASSERT_STREQ(current->key, test_list.tail->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    //replace first item
    list_replace(&test_list, 0, "replace2", 0, NULL, NULL);
    ASSERT_STREQ("replace2", test_list.head->key);
    current = list_node_at(&test_list, 0);
    ASSERT_STREQ(current->key, test_list.head->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_replace_user_data_accepts_null_value_p) {
    struct t_list test_list;
    list_init(&test_list);
    ASSERT_TRUE(list_push(&test_list, "replace", 1, "old", NULL));

    ASSERT_TRUE(list_replace_user_data(&test_list, 0, "replacement", 2, NULL, NULL, NULL));
    ASSERT_TRUE(test_list.head->value_p == NULL);

    list_clear(&test_list);
}

UTEST(list, test_list_move_node_4_2) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    list_move_node(&test_list, 4, 2);
    current = list_node_at(&test_list, 2);
    ASSERT_STREQ("key4", current->key);

    current = list_node_at(&test_list, 4);
    ASSERT_STREQ("key3", current->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_move_node_4_3) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    list_move_node(&test_list, 4, 3);
    current = list_node_at(&test_list, 3);
    ASSERT_STREQ("key4", current->key);

    current = list_node_at(&test_list, 4);
    ASSERT_STREQ("key3", current->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_move_node_2_4) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    list_move_node(&test_list, 2, 4);
    current = list_node_at(&test_list, 4);
    ASSERT_STREQ("key2", current->key);

    current = list_node_at(&test_list, 2);
    ASSERT_STREQ("key3", current->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_move_node_2_3) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    list_move_node(&test_list, 2, 3);
    current = list_node_at(&test_list, 3);
    ASSERT_STREQ("key2", current->key);

    current = list_node_at(&test_list, 2);
    ASSERT_STREQ("key3", current->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_move_node_to_start) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    list_move_node(&test_list, 1, 0);
    current = list_node_at(&test_list, 0);
    ASSERT_STREQ("key1", current->key);
    ASSERT_STREQ("key1", test_list.head->key);

    current = list_node_at(&test_list, 1);
    ASSERT_STREQ("key0", current->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_move_node_to_end) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    const long last_idx = test_list.length - 1;
    list_move_node(&test_list, 1, last_idx);
    current = list_node_at(&test_list, last_idx);
    ASSERT_STREQ("key1", current->key);
    ASSERT_STREQ("key1", test_list.tail->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_move_node_from_start) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    list_move_node(&test_list, 0, 2);
    current = list_node_at(&test_list, 0);
    ASSERT_STREQ("key1", current->key);
    ASSERT_STREQ("key1", test_list.head->key);

    current = list_node_at(&test_list, 2);
    ASSERT_STREQ("key0", current->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_move_node_from_end) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    const long last_idx = test_list.length - 1;
    list_move_node(&test_list, last_idx, 1);
    current = list_node_at(&test_list, last_idx);
    ASSERT_STREQ("key4", current->key);
    ASSERT_STREQ("key4", test_list.tail->key);

    current = list_node_at(&test_list, 1);
    ASSERT_STREQ("key5", current->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_move_node_from_start_to_end) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    const long last_idx = test_list.length - 1;
    list_move_node(&test_list, 0, last_idx);
    current = list_node_at(&test_list, last_idx);
    ASSERT_STREQ("key0", current->key);
    ASSERT_STREQ("key0", test_list.tail->key);

    current = list_node_at(&test_list, 0);
    ASSERT_STREQ("key1", current->key);
    ASSERT_STREQ("key1", test_list.head->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_move_node_from_end_to_start) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);
    struct t_list_node *current;

    const long last_idx = test_list.length - 1;
    list_move_node(&test_list, last_idx, 0);
    current = list_node_at(&test_list, last_idx);
    ASSERT_STREQ("key4", current->key);
    ASSERT_STREQ("key4", test_list.tail->key);

    current = list_node_at(&test_list, 0);
    ASSERT_STREQ("key5", current->key);
    ASSERT_STREQ("key5", test_list.head->key);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

sds write_disk_cb(sds buffer, struct t_list_node *current, bool newline) {
    buffer = sdscatsds(buffer, current->key);
    if (newline == true) {
        buffer = sdscatlen(buffer, "\n", 1);
    }
    return buffer;
}

UTEST(list, test_list_write_to_disk) {
    init_testenv();

    struct t_list test_list;
    populate_list(&test_list);
    sds filepath = sdsnew("/tmp/mympd-test/state/test_list");
    bool rc = list_write_to_disk(filepath, &test_list, write_disk_cb);
    ASSERT_TRUE(rc);
    unlink(filepath);
    sdsfree(filepath);
    list_clear(&test_list);

    clean_testenv();
}

UTEST(list, test_list_crop_0) {
    struct t_list test_list;
    populate_list(&test_list);

    list_crop(&test_list, 0, NULL);
    ASSERT_EQ(check_list_integrity(&test_list, 0), true);
    ASSERT_TRUE(test_list.tail == NULL);
    ASSERT_TRUE(test_list.head == NULL);

    list_clear(&test_list);
}

UTEST(list, list_user_data_callbacks_on_clear_replace_and_free) {
    int user_data = 42;
    int replacement_data = 43;
    struct t_list test_list;
    list_init(&test_list);
    ASSERT_TRUE(list_push(&test_list, "one", 1, "value", &user_data));
    ASSERT_TRUE(list_push(&test_list, "two", 2, "value", &user_data));

    freed_user_data_count = 0;
    list_clear_user_data(&test_list, test_list_user_data_free_cb);
    ASSERT_EQ(freed_user_data_count, 2U);
    ASSERT_EQ(test_list.length, 0U);
    ASSERT_TRUE(test_list.head == NULL);
    ASSERT_TRUE(test_list.tail == NULL);

    ASSERT_TRUE(list_push(&test_list, "replace", 1, "old", &user_data));
    freed_user_data_count = 0;
    ASSERT_TRUE(list_replace_user_data(&test_list, 0, "replacement", 2, "new", &replacement_data,
        test_list_user_data_free_cb));
    ASSERT_EQ(freed_user_data_count, 1U);
    ASSERT_STREQ(test_list.head->key, "replacement");
    ASSERT_STREQ(test_list.head->value_p, "new");
    ASSERT_EQ(test_list.head->value_i, 2);
    ASSERT_TRUE(test_list.head->user_data == &replacement_data);
    list_clear(&test_list);

    struct t_list *callback_list = list_new();
    ASSERT_TRUE(list_push(callback_list, "callback", 0, NULL, &user_data));
    freed_user_data_count = 0;
    list_free_user_data(callback_list, test_list_user_data_free_cb);
    ASSERT_EQ(freed_user_data_count, 1U);
}

UTEST(list, list_replace_preserves_aliased_user_data) {
    struct t_list callback_list;
    list_init(&callback_list);
    int *callback_data = malloc_assert(sizeof(int));
    *callback_data = 42;
    ASSERT_TRUE(list_push(&callback_list, "callback", 0, "old", callback_data));
    freed_user_data_count = 0;

    ASSERT_TRUE(list_replace_user_data(&callback_list, 0, "callback", 1, "new", callback_data,
        test_list_user_data_free_ptr_cb));
    ASSERT_EQ(freed_user_data_count, 0U);
    ASSERT_EQ(*(int *)callback_list.head->user_data, 42);
    FREE_PTR(callback_data);
    callback_list.head->user_data = NULL;
    list_clear(&callback_list);

    struct t_list default_list;
    list_init(&default_list);
    int *default_data = malloc_assert(sizeof(int));
    *default_data = 84;
    ASSERT_TRUE(list_push(&default_list, "default", 0, "old", default_data));

    ASSERT_TRUE(list_replace_len_user_data(&default_list, 0, "default", 7, 1, "new", 3,
        default_data, NULL));
    ASSERT_EQ(*(int *)default_list.head->user_data, 84);
    FREE_PTR(default_data);
    default_list.head->user_data = NULL;
    list_clear(&default_list);
}

UTEST(list, test_list_crop_zero_calls_user_data_callback) {
    struct t_list test_list;
    list_init(&test_list);
    int borrowed_data = 0;
    ASSERT_TRUE(list_push(&test_list, "one", 0, "value", &borrowed_data));
    ASSERT_TRUE(list_push(&test_list, "two", 0, "value", &borrowed_data));
    freed_user_data_count = 0;

    list_crop(&test_list, 0, test_list_user_data_free_cb);

    ASSERT_EQ(freed_user_data_count, 2U);
    ASSERT_EQ(test_list.length, 0U);
    list_clear(&test_list);
}

UTEST(list, test_list_crop_2) {
    struct t_list test_list;
    populate_list(&test_list);

    list_crop(&test_list, 2, NULL);
    ASSERT_EQ(check_list_integrity(&test_list, 2), true);

    list_clear(&test_list);
}

UTEST(list, test_list_crop_gt_len) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);

    list_crop(&test_list, expected_len + 10, NULL);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_crop_len) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);

    list_crop(&test_list, expected_len, NULL);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_append) {
    struct t_list src;
    unsigned expected_len = populate_list(&src);
    struct t_list dst;
    list_init(&dst);

    list_append(&dst, &src);
    ASSERT_EQ(check_list_integrity(&dst, expected_len), true);
    list_append(&dst, &src);
    ASSERT_EQ(check_list_integrity(&dst, expected_len * 2), true);

    list_clear(&src);
    list_clear(&dst);
}

UTEST(list, test_list_dup) {
    struct t_list src;
    unsigned expected_len = populate_list(&src);

    struct t_list *new = list_dup(&src);
    ASSERT_EQ(check_list_integrity(new, expected_len), true);

    list_clear(&src);
    list_free(new);
}

UTEST(list, test_list_get_node_idx) {
    struct t_list test_list;
    populate_list(&test_list);

    unsigned idx = list_get_node_idx(&test_list, "key4");
    ASSERT_EQ(idx, 4U);

    list_clear(&test_list);
}

UTEST(list, test_list_get_node) {
    struct t_list test_list;
    populate_list(&test_list);

    struct t_list_node *node = list_get_node(&test_list, "key4");
    ASSERT_EQ(node->value_i, 4U);

    list_clear(&test_list);
}

UTEST(list, test_list_get_and_remove_node_by_key_value_p) {
    struct t_list test_list;
    list_init(&test_list);
    int first_data = 1;
    int second_data = 2;
    ASSERT_TRUE(list_push(&test_list, "same", 0, "first", &first_data));
    ASSERT_TRUE(list_push(&test_list, "same", 0, "second", &second_data));
    ASSERT_TRUE(list_push(&test_list, "same", 0, NULL, NULL));

    struct t_list_node *node = list_get_node_by_key_value_p(&test_list, "same", "second");
    ASSERT_TRUE(node != NULL);
    ASSERT_STREQ(node->value_p, "second");
    ASSERT_TRUE(node->user_data == &second_data);
    node = list_get_node_by_key_value_p(&test_list, "same", NULL);
    ASSERT_TRUE(node != NULL);
    ASSERT_TRUE(node->value_p == NULL);

    freed_user_data_count = 0;
    ASSERT_TRUE(list_remove_node_by_key_value_p_user_data(&test_list, "same", "second",
        test_list_user_data_free_cb));
    ASSERT_EQ(freed_user_data_count, 1U);
    ASSERT_EQ(test_list.length, 2U);
    node = list_get_node_by_key_value_p(&test_list, "same", "first");
    ASSERT_TRUE(node != NULL);
    ASSERT_TRUE(node->user_data == &first_data);
    ASSERT_TRUE(list_get_node_by_key_value_p(&test_list, "same", "missing") == NULL);

    list_clear(&test_list);
}

UTEST(list, test_list_node_at) {
    struct t_list test_list;
    populate_list(&test_list);

    struct t_list_node *node = list_node_at(&test_list, 4);
    ASSERT_EQ(node->value_i, 4U);

    list_clear(&test_list);
}

UTEST(list, test_list_shift_first) {
    struct t_list test_list;
    populate_list(&test_list);

    struct t_list_node *node;
    int i = 0;
    while ((node = list_shift_first(&test_list)) != NULL) {
        ASSERT_EQ(node->value_i, i);
        i++;
        list_node_free(node);
    }
    ASSERT_EQ(test_list.length, 0U);

    list_clear(&test_list);
}

UTEST(list, test_list_node_extract_at) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);

    // Extract first node
    struct t_list_node *node = list_node_extract_at(&test_list, 0);
    ASSERT_FALSE(node == NULL);
    list_node_free(node);
    expected_len--;
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);
    

    // Extract last node
    node = list_node_extract_at(&test_list, expected_len -1);
    ASSERT_FALSE(node == NULL);
    list_node_free(node);
    expected_len--;
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    // Extracted middle node
    node = list_node_extract_at(&test_list, 2);
    ASSERT_FALSE(node == NULL);
    list_node_free(node);
    expected_len--;
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_node_extract) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);

    // Extract first node
    struct t_list_node *node = list_node_extract(&test_list, test_list.head);
    ASSERT_FALSE(node == NULL);
    list_node_free(node);
    expected_len--;
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);
    

    // Extract last node
    node = list_node_extract(&test_list, test_list.tail);
    ASSERT_FALSE(node == NULL);
    list_node_free(node);
    expected_len--;
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    // Extracted middle node
    struct t_list_node *get = list_node_at(&test_list, 2);

    node = list_node_extract(&test_list, get);
    ASSERT_FALSE(node == NULL);
    ASSERT_TRUE(node == get);
    list_node_free(node);
    expected_len--;
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

static bool test_list_has_populate_order(const struct t_list *l) {
    unsigned idx = 0;
    for (const struct t_list_node *current = l->head; current != NULL; current = current->next) {
        char expected[16];
        snprintf(expected, sizeof(expected), "key%u", idx);
        if (strcmp(current->key, expected) != 0) {
            return false;
        }
        idx++;
    }
    return idx == l->length;
}

UTEST(list, test_list_node_extract_at_out_of_range) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);

    ASSERT_TRUE(list_node_extract_at(&test_list, expected_len) == NULL);
    ASSERT_TRUE(list_node_extract_at(&test_list, expected_len + 5) == NULL);
    ASSERT_EQ(test_list.length, expected_len);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);
    ASSERT_TRUE(test_list_has_populate_order(&test_list));
    list_clear(&test_list);

    struct t_list empty;
    list_init(&empty);
    ASSERT_TRUE(list_node_extract_at(&empty, 0) == NULL);
    ASSERT_EQ(empty.length, 0U);
    ASSERT_EQ(check_list_integrity(&empty, 0), true);
    list_clear(&empty);
}

UTEST(list, test_list_move_node_invalid_args_keep_order) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);

    ASSERT_FALSE(list_move_node(&test_list, expected_len, 0));
    ASSERT_TRUE(test_list_has_populate_order(&test_list));
    ASSERT_FALSE(list_move_node(&test_list, 0, expected_len));
    ASSERT_TRUE(test_list_has_populate_order(&test_list));
    ASSERT_FALSE(list_move_node(&test_list, expected_len + 5, 1));
    ASSERT_TRUE(test_list_has_populate_order(&test_list));
    ASSERT_FALSE(list_move_node(&test_list, 2, 2));
    ASSERT_TRUE(test_list_has_populate_order(&test_list));
    ASSERT_FALSE(list_move_node(NULL, 0, 1));
    ASSERT_EQ(test_list.length, expected_len);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);

    list_clear(&test_list);
}

UTEST(list, test_list_remove_node_by_key_missing) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);

    ASSERT_FALSE(list_remove_node_by_key(&test_list, "missing"));
    ASSERT_FALSE(list_remove_node_by_key(&test_list, "key"));
    ASSERT_EQ(test_list.length, expected_len);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);
    ASSERT_TRUE(test_list_has_populate_order(&test_list));

    list_clear(&test_list);
}

UTEST(list, test_list_remove_node_by_key_value_p_missing) {
    struct t_list test_list;
    list_init(&test_list);
    ASSERT_TRUE(list_push(&test_list, "same", 1, "first", NULL));
    ASSERT_TRUE(list_push(&test_list, "other", 2, "second", NULL));

    ASSERT_FALSE(list_remove_node_by_key_value_p_user_data(&test_list, "missing", "first",
        list_free_cb_ignore_user_data));
    ASSERT_FALSE(list_remove_node_by_key_value_p_user_data(&test_list, "same", "second",
        list_free_cb_ignore_user_data));
    ASSERT_EQ(test_list.length, 2U);
    ASSERT_EQ(check_list_integrity(&test_list, 2), true);
    ASSERT_TRUE(list_get_node_by_key_value_p(&test_list, "same", "first") != NULL);
    ASSERT_TRUE(list_get_node_by_key_value_p(&test_list, "other", "second") != NULL);

    list_clear(&test_list);
}

UTEST(list, test_list_append_to_self) {
    struct t_list test_list;
    unsigned expected_len = populate_list(&test_list);

    ASSERT_FALSE(list_append(&test_list, &test_list));
    ASSERT_EQ(test_list.length, expected_len);
    ASSERT_EQ(check_list_integrity(&test_list, expected_len), true);
    ASSERT_TRUE(test_list_has_populate_order(&test_list));

    list_clear(&test_list);
}
