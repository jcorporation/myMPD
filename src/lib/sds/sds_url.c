/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief URL functions for sds strings
 */

#include "src/lib/sds/sds_url.h"

#include "dist/sds/sds.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/utf8_wrapper.h"

#include <assert.h>
#include <ctype.h>
#include <stdint.h>
#include <string.h>

/**
 * Converts hex to integer
 */
#define HEXTOI(x) ((x) >= '0' && (x) <= '9' ? (x) - '0' : (x) - 'W')

/**
 * Checks for url safe characters
 * @param c char to check
 * @return true if char is url safe else false
 */
static bool is_url_safe(unsigned char c) {
    if (isalnum(c) ||
        c == '/' || c == '-' || c == '.' ||
        c == '_')
    {
        return true;
    }
    return false;
}

/**
 * Url encodes a string
 * @param s sds string to append the encoded string
 * @param p string to url encode
 * @param len string length to url encode
 * @return modified sds string
 */
sds sds_urlencode(sds s, const char *p, size_t len) {
    if (p == NULL || len > SIZE_MAX / 3 ||
        (len * 3) > SIZE_MAX - sdslen(s) - 1)
    {
        sdsclear(s);
        return s;
    }
    // Pre-allocate memory for the worst case: each byte becomes %XX
    s = sdsMakeRoomFor(s, len * 3);

    for (size_t i = 0; i < len; i++) {
        if (is_url_safe((unsigned char)p[i])) {
            s = sds_catchar(s, p[i]);
        }
        else {
            unsigned char c = (unsigned char)p[i];
            char hex[3] = {
                '%',
                "0123456789ABCDEF"[c >> 4],
                "0123456789ABCDEF"[c & 0x0F],
            };
            s = sdscatlen(s, hex, 3);
        }
    }
    return s;
}

/**
 * Url decodes a string
 * @param s sds string to append the decoded string; consumed and freed on failure; must not be NULL
 * @param p string to url decode; must not be NULL
 * @param len string length to url decode
 * @param is_form_url_encoded true decodes + chars to spaces
 * @return modified sds string on success, else NULL for malformed encoding or
 *         embedded null bytes; invalid UTF-8 is rejected when UTF-8 support is enabled
 */
sds sds_urldecode(sds s, const char *p, size_t len, bool is_form_url_encoded) {
    assert(s);
    assert(p);

    if (len > SIZE_MAX - sdslen(s) - 1) {
        FREE_SDS(s);
        return NULL;
    }
    size_t i;
    int a;
    int b;

    // Pre-allocate memory
    s = sdsMakeRoomFor(s, len);

    for (i = 0; i < len; i++) {
        switch(*p) {
            case '%':
                if (len - i >= 3 && isxdigit(*(const unsigned char *) (p + 1)) &&
                    isxdigit(*(const unsigned char *) (p + 2)))
                {
                    a = tolower(*(const unsigned char *) (p + 1));
                    b = tolower(*(const unsigned char *) (p + 2));
                    s = sds_catchar(s, (char) ((HEXTOI(a) << 4) | HEXTOI(b)));
                    i += 2;
                    p += 2;
                }
                else {
                    FREE_SDS(s);
                    return NULL;
                }
                break;
            case '+':
                if (is_form_url_encoded == true) {
                    s = sds_catchar(s, ' ');
                    break;
                }
                //fall through
            default:
                s = sds_catchar(s, *p);
        }
        p++;
    }
    size_t decoded_len = sdslen(s);
    if (memchr(s, '\0', decoded_len) != NULL) {
        FREE_SDS(s);
        return NULL;
    }
    #ifdef MYMPD_ENABLE_UTF8
        if (utf8_wrap_validate(s, decoded_len) == false) {
            FREE_SDS(s);
            return NULL;
        }
    #endif
    return s;
}
