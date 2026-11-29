/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/json/json_print.h"
#include "src/lib/sds/sds_array.h"

UTEST(jsonprint, test_tojson_float) {
    // nan handling
    float f = strtof("nan", NULL);
    sds s = sdsempty();
    s = tojson_float(s, "float", f, false);
    ASSERT_STREQ("\"float\":null", s);

    // inf handling
    f = strtof("inf", NULL);
    sdsclear(s);
    s = tojson_float(s, "float", f, false);
    ASSERT_STREQ("\"float\":null", s);

    // string
    f = strtof("abc", NULL);
    sdsclear(s);
    s = tojson_float(s, "float", f, false);
    ASSERT_STREQ("\"float\":0.00", s);

    // floating point number
    f = strtof("1.234", NULL);
    sdsclear(s);
    s = tojson_float(s, "float", f, false);
    ASSERT_STREQ("\"float\":1.23", s);

    sdsfree(s);
}

UTEST(jsonprint, test_sds_array_to_json_array) {
    struct t_sds_array *array = sds_array_new(0);
    ASSERT_TRUE(sds_array_push(array, sdsnew("one")));
    ASSERT_TRUE(sds_array_push(array, sdsnew("two \"quoted\"")));

    sds json = sds_array_to_json_array(sdsempty(), array);
    ASSERT_STREQ("[\"one\",\"two \\\"quoted\\\"\"]", json);

    sdsclear(json);
    sds_array_clear(array);
    json = sds_array_to_json_array(json, array);
    ASSERT_STREQ("[]", json);

    sdsfree(json);
    sds_array_free(array);
}
