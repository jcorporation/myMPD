/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/list/list.h"
#include "src/lib/list/shuffle.h"
#include "src/lib/mem.h"

#include <string.h>


UTEST(list_shuffle, test_empty_list_shuffle) {
    struct t_list *test_list = list_new();

    ASSERT_TRUE(list_shuffle(test_list));
    ASSERT_TRUE(list_shuffle_to_array(test_list) == NULL);

    list_free(test_list);
}

UTEST(list_shuffle, test_list_large_shuffle) {
    struct t_list *test_list = list_new();
    unsigned expected_len = populate_large_list(test_list, true, 25000);

    unsigned eq = 0;
    unsigned pos = 0;
    struct t_list_node *current = test_list->head;
    while (current != NULL) {
        if (current->value_i == pos) {
            // Node is on original position
            eq++;
        }
        current = current->next;
        pos++;
    }
    ASSERT_LT(eq, 10U); // Max 10 nodes with the same position
    ASSERT_EQ(check_list_integrity(test_list, expected_len), true);

    list_free(test_list);
}

UTEST(list_shuffle, test_single_element_list_shuffle) {
    struct t_list *test_list = list_new();
    ASSERT_TRUE(list_push(test_list, "key1", 1, "value1", NULL));
    struct t_list_node *node = test_list->head;

    ASSERT_TRUE(list_shuffle(test_list));
    ASSERT_EQ(test_list->length, 1U);
    ASSERT_TRUE(test_list->head == node);
    ASSERT_TRUE(test_list->tail == node);
    ASSERT_TRUE(node->prev == NULL);
    ASSERT_TRUE(node->next == NULL);
    ASSERT_EQ(check_list_integrity(test_list, 1), true);

    struct t_list_node **node_array = list_shuffle_to_array(test_list);
    ASSERT_TRUE(node_array != NULL);
    ASSERT_TRUE(node_array[0] == node);
    FREE_PTR(node_array);

    list_free(test_list);
}

UTEST(list_shuffle, test_two_element_list_shuffle_links) {
    struct t_list *test_list = list_new();
    ASSERT_TRUE(list_push(test_list, "key1", 1, NULL, NULL));
    ASSERT_TRUE(list_push(test_list, "key2", 2, NULL, NULL));

    for (unsigned i = 0; i < 20; i++) {
        ASSERT_TRUE(list_shuffle(test_list));
        ASSERT_EQ(check_list_integrity(test_list, 2), true);
        ASSERT_TRUE(test_list->head->prev == NULL);
        ASSERT_TRUE(test_list->head->next == test_list->tail);
        ASSERT_TRUE(test_list->tail->prev == test_list->head);
        ASSERT_TRUE(test_list->tail->next == NULL);
        ASSERT_TRUE(
            (strcmp(test_list->head->key, "key1") == 0 && strcmp(test_list->tail->key, "key2") == 0) ||
            (strcmp(test_list->head->key, "key2") == 0 && strcmp(test_list->tail->key, "key1") == 0));
    }

    list_free(test_list);
}
