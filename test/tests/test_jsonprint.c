/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/json/json_print.h"
#include "src/lib/sds/sds_array.h"

#include <stdint.h>
#include <time.h>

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

UTEST(jsonprint, test_json_comma) {
    sds json = sdsempty();
    json = json_comma(json);
    ASSERT_STREQ("", json);
    json = sdscat(json, "item");
    json = json_comma(json);
    ASSERT_STREQ("item,", json);
    json = json_comma(json);
    ASSERT_STREQ("item,", json);
    sdsfree(json);
}

UTEST(jsonprint, test_tojson_raw) {
    sds json = tojson_raw(sdsempty(), "raw", "{\"enabled\":true}", false);
    ASSERT_STREQ("\"raw\":{\"enabled\":true}", json);
    sdsfree(json);
}

UTEST(jsonprint, test_tojson_char) {
    sds json = tojson_char(sdsempty(), "text", "quote \"value\"", true);
    ASSERT_STREQ("\"text\":\"quote \\\"value\\\"\",", json);
    sdsclear(json);
    json = tojson_char(json, "empty", NULL, false);
    ASSERT_STREQ("\"empty\":\"\"", json);
    sdsfree(json);
}

UTEST(jsonprint, test_tojson_char_len) {
    sds json = tojson_char_len(sdsempty(), "slice", "prefix-suffix", 6, false);
    ASSERT_STREQ("\"slice\":\"prefix\"", json);
    sdsfree(json);
}

UTEST(jsonprint, test_tojson_sds) {
    sds value = sdsnew("quoted \"value\"");
    sds json = tojson_sds(sdsempty(), "text", value, true);
    ASSERT_STREQ("\"text\":\"quoted \\\"value\\\"\",", json);
    sdsfree(json);
    sdsfree(value);
}

UTEST(jsonprint, test_tojson_scalars) {
    sds json = sdsempty();
    json = tojson_bool(json, "bool", true, true);
    json = tojson_int(json, "int", -12, true);
    json = tojson_uint(json, "uint", 34, true);
    json = tojson_time(json, "time", (time_t)1700000000, true);
    json = tojson_int64(json, "int64", (int64_t)-5000000000LL, true);
    json = tojson_uint64(json, "uint64", (uint64_t)10000000000ULL, false);
    ASSERT_STREQ("\"bool\":true,\"int\":-12,\"uint\":34,\"time\":1700000000,\"int64\":-5000000000,\"uint64\":10000000000", json);
    sdsfree(json);
}

UTEST(jsonprint, test_tojson_raw_sds) {
    sds value = sdsnew("{\"name\":\"example\"}");
    sds json = tojson_raw_sds(sdsempty(), "metadata", value, true);
    ASSERT_STREQ("\"metadata\":{\"name\":\"example\"},", json);
    sdsfree(json);
    sdsfree(value);
}

UTEST(jsonprint, test_tojson_sds_null) {
    sds json = tojson_sds(sdsempty(), "value", NULL, false);
    ASSERT_STREQ("\"value\":\"\"", json);
    sdsfree(json);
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
