/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/json/json_print.h"
#include "src/lib/json/json_query.h"
#include "src/lib/list/list.h"
#include "src/lib/number/int_array.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/validate.h"

UTEST(jsonquery, test_json_get_bool) {
    bool result;
    //valid
    sds data = sdsnew("{\"key1\": true}");
    ASSERT_TRUE(json_get_bool(data, "$.key1", &result, NULL));
    sdsclear(data);
    //invalid
    data = sdscat(data, "{\"key1\": \"true\"}");
    ASSERT_FALSE(json_get_bool(data, "", &result, NULL));
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_int) {
    int result;
    //valid
    sds data = sdsnew("{\"key1\": 10}");
    ASSERT_TRUE(json_get_int(data, "$.key1", 0, 20, &result, NULL));
    sdsclear(data);
    data = sdscat(data, "{\"key1\": -30}");
    ASSERT_TRUE(json_get_int(data, "$.key1", -50, 20, &result, NULL));
    sdsclear(data);
    //invalid
    data = sdscat(data, "{\"key1\": 30}");
    ASSERT_FALSE(json_get_int(data, "$.key1", 0, 20, &result, NULL));
    sdsclear(data);
    data = sdscat(data, "{\"key2\": 10}");
    ASSERT_FALSE(json_get_int(data, "$.key1", 0, 20, &result, NULL));
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_wrong_type) {
    int result;
    struct t_json_parse_error error;
    json_parse_error_init(&error);
    sds data = sdsnew("{\"key1\": \"10\"}");

    ASSERT_FALSE(json_get_int(data, "$.key1", 0, 20, &result, &error));
    ASSERT_STREQ("Expected number for JSON path \"$.key1\"", error.message);
    ASSERT_STREQ("$.key1", error.path);

    json_parse_error_clear(&error);
    FREE_SDS(data);
}

