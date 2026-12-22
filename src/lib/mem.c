/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Memory allocation related functions
 */

#include "src/lib/mem.h"

#include <string.h>

/**
 * Duplicate a string and enforces NULL-termination
 * Aborts on malloc failure
 * @param str String to copy
 * @param len Length of string to copy
 * @return NULL-terminated copy of str
 */
char *my_strdup(const char *str, size_t len) { 
    char *p = malloc_assert(len + 1);
    memcpy(p, str, len); // NOLINT(clang-analyzer-security.insecureAPI.DeprecatedOrUnsafeBufferHandling)
    p[len] = '\0';
    return p;
}
