/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Linked list implementation
 */

#include "src/lib/list/shuffle.h"

#include "src/lib/list/list.h"
#include "src/lib/mem.h"
#include "src/lib/random.h"

#include <errno.h>

/**
 * Shuffles the list using Fisher-Yates algorithm.
 * Optimized for doubly-linked list: reconstructs both next and prev pointers
 * @param l list
 * @return true on success, else false
 */
bool list_shuffle(struct t_list *l) {
    if (l->length < 2) {
        return true;
    }
    // Convert linked list to array and shuffle
    struct t_list_node **node_array = list_shuffle_to_array(l);
    if (node_array == NULL) {
        MYMPD_LOG_ERROR(NULL, "Error creating temporary array for shuffling the list");
        return false;
    }

    // Reconstruct the doubly-linked list with both next and prev pointers
    for (unsigned i = 0; i < l->length; i++) {
        node_array[i]->next = (i < l->length - 1) ? node_array[i + 1] : NULL;
        node_array[i]->prev = (i > 0) ? node_array[i - 1] : NULL;
    }

    // Update head and tail
    l->head = node_array[0];
    l->tail = node_array[l->length - 1];

    // Free temporary array
    void *node_array_ptr = (void *)node_array;
    FREE_PTR(node_array_ptr);

    return true;
}

/**
 * Shuffles the list using Fisher-Yates algorithm.
 * Optimized for doubly-linked list: reconstructs both next and prev pointers
 * @param l list
 * @return NULL for an empty list, otherwise an array of shuffled list nodes.
 */
struct t_list_node **list_shuffle_to_array(struct t_list *l) {
    if (l->length == 0) {
        return NULL;
    }
    // Convert linked list to array for faster shuffling
    struct t_list_node **node_array = (struct t_list_node **)malloc_assert_count(l->length, sizeof(struct t_list_node *));
    struct t_list_node *current = l->head;
    for (unsigned i = 0; i < l->length; i++) {
        node_array[i] = current;
        current = current->next;
    }

    if (l->length < 2) {
        return node_array;
    }

    // Fisher-Yates shuffle
    errno = 0;
    for (unsigned i = l->length - 1; i > 0; i--) {
        // Generate a random number between 0 and i (inclusive)
        unsigned j = randrange_fast(0, i + 1);
        if (errno != 0) {
            void *node_array_ptr = (void *)node_array;
            FREE_PTR(node_array_ptr);
            return NULL;
        }
        // Swap nodes
        struct t_list_node *temp = node_array[i];
        node_array[i] = node_array[j];
        node_array[j] = temp;
    }

    return node_array;
}
