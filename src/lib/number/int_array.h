/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Integer array functions
 */

#ifndef MYMPD_INT_ARRAY_H
#define MYMPD_INT_ARRAY_H

#include <stdbool.h>
#include <stdint.h>
#include <stdlib.h>

/**
 * Struct representing a dynamic array of int64 values
 */
struct t_int_array {
    unsigned length;     //!< Current number of elements in the array
    unsigned capacity;   //!< Maximum number of elements the array can hold before resizing
    int64_t *items;      //!< Pointer to the array of int64 values
};

struct t_int_array *int_array_new(unsigned capacity);
void int_array_init(struct t_int_array *array, unsigned capacity);
void int_array_clear(struct t_int_array *array);
void int_array_free(struct t_int_array *array);

bool int_array_push(struct t_int_array *array, int64_t i);

bool int_array_shuffle(struct t_int_array *array);
bool int_array_sort(struct t_int_array *array, bool desc);
/** Returns the value at idx, or 0 if array is NULL or idx is out of bounds. */
int64_t int_array_node_at(const struct t_int_array *array, unsigned idx);
struct t_int_array *int_array_split(const char *str, size_t len, const char *sep, size_t seplen, bool trim);

#endif
