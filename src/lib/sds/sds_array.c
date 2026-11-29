/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Array functions for sds strings
 */

#include "src/lib/sds/sds_array.h"
#include "src/lib/mem.h"

#include "dist/sds/sds.h"
#include "src/lib/random.h"
#include "src/lib/utf8_wrapper.h"

#include <errno.h>
#include <string.h>

// Private definitions
static int sort_compare_asc(const void* a, const void* b);
static int sort_compare_desc(const void* a, const void* b);
static bool sds_array_push_split_token(struct t_sds_array *array, const char *str, size_t len, bool trim);

// Public functions

/**
 * Creates and initializes a new sds array
 * @param capacity Initial capacity of the array (0 for default)
 * @return struct t_sds_array*
 */
struct t_sds_array *sds_array_new(unsigned capacity) {
    struct t_sds_array *array = malloc_assert(sizeof(struct t_sds_array));
    sds_array_init(array, capacity);
    return array;
}

/**
 * Initializes an existing sds array
 * @param array Pointer to the sds array to initialize
 * @param capacity Initial capacity of the array (0 for default)
 */
void sds_array_init(struct t_sds_array *array, unsigned capacity) {
    array->length = 0;
    array->capacity = capacity == 0 ? SDS_ARRAY_START_CAPACITY : capacity;
    array->items = (sds *)malloc_assert_count(array->capacity, sizeof(sds));
}

/**
 * Clears the sds array, freeing all sds strings
 * @param array Pointer to the sds array to clear
 */
void sds_array_clear(struct t_sds_array *array) {
    for (unsigned i = 0; i < array->length; i++) {
        sdsfree(array->items[i]);
    }
    array->length = 0;
}

/**
 * Frees the sds array and all its contents
 * @param array Pointer to the sds array to free
 */
void sds_array_free(struct t_sds_array *array) {
    if (array == NULL) {
        return;
    }
    sds_array_clear(array);
    free((sds)array->items);
    free(array);
}

/**
 * Pushes the sds string to the array
 * @param array Pointer to the sds array
 * @param s Pointer of sds string to push (this function does not copy it)
 * @return bool true on success, false on failure
 */
bool sds_array_push(struct t_sds_array *array, sds s) {
    if (array->length == array->capacity) {
        // Array is too small, resize
        array->capacity = 8 + ((array->capacity / 2) * 3);
        array->items = (sds *)realloc_assert_count((void *)array->items, array->capacity, sizeof(sds));
    }
    array->items[array->length++] = s;
    return true;
}

/**
 * Shuffles the sds array using the Fisher-Yates algorithm
 * @param array Pointer to the sds array
 * @return bool true on success, false on failure
 */
bool sds_array_shuffle(struct t_sds_array *array) {
    if (array->length <= 2) {
        // Nothing to shuffle
        return true;
    }
    // Fisher-Yates shuffle
    errno = 0;
    for (unsigned i = array->length - 1; i > 0; i--) {
        // Generate a random number between 0 and i (inclusive)
        unsigned j = randrange_fast(0, i + 1);
        if (errno != 0) {
            return false;
        }

        // Swap nodes
        sds temp = array->items[i];
        array->items[i] = array->items[j];
        array->items[j] = temp;
    }
    return true;
}

/**
 * Sorts the sds array utf8 aware and case insensitive using qsort
 * @param array Pointer to the sds array
 * @param desc If true, sorts in descending order; otherwise, sorts in ascending order
 * @return bool true on success, false on failure
 */
bool sds_array_sort(struct t_sds_array *array, bool desc) {
    if (array->length <= 1) {
        // Nothing to sort
        return true;
    }
    if (desc == false) {
        qsort((void *)array->items, array->length, sizeof(sds), sort_compare_asc);
    }
    else {
        qsort((void *)array->items, array->length, sizeof(sds), sort_compare_desc);
    }
    return true;
}

/**
 * Returns a pointer to the sds string at the given index in the array
 * @param array Pointer to the sds array
 * @param idx Index of the element to retrieve
 * @return Pointer to the sds string, or NULL if the index is out of bounds
 */
sds sds_array_node_at(const struct t_sds_array *array, unsigned idx) {
    if (idx >= array->length) {
        return NULL;
    }
    return array->items[idx];
}

/**
 * Splits a byte string into owned SDS tokens stored in a dynamic array.
 * @param str Input byte string
 * @param len Input length in bytes
 * @param sep Separator byte string
 * @param seplen Separator length in bytes
 * @param trim If true, trims leading/trailing ASCII whitespace from each token
 * @return Newly allocated array, or NULL for invalid/empty input or allocation failure
 */
struct t_sds_array *sds_array_split(const char *str, size_t len, const char *sep, size_t seplen, bool trim) {
    if (str == NULL || sep == NULL || len == 0 || seplen == 0) {
        return NULL;
    }

    size_t start = 0;
    size_t pos = 0;
    struct t_sds_array *array = sds_array_new(5);

    while (seplen <= len - pos) {
        if (memcmp(str + pos, sep, seplen) == 0) {
            if (sds_array_push_split_token(array, str + start, pos - start, trim) == false) {
                sds_array_free(array);
                return NULL;
            }
            start = pos + seplen;
            pos = start;
        }
        else {
            pos++;
        }
    }

    if (sds_array_push_split_token(array, str + start, len - start, trim) == false) {
        sds_array_free(array);
        return NULL;
    }
    return array;
}

// Internal functions

/**
 * Creates a split token, optionally trims whitespace, and appends it to the array.
 * @param array Destination array
 * @param str Token data
 * @param len Token length
 * @param trim Whether to trim surrounding whitespace
 * @return true on success, false on allocation or append failure
 */
static bool sds_array_push_split_token(struct t_sds_array *array, const char *str, size_t len, bool trim) {
    sds token = sdsnewlen(str, len);
    if (token == NULL) {
        return false;
    }
    if (trim == true) {
        sdstrim(token, " \t\n\r\v\f");
    }
    if (sds_array_push(array, token) == false) {
        sdsfree(token);
        return false;
    }
    return true;
}

/**
 * Compares two sds strings for sorting in ascending order
 * @param a Pointer to the first sds string
 * @param b Pointer to the second sds string
 * @return int negative if a < b, zero if a == b, positive if a > b
 */
static int sort_compare_asc(const void *a, const void *b) {
   sds *s1 = (sds *)a;
   sds *s2 = (sds *)b;
   return utf8_wrap_casecmp(*s1, sdslen(*s1), *s2, sdslen(*s2));
}

/**
 * Compares two sds strings for sorting in descending order
 * @param a Pointer to the first sds string
 * @param b Pointer to the second sds string
 * @return int positive if a < b, zero if a == b, negative if a > b
 */
static int sort_compare_desc(const void *a, const void *b) {
   sds *s1 = (sds *)a;
   sds *s2 = (sds *)b;
   return utf8_wrap_casecmp(*s2, sdslen(*s2), *s1, sdslen(*s1));
}
