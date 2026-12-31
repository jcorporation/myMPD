/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/sds/sds_extras.h"
#include "src/webserver/parser.h"

UTEST(webserver_parser, test_get_uri_param) {
    struct mg_str query = mg_str("param1=value1&param2=value2&param3=value3");

    // First param
    sds value1 = get_uri_param(&query, "param1=");
    ASSERT_STREQ(value1, "value1");
    FREE_SDS(value1);

    // Middle param
    sds value2 = get_uri_param(&query, "param2=");
    ASSERT_STREQ(value2, "value2");
    FREE_SDS(value2);

    // Last param
    sds value3 = get_uri_param(&query, "param3=");
    ASSERT_STREQ(value3, "value3");
    FREE_SDS(value3);

    // Param not found
    sds value4 = get_uri_param(&query, "param4=");
    ASSERT_TRUE(value4 == NULL);
}

UTEST(webserver_parser, test_get_uri_param_empty) {
    struct mg_str query = mg_str("param1=&param2=&param3=");

    // First param
    sds value1 = get_uri_param(&query, "param1=");
    ASSERT_STREQ(value1, "");
    FREE_SDS(value1);

    // Middle param
    sds value2 = get_uri_param(&query, "param2=");
    ASSERT_STREQ(value2, "");
    FREE_SDS(value2);

    // Last param
    sds value3 = get_uri_param(&query, "param3=");
    ASSERT_STREQ(value3, "");
    FREE_SDS(value3);

    // Param not found
    sds value4 = get_uri_param(&query, "param4=");
    ASSERT_TRUE(value4 == NULL);
}

UTEST(webserver_parser, test_get_uri_param_empty_query) {
    struct mg_str query = mg_str("");

    // Param not found
    sds value4 = get_uri_param(&query, "param4=");
    ASSERT_TRUE(value4 == NULL);
}

UTEST(webserver_parser, test_get_uri_param_invalid_query) {
    struct mg_str query = mg_str("adsfwerew");

    // Param not found
    sds value4 = get_uri_param(&query, "param4=");
    ASSERT_TRUE(value4 == NULL);
}

UTEST(webserver_parser, test_get_uri_param_special_cases) {
    struct mg_str query = mg_str("param4=");

    sds value4 = get_uri_param(&query, "param4=");
    ASSERT_STREQ(value4, "");
    FREE_SDS(value4);

    value4 = get_uri_param(&query, "param5=");
    ASSERT_TRUE(value4 == NULL);

    query = mg_str("param4=value4");
    value4 = get_uri_param(&query, "param4=");
    ASSERT_STREQ(value4, "value4");
    FREE_SDS(value4);
}

UTEST(webserver_parser, test_webserver_parse_arguments) {
    struct mg_str query = mg_str("param1=value1&param2=value2&param3=value3");
    struct t_list *args = webserver_parse_arguments(&query);

    ASSERT_EQ(args->length, 3U);

    // First param
    struct t_list_node *node = list_shift_first(args);
    ASSERT_STREQ(node->key, "param1");
    ASSERT_STREQ(node->value_p, "value1");
    list_node_free(node);

    // Middle param
    node = list_shift_first(args);
    ASSERT_STREQ(node->key, "param2");
    ASSERT_STREQ(node->value_p, "value2");
    list_node_free(node);

    // Last param
    node = list_shift_first(args);
    ASSERT_STREQ(node->key, "param3");
    ASSERT_STREQ(node->value_p, "value3");
    list_node_free(node);

    list_free(args);
}

UTEST(webserver_parser, test_webserver_parse_arguments_empty) {
    struct mg_str query = mg_str("param1=&param2=&param3=");
    struct t_list *args = webserver_parse_arguments(&query);

    ASSERT_EQ(args->length, 3U);

    // First param
    struct t_list_node *node = list_shift_first(args);
    ASSERT_STREQ(node->key, "param1");
    ASSERT_STREQ(node->value_p, "");
    list_node_free(node);

    // Middle param
    node = list_shift_first(args);
    ASSERT_STREQ(node->key, "param2");
    ASSERT_STREQ(node->value_p, "");
    list_node_free(node);

    // Last param
    node = list_shift_first(args);
    ASSERT_STREQ(node->key, "param3");
    ASSERT_STREQ(node->value_p, "");
    list_node_free(node);

    list_free(args);
}

UTEST(webserver_parser, test_webserver_parse_arguments_empty_query) {
    struct mg_str query = mg_str("");
    struct t_list *args = webserver_parse_arguments(&query);

    ASSERT_EQ(args->length, 0U);
    list_free(args);
}

UTEST(webserver_parser, test_webserver_parse_arguments_trailing_separator) {
    struct mg_str query = mg_str("param1=value1&");
    struct t_list *args = webserver_parse_arguments(&query);

    ASSERT_EQ(args->length, 1U);
    struct t_list_node *node = list_shift_first(args);
    ASSERT_STREQ(node->key, "param1");
    ASSERT_STREQ(node->value_p, "value1");
    list_node_free(node);
    list_free(args);
}

UTEST(webserver_parser, test_webserver_parse_arguments_missing_equals) {
    struct mg_str query = mg_str("malformed&param2=value2");
    ASSERT_TRUE(webserver_parse_arguments(&query) == NULL);

    query = mg_str("param1=value1&malformed&param2=value2");
    ASSERT_TRUE(webserver_parse_arguments(&query) == NULL);
}

UTEST(webserver_parser, test_webserver_parse_arguments_special_cases) {
    // One param with no empty value
    struct mg_str query = mg_str("param4=");
    struct t_list *args = webserver_parse_arguments(&query);
    ASSERT_EQ(args->length, 1U);
    list_free(args);

    // One param with value
    query = mg_str("param4=value4");
    args = webserver_parse_arguments(&query);
    ASSERT_EQ(args->length, 1U);
    list_free(args);
}

UTEST(webserver_parser, utf8_validation_is_optional) {
    struct mg_str query = mg_str("value=%F0%28%8C%28");
    #ifdef MYMPD_ENABLE_UTF8
        ASSERT_TRUE(get_uri_param(&query, "value=") == NULL);
        ASSERT_TRUE(webserver_parse_arguments(&query) == NULL);
    #else
        sds invalid_utf8 = get_uri_param(&query, "value=");
        ASSERT_TRUE(invalid_utf8 != NULL);
        ASSERT_EQ(sdslen(invalid_utf8), 4U);
        FREE_SDS(invalid_utf8);
        struct t_list *invalid_utf8_args = webserver_parse_arguments(&query);
        ASSERT_TRUE(invalid_utf8_args != NULL);
        list_free(invalid_utf8_args);
    #endif

    query = mg_str("value=%C3%BC");
    sds value = get_uri_param(&query, "value=");
    ASSERT_STREQ(value, "\xc3\xbc");
    FREE_SDS(value);
    struct t_list *args = webserver_parse_arguments(&query);
    ASSERT_TRUE(args != NULL);
    ASSERT_STREQ(args->head->value_p, "\xc3\xbc");
    list_free(args);
}