UTEST(jsonquery, test_sticker_name_must_not_be_empty) {
    struct t_json_parse_error error;
    json_parse_error_init(&error);
    sds data = sdsnew("{\"params\":{\"name\":\"\"}}");
    sds result = NULL;

    ASSERT_FALSE(json_get_string(data, "$.params.name", 1, NAME_LEN_MAX, &result,
        vcb_isstickername, &error));
    ASSERT_STREQ("$.params.name", error.path);
    ASSERT_TRUE(result == NULL);

    json_parse_error_clear(&error);
    sdsclear(data);
    data = sdscat(data, "{\"params\":{\"name\":\"test-sticker\"}}");
    ASSERT_TRUE(json_get_string(data, "$.params.name", 1, NAME_LEN_MAX, &result,
        vcb_isstickername, &error));
    ASSERT_STREQ("test-sticker", result);

    FREE_SDS(result);
    json_parse_error_clear(&error);
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_string_result_not_null) {
    struct t_json_parse_error error;
    json_parse_error_init(&error);
    sds data = sdsnew("{\"key1\": \"value\"}");
    sds result = sdsnew("existing");

    ASSERT_FALSE(json_get_string(data, "$.key1", 0, 20, &result, vcb_isname, &error));
    ASSERT_STREQ("Result parameter must be NULL", error.message);
    ASSERT_STREQ("$.key1", error.path);

    FREE_SDS(result);
    json_parse_error_clear(&error);
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_int_max) {
    int result;
    //valid
    sds data = sdsnew("{\"key1\": 10}");
    ASSERT_TRUE(json_get_int_max(data, "$.key1", &result, NULL));
    sdsclear(data);
    //invalid
    data = sdscat(data, "{\"key2\": 10}");
    ASSERT_FALSE(json_get_int_max(data, "$.key1", &result, NULL));
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_int64) {
    int64_t result;
    //valid
    sds data = sdsnew("{\"key1\": 10}");
    ASSERT_TRUE(json_get_int64(data, "$.key1", 0, 20, &result, NULL));
    sdsclear(data);
    data = sdscat(data, "{\"key1\": -30}");
    ASSERT_TRUE(json_get_int64(data, "$.key1", -50, 20, &result, NULL));
    sdsclear(data);
    //invalid
    data = sdscat(data, "{\"key1\": 30}");
    ASSERT_FALSE(json_get_int64(data, "$.key1", 0, 20, &result, NULL));
    sdsclear(data);
    data = sdscat(data, "{\"key2\": 10}");
    ASSERT_FALSE(json_get_int64(data, "$.key1", 0, 20, &result, NULL));
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_int64_max) {
    int64_t result;
    //valid
    sds data = sdsnew("{\"key1\": 10}");
    ASSERT_TRUE(json_get_int64_max(data, "$.key1", &result, NULL));
    sdsclear(data);
    //invalid
    data = sdscat(data, "{\"key2\": 10}");
    ASSERT_FALSE(json_get_int64_max(data, "$.key1", &result, NULL));
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_uint) {
    unsigned result;
    //valid
    sds data = sdsnew("{\"key1\": 10}");
    ASSERT_TRUE(json_get_uint(data, "$.key1", 0, 20, &result, NULL));
    sdsclear(data);
    data = sdscat(data, "{\"key1\": -30}");
    ASSERT_FALSE(json_get_uint(data, "$.key1", 0, 20, &result, NULL));
    sdsclear(data);
    //invalid
    data = sdscat(data, "{\"key1\": 30}");
    ASSERT_FALSE(json_get_uint(data, "$.key1", 0, 20, &result, NULL));
    sdsclear(data);
    data = sdscat(data, "{\"key2\": 10}");
    ASSERT_FALSE(json_get_uint(data, "$.key1", 0, 20, &result, NULL));
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_uint_max) {
    unsigned result;
    //valid
    sds data = sdsnew("{\"key1\": 10}");
    ASSERT_TRUE(json_get_uint_max(data, "$.key1", &result, NULL));
    sdsclear(data);
    //invalid
    data = sdscat(data, "{\"key2\": 10}");
    ASSERT_FALSE(json_get_uint_max(data, "$.key1", &result, NULL));
    sdsclear(data);
    data = sdscat(data, "{\"key1\": -10}");
    ASSERT_FALSE(json_get_uint_max(data, "$.key1", &result, NULL));
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_string) {
    sds result = NULL;
    //valid
    sds data = sdsnew("{\"key1\": \"blafblasdf\"}");
    ASSERT_TRUE(json_get_string(data, "$.key1", 0, 20, &result, vcb_isname, NULL));
    sdsclear(data);
    FREE_SDS(result);
    //invalid
    data = sdscat(data, "{\"key1\": 30}");
    ASSERT_FALSE(json_get_string(data, "$.key1", 0, 20, &result, vcb_isname, NULL));
    sdsclear(data);
    FREE_SDS(result);
    //too long
    data = sdscat(data, "{\"key1\": \"asdfawerwerwq3e3243sf\"}");
    ASSERT_FALSE(json_get_string(data, "$.key1", 0, 10, &result, vcb_isname, NULL));
    sdsclear(data);
    FREE_SDS(result);
    //empty string
    data = sdscat(data, "{\"key1\": \"\"}");
    ASSERT_FALSE(json_get_string(data, "$.key1", 1, 10, &result, vcb_isname, NULL));
    sdsclear(data);
    FREE_SDS(result);
    //too short
    data = sdscat(data, "{\"key1\": \"ab\"}");
    ASSERT_FALSE(json_get_string(data, "$.key1", 3, 10, &result, vcb_isname, NULL));
    sdsclear(data);
    FREE_SDS(result);
    //key not exists
    data = sdscat(data, "{\"key2\": \"asdfawerwerwq3e3243sf\"}");
    ASSERT_FALSE(json_get_string(data, "$.key1", 0, 10, &result, vcb_isname, NULL));
    FREE_SDS(result);
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_string_max) {
    sds result = NULL;
    //valid
    sds data = sdsnew("{\"key1\": \"blafblasdf\"}");
    ASSERT_TRUE(json_get_string_max(data, "$.key1", &result, vcb_isname, NULL));
    FREE_SDS(result);
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_string_cmp) {
    sds result = NULL;
    //valid
    sds data = sdsnew("{\"key1\": \"tocompare\"}");
    ASSERT_TRUE(json_get_string_cmp(data, "$.key1", 0, 20, "tocompare", &result, NULL));
    sdsclear(data);
    FREE_SDS(result);
    //invalid
    data = sdscat(data, "{\"key1\": \"\"}");
    ASSERT_FALSE(json_get_string_cmp(data, "$.key1", 0, 20, "tocompare", &result, NULL));
    FREE_SDS(result);
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_get_array_string) {
    struct t_sds_array *array = sds_array_new(0);
    sds data = sdsnew("{\"key1\": [\"string1\", \"string2\"]}");

    ASSERT_TRUE(json_get_array_string(data, "$.key1", array, vcb_isname, 10, NULL));
    ASSERT_EQ(2U, array->length);
    ASSERT_STREQ("string1", array->items[0]);
    ASSERT_STREQ("string2", array->items[1]);

    sds_array_clear(array);
    ASSERT_FALSE(json_get_array_string(data, "$.key1", array, vcb_ishexcolor, 10, NULL));
    ASSERT_EQ(0U, array->length);

    sds_array_clear(array);
    ASSERT_TRUE(json_get_array_string(data, "$.key1", array, vcb_isname, 1, NULL));
    ASSERT_EQ(1U, array->length);
    ASSERT_STREQ("string1", array->items[0]);

    sds_array_clear(array);
    FREE_SDS(data);
    data = sdsnew("{\"key1\": []}");
    ASSERT_TRUE(json_get_array_string(data, "$.key1", array, vcb_isname, 10, NULL));
    ASSERT_EQ(0U, array->length);

    sds_array_clear(array);
    FREE_SDS(data);
    data = sdsnew("{\"key1\": [\"valid\", 123]}");
    ASSERT_FALSE(json_get_array_string(data, "$.key1", array, vcb_isname, 10, NULL));
    ASSERT_EQ(1U, array->length);
    ASSERT_STREQ("valid", array->items[0]);

    FREE_SDS(data);
    sds_array_free(array);
}

