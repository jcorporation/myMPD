/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Date and time functions
 */

#define _XOPEN_SOURCE

#include "src/lib/datetime.h"
#include "src/lib/log.h"

#include <string.h>

/**
 * Parses a YYYY-MM-DD string to a unix timestamp
 * @param str string to parse
 * @return time_t unix timestamp
 */
time_t parse_date(const char *str) {
    if (str == NULL || strlen(str) != 10) {
        MYMPD_LOG_ERROR(NULL, "Can not parse date string: \"%s\"", str != NULL ? str : "(null)");
        return 0;
    }

    struct tm tm = {0};
    char *end = strptime(str, "%Y-%m-%d", &tm);
    if (end == NULL || *end != '\0') {
        MYMPD_LOG_ERROR(NULL, "Can not parse date string: \"%s\"", str);
        return 0;
    }

    int year = tm.tm_year;
    int month = tm.tm_mon;
    int day = tm.tm_mday;
    time_t timestamp = mktime(&tm);
    if (tm.tm_year != year || tm.tm_mon != month || tm.tm_mday != day) {
        MYMPD_LOG_ERROR(NULL, "Invalid date string: \"%s\"", str);
        return 0;
    }
    return timestamp;
}

/**
 * Appends a formatted time to the buffer
 * @param buf already allocated sds string
 * @param timestamp timestamp to display
 */
void readable_time(char *buf, time_t timestamp) {
    if (timestamp == 0) {
        buf[0] = '0';
        buf[1] = '\0';
    }
    else {
        struct tm *tmp = localtime(&timestamp);
        (void)strftime(buf, 32, "%Y-%m-%dT%H:%M:%SZ", tmp);
    }
}
