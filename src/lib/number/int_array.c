/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Integer array functions
 */

#include "src/lib/number/int_array.h"

#include "dist/sds/sds.h"
#include "src/lib/mem.h"
#include "src/lib/number/convert.h"
#include "src/lib/random.h"
#include "src/lib/sds/sds_extras.h"

#include <errno.h>
#include <limits.h>
#include <string.h>

// Private definitions
static int sort_compare_asc(const void *a, const void *b);
static int sort_compare_desc(const void *a, const void *b);
static bool int_array_push_split_token(struct t_int_array *array, const char *str, size_t len, bool trim);

static const unsigned int_array_start_capacity = 16;      //!< Initial capacity of the array
static const unsigned int_array_max_capacity = UINT_MAX;  //!< Maximum capacity of the array

// Public functions

/**
 * Creates and initializes a new int array
 * @param capacity Initial capacity of the array (0 for default)
 * @return struct t_int_array*
 */
struct t_int_array *int_array_new(unsigned capacity) {
    struct t_int_array *array = malloc_assert(sizeof(struct t_int_array));
    int_array_init(array, capacity);
    return array;
}

/**
 * Initializes an existing int array
 * @param array Pointer to the int array to initialize
 * @param capacity Initial capacity of the array (0 for default)
 */
void int_array_init(struct t_int_array *array, unsigned capacity) {
    array->length = 0;
    array->capacity = capacity == 0 ? int_array_start_capacity : capacity;
    array->items = (int64_t *)malloc_assert_count(array->capacity, sizeof(int64_t));
}

/**
 * Clears the int array
 * @param array Pointer to the int array to clear
 */
void int_array_clear(struct t_int_array *array) {
    for (unsigned i = 0; i < array->length; i++) {
        array->items[i] = 0;
    }
    array->length = 0;
}

/**
 * Frees the int array and all its contents
 * @param array Pointer to the int array to free
 */
void int_array_free(struct t_int_array *array) {
    if (array == NULL) {
        return;
    }
    FREE_PTR(array->items);
    FREE_PTR(array);
}

/**
 * Pushes an int64 value to the array
 * @param array Pointer to the int array
 * @param i Int64 value to push
 * @return true on success, false if the array cannot grow within its maximum capacity
 */
bool int_array_push(struct t_int_array *array, int64_t i) {
    if (array->length >= int_array_max_capacity ||
        array->capacity > int_array_max_capacity)
    {
        return false;
    }
    if (array->length == array->capacity) {
        unsigned half_capacity = array->capacity / 2;
        if (half_capacity > (int_array_max_capacity - 8U) / 3U) {
            return false;
        }
        // Array is too small, resize
        unsigned new_capacity = 8U + (half_capacity * 3U);
        if (new_capacity <= array->capacity) {
            return false;
        }
        array->items = (int64_t *)realloc_assert_count((void *)array->items, new_capacity, sizeof(int64_t));
        array->capacity = new_capacity;
    }
    array->items[array->length++] = i;
    return true;
}

/**
 * Shuffles the int array using the Fisher-Yates algorithm
 * @param array Pointer to the int array
 * @return bool true on success, false on failure
 */
bool int_array_shuffle(struct t_int_array *array) {
    if (array->length <= 1) {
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
        int64_t temp = array->items[i];
        array->items[i] = array->items[j];
        array->items[j] = temp;
    }
    return true;
}

/**
 * Sorts the int64 array using qsort
 * @param array Pointer to the int array
 * @param desc If true, sorts in descending order; otherwise, sorts in ascending order
 * @return Always true; sorting has no recoverable failure path
 */
bool int_array_sort(struct t_int_array *array, bool desc) {
    if (array->length <= 1) {
        // Nothing to sort
        return true;
    }
    if (desc == false) {
        qsort(array->items, array->length, sizeof(*array->items), sort_compare_asc);
    }
    else {
        qsort(array->items, array->length, sizeof(*array->items), sort_compare_desc);
    }
    return true;
}

/**
 * Returns the int64 value at the given index, or zero if the index is out of bounds.
 * @param array Pointer to the int array
 * @param idx Index of the element to retrieve
 * @return Value at idx, or zero if idx is out of bounds
 */
int64_t int_array_node_at(const struct t_int_array *array, unsigned idx) {
    if (array == NULL || idx >= array->length) {
        return 0;
    }
    return array->items[idx];
}

/**
 * Splits a byte string into owned int tokens stored in a dynamic array.
 * @param str Input byte string
 * @param len Input length in bytes
 * @param sep Separator byte string
 * @param seplen Separator length in bytes
 * @param trim If true, trims leading/trailing ASCII whitespace from each token
 * @return Newly allocated array, or NULL for invalid/empty input or a token that cannot be parsed or appended. Allocation failures abort rather than returning NULL.
 */
struct t_int_array *int_array_split(const char *str, size_t len, const char *sep, size_t seplen, bool trim) {
    if (str == NULL || sep == NULL || len == 0 || seplen == 0) {
        return NULL;
    }

    size_t start = 0;
    size_t pos = 0;
    struct t_int_array *array = int_array_new(5);

    while (seplen <= len - pos) {
        if (memcmp(str + pos, sep, seplen) == 0) {
            if (int_array_push_split_token(array, str + start, pos - start, trim) == false) {
                int_array_free(array);
                return NULL;
            }
            start = pos + seplen;
            pos = start;
        }
        else {
            pos++;
        }
    }

    if (int_array_push_split_token(array, str + start, len - start, trim) == false) {
        int_array_free(array);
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
 * @return true on success, false if token allocation or array growth fails
 */
static bool int_array_push_split_token(struct t_int_array *array, const char *str, size_t len, bool trim) {
    sds token = sdsnewlen(str, len);
    if (token == NULL) {
        return false;
    }
    if (trim == true) {
        sdstrim(token, " \t\n\r\v\f");
    }

    int64_t value;
    bool parsed = str2int64(&value, token) == STR2INT_SUCCESS;
    FREE_SDS(token);
    return parsed && int_array_push(array, value);
}

/**
 * Compares two int64 values for ascending order sorting.
 * @param a Pointer to the first int64 value
 * @param b Pointer to the second int64 value
 * @return 1 if a > b, -1 if a < b, 0 if a == b
 */
static int sort_compare_asc(const void *a, const void *b) {
    int64_t first = *(const int64_t *)a;
    int64_t second = *(const int64_t *)b;
    return (first > second) - (first < second);
}

/**
 * Compares two int64 values for descending order sorting.
 * @param a Pointer to the first int64 value
 * @param b Pointer to the second int64 value
 * @return 1 if a < b, -1 if a > b, 0 if a == b
 */
static int sort_compare_desc(const void *a, const void *b) {
    int64_t first = *(const int64_t *)a;
    int64_t second = *(const int64_t *)b;
    return (second > first) - (second < first);
}
