/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/datetime.h"

UTEST(datetime, test_parse_date) {
    time_t ts = parse_date("2023-11-05");
    ASSERT_NE(ts, 0);
    ASSERT_NE(parse_date("2024-02-29"), 0);
}

UTEST(datetime, reject_invalid_dates) {
    ASSERT_EQ(parse_date("2024-02-31"), 0);
    ASSERT_EQ(parse_date("2023-02-29"), 0);
    ASSERT_EQ(parse_date("2024-01-01junk"), 0);
    ASSERT_EQ(parse_date("2024-1-1"), 0);
}
