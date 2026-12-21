/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Array functions for sds strings
 */

#ifndef MYMPD_SDS_ARRAY_H
#define MYMPD_SDS_ARRAY_H

#include "dist/sds/sds.h"

#include <stdbool.h>

/**
 * Struct representing a dynamic array of sds strings
 */
struct t_sds_array {
    unsigned length;     //!< Current number of elements in the array
    unsigned capacity;   //!< Maximum number of elements the array can hold before resizing
    sds *items;          //!< Pointer to the array of sds strings
};

struct t_sds_array *sds_array_new(unsigned capacity);
void sds_array_init(struct t_sds_array *array, unsigned capacity);
void sds_array_clear(struct t_sds_array *array);
void sds_array_free(struct t_sds_array *array);

bool sds_array_push(struct t_sds_array *array, sds s);
bool sds_array_push_cstr(struct t_sds_array *array, const char *str);
bool sds_array_push_cstr_len(struct t_sds_array *array, const char *str, size_t len);
bool sds_array_push_sdsdup(struct t_sds_array *array, sds s);

bool sds_array_shuffle(struct t_sds_array *array);
bool sds_array_sort(struct t_sds_array *array, bool desc);

sds sds_array_node_at(const struct t_sds_array *array, unsigned idx);
bool sds_array_contains(const struct t_sds_array *playlists, const char *str);

struct t_sds_array *sds_array_split(const char *str, size_t len, const char *sep, size_t seplen, bool trim);

#endif
