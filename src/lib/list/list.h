/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Linked list implementation
 */

#ifndef MYMPD_LIST_H
#define MYMPD_LIST_H

#include "dist/sds/sds.h"

#include <stdbool.h>

/**
 * List node struct holding list key/value and additional data
 */
struct t_list_node {
    sds key;                   //!< key string
    sds value_p;               //!< string value
    int64_t value_i;           //!< int64 value
    void *user_data;           //!< custom data pointer
    struct t_list_node *next;  //!< pointer to next node
    struct t_list_node *prev;  //!< pointer to previous node
};

/**
 * List struct itself
 */
struct t_list {
    unsigned length_max;       //!< maximum length of the list
    unsigned length;           //!< length of the list
    struct t_list_node *head;  //!< pointer to first node
    struct t_list_node *tail;  //!< pointer to last node
};

/**
 * Definition of user data callback
 */
typedef void (*list_free_user_data_callback) (struct t_list_node *current);

/**
 * Definition of list to line callback
 */
typedef sds (*list_node_to_line_callback) (sds buffer, struct t_list_node *current, bool newline);

struct t_list *list_new(void);
struct t_list *list_dup(struct t_list *l);
bool list_append(struct t_list *dst, struct t_list *src);
void list_init(struct t_list *l);
void list_clear(struct t_list *l);
void list_free(struct t_list *l);
void list_free_void(void *l);
void list_clear_user_data(struct t_list *l, list_free_user_data_callback free_cb);
void list_free_user_data(struct t_list *l, list_free_user_data_callback free_cb);
void list_free_cb_ignore_user_data(struct t_list_node *current);
void list_free_cb_sds_user_data(struct t_list_node *current);
void list_free_cb_ptr_user_data(struct t_list_node *current);
void *list_node_free_user_data(struct t_list_node *n, list_free_user_data_callback free_cb);
void *list_node_free(struct t_list_node *n);

bool list_push(struct t_list *l, const char *key, int64_t value_i,
        const char *value_p, void *user_data);
bool list_push_len(struct t_list *l, const char *key, size_t key_len, int64_t value_i,
        const char *value_p, size_t value_len, void *user_data);
bool list_insert(struct t_list *l, const char *key, int64_t value_i,
        const char *value_p, void *user_data);

bool list_replace(struct t_list *l, unsigned idx, const char *key, int64_t value_i,
        const char *value_p, void *user_data);
bool list_replace_len(struct t_list *l, unsigned idx, const char *key, size_t key_len, int64_t value_i,
        const char *value_p, size_t value_len, void *user_data);
bool list_replace_user_data(struct t_list *l, unsigned idx, const char *key, int64_t value_i,
        const char *value_p, void *user_data, list_free_user_data_callback free_cb);
bool list_replace_len_user_data(struct t_list *l, unsigned idx, const char *key, size_t key_len, int64_t value_i,
        const char *value_p, size_t value_len, void *user_data, list_free_user_data_callback free_cb);

void list_crop(struct t_list *l, unsigned length, list_free_user_data_callback free_cb);

bool list_move_node(struct t_list *l, unsigned from, unsigned to);

unsigned list_get_node_idx(const struct t_list *l, const char *key);
struct t_list_node *list_get_node(const struct t_list *l, const char *key);
struct t_list_node *list_get_node_by_key_value_p(const struct t_list *l, const char *key, const char *value_p);
struct t_list_node *list_node_at(const struct t_list *l, unsigned idx);
struct t_list_node *list_shift_first(struct t_list *l);
struct t_list_node *list_node_extract_at(struct t_list *l, unsigned idx);
struct t_list_node *list_node_extract(struct t_list *l, struct t_list_node *node);

bool list_remove_node(struct t_list *l, unsigned idx);
bool list_remove_node_user_data(struct t_list *l, unsigned idx, list_free_user_data_callback free_cb);
bool list_remove_node_by_key(struct t_list *l, const char *key);
bool list_remove_node_by_key_user_data(struct t_list *l, const char *key, list_free_user_data_callback free_cb);
bool list_remove_node_by_key_value_p_user_data(struct t_list *l, const char *key, const char *value_p,
        list_free_user_data_callback free_cb);

bool list_write_to_disk(sds filepath, struct t_list *l, list_node_to_line_callback node_to_line_cb);

#endif