UTEST(jsonquery, test_json_get_array_int64) {
    struct t_int_array *array = int_array_new(0);
    sds data = sdsnew("{\"key1\": [123, 789]}");
    //valid
    ASSERT_TRUE(json_get_array_int64(data, "$.key1", array, 10, NULL));
    ASSERT_EQ(2U, array->length);
    ASSERT_EQ(123, array->items[0]);
    ASSERT_EQ(789, array->items[1]);

    //The element limit truncates parsing after the requested number of elements.
    int_array_clear(array);
    ASSERT_TRUE(json_get_array_int64(data, "$.key1", array, 1, NULL));
    ASSERT_EQ(1U, array->length);
    ASSERT_EQ(123, array->items[0]);

    //Invalid element after a valid one leaves the successfully parsed prefix in the array.
    int_array_clear(array);
    FREE_SDS(data);
    data = sdsnew("{\"key1\": [123, \"asdf\"]}");
    ASSERT_FALSE(json_get_array_int64(data, "$.key1", array, 10, NULL));
    ASSERT_EQ(1U, array->length);
    FREE_SDS(data);
    int_array_free(array);
}

UTEST(jsonquery, test_json_get_array_uint) {
    struct t_int_array *array = int_array_new(0);
    sds data = sdsnew("{\"key1\": [123, 789]}");

    ASSERT_TRUE(json_get_array_uint(data, "$.key1", array, 10, NULL));
    ASSERT_EQ(2U, array->length);
    ASSERT_EQ(123, array->items[0]);
    ASSERT_EQ(789, array->items[1]);

    int_array_clear(array);
    FREE_SDS(data);
    data = sdsnew("{\"key1\": [-1]}");
    ASSERT_FALSE(json_get_array_uint(data, "$.key1", array, 10, NULL));
    ASSERT_EQ(0U, array->length);

    FREE_SDS(data);
    int_array_free(array);
}

UTEST(jsonquery, test_json_get_object_string) {
    struct t_list l;
    list_init(&l);
    //valid
    sds data = sdsnew("{\"key1\": {\"k1\": \"string1\", \"k2\": \"string2\"}}");
    ASSERT_TRUE(json_get_object_string(data, "$.key1", &l, vcb_isname, vcb_isname,10, NULL));
    list_clear(&l);
    //invalid - validation error
    ASSERT_FALSE(json_get_object_string(data, "$.key1", &l, vcb_isalnum, vcb_ishexcolor, 10, NULL));
    list_clear(&l);
    //invalid - too many array elements
    ASSERT_TRUE(json_get_object_string(data, "$.key1", &l, vcb_isname, vcb_isname,1, NULL));
    ASSERT_EQ(1U, l.length);
    FREE_SDS(data);
    list_clear(&l);
}

UTEST(jsonquery, test_json_get_tags) {
    struct t_fields tagcols;
    fields_reset(&tagcols);
    sds data = sdsnew("{\"params\": {\"fields\": [\"Artist\", \"Duration\"]}}");
    //valid
    ASSERT_TRUE(json_get_fields(data, "$.params.fields", &tagcols, FIELDS_MAX, NULL));
    sdsclear(data);
    fields_reset(&tagcols);
    data = sdscat(data, "{\"params\": {\"fields\": [\"Artist\", \"Invalid column name\"]}}");
    //invalid field names are ignored
    ASSERT_TRUE(json_get_fields(data, "$.params.fields", &tagcols, FIELDS_MAX, NULL));
    FREE_SDS(data);
}

UTEST(jsonquery, test_json_parse_error_reuse) {
    struct t_json_parse_error error;
    json_parse_error_init(&error);
    int result;
    sds data = sdsnew("{\"key1\": \"10\"}");

    ASSERT_FALSE(json_get_int(data, "$.key1", 0, 20, &result, &error));
    ASSERT_STREQ("Expected number for JSON path \"$.key1\"", error.message);
    ASSERT_FALSE(json_get_int(data, "$.missing", 0, 20, &result, &error));
    ASSERT_STREQ("JSON path \"$.missing\" not found", error.message);
    ASSERT_STREQ("$.missing", error.path);

    json_parse_error_clear(&error);
    FREE_SDS(data);
}

UTEST(jsonquery, test_list_to_json_array) {
    struct t_list l;
    list_init(&l);
    list_push(&l, "key1", 0, NULL, NULL);
    list_push(&l, "key2", 0, NULL, NULL);
    sds s = sdsempty();
    s = list_to_json_array(s, &l);
    ASSERT_STREQ("[\"key1\",\"key2\"]", s);
    list_clear(&l);
    FREE_SDS(s);
}

UTEST(jsonquery, test_json_get_fields_as_string) {
    struct t_json_parse_error error;
    json_parse_error_init(&error);
    sds data = sdsnew("{\"params\": {\"fields\": [\"Artist\", \"Duration\"]}}");
    sds cols = sdsempty();
    ASSERT_TRUE(json_get_fields_as_string(data, &cols, &error));
    ASSERT_STREQ("[\"Artist\",\"Duration\"]", cols);
    json_parse_error_clear(&error);
    FREE_SDS(cols);
    FREE_SDS(data);
}
