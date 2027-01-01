/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/filehandler.h"
#include "src/lib/list/list.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"

#include <libgen.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

UTEST(sds_file, raw_file_read_preserves_binary_bytes) {
    const char bytes[] = {'\r', ' ', '\t', '\n', '\0', 'x', ' '};
    FILE *fp = tmpfile();
    ASSERT_TRUE(fp != NULL);
    ASSERT_EQ(fwrite(bytes, 1, sizeof(bytes), fp), sizeof(bytes));
    ASSERT_EQ(fseek(fp, 0, SEEK_SET), 0);

    int nread = 0;
    sds content = sds_getfile_from_fp_raw(sdsempty(), fp, sizeof(bytes), &nread);
    ASSERT_EQ(nread, (int)sizeof(bytes));
    ASSERT_EQ(sdslen(content), sizeof(bytes));
    ASSERT_EQ(memcmp(content, bytes, sizeof(bytes)), 0);

    FREE_SDS(content);
    ASSERT_EQ(fclose(fp), 0);
}

UTEST(sds_file, file_size_limit_is_inclusive) {
    FILE *fp = tmpfile();
    ASSERT_TRUE(fp != NULL);
    ASSERT_EQ(fwrite("data", 1, 4, fp), 4U);
    ASSERT_EQ(fseek(fp, 0, SEEK_SET), 0);

    int nread = 0;
    sds content = sds_getfile_from_fp(sdsempty(), fp, 4, false, &nread);
    ASSERT_EQ(nread, 4);
    ASSERT_STREQ(content, "data");
    FREE_SDS(content);
    ASSERT_EQ(fclose(fp), 0);

    fp = tmpfile();
    ASSERT_TRUE(fp != NULL);
    ASSERT_EQ(fwrite("data!", 1, 5, fp), 5U);
    ASSERT_EQ(fseek(fp, 0, SEEK_SET), 0);
    content = sds_getfile_from_fp(sdsempty(), fp, 4, false, &nread);
    ASSERT_EQ(nread, FILE_TO_BIG);
    FREE_SDS(content);
    ASSERT_EQ(fclose(fp), 0);
}

static bool read_lines_cb(sds line, unsigned line_nr, void *userdata) {
    struct t_list *lines = userdata;
    list_push(lines, line, line_nr, NULL, NULL);
    return strcmp(line, "stop") != 0;
}

UTEST(sds_file, read_lines_skips_empty_lines_and_stops_on_false) {
    const char *filepath = "/tmp/mympd-sds-file-read-lines-test";
    const char *content = "first\n\nsecond\r\nstop\nnever\n";
    ASSERT_TRUE(write_data_to_file(filepath, content, strlen(content)));

    struct t_list lines;
    list_init(&lines);
    ASSERT_TRUE(sds_file_read_lines(filepath, NULL, read_lines_cb, &lines));
    ASSERT_EQ(3U, lines.length);
    ASSERT_STREQ("first", lines.head->key);
    ASSERT_EQ(1, lines.head->value_i);
    ASSERT_STREQ("second", lines.head->next->key);
    ASSERT_EQ(3, lines.head->next->value_i);
    ASSERT_STREQ("stop", lines.tail->key);
    ASSERT_EQ(4, lines.tail->value_i);
    list_clear(&lines);

    ASSERT_EQ(0, unlink(filepath));
}

UTEST(sds_file, read_lines_missing_file_returns_false) {
    struct t_list lines;
    list_init(&lines);
    ASSERT_FALSE(sds_file_read_lines("/tmp/mympd-sds-file-read-lines-missing", NULL, read_lines_cb, &lines));
    ASSERT_EQ(0U, lines.length);
    list_clear(&lines);
}

const char *test_dirnames[] = {
    "/dir1/file1",
    "/dir1/file1/",
    "/dir1/dir2/file1",
    "/dir1/dir2//",
    "file1",
    "dir1/file1",
    "dir1/file1/",
    "/",
    "",
    NULL
};

UTEST(sds_file, test_sds_dirname) {
    const char **p = test_dirnames;
    while (*p != NULL) {
        printf("Testing: \"%s\"\n", *p);

        sds dir = sdsnew(*p);
        dir = sds_dirname(dir);

        char *dir_check = strdup(*p);
        char *dir_check_org = dir_check;
        dir_check = dirname(dir_check);

        ASSERT_STREQ(dir_check, dir);
        sdsfree(dir);
        free(dir_check_org);
        p++;
    }
}

UTEST(sds_file, test_sds_basename) {
    const char **p = test_dirnames;
    while (*p != NULL) {
        printf("Testing: \"%s\"\n", *p);

        sds dir = sdsnew(*p);
        dir = sds_basename(dir);

        char *dir_check = strdup(*p);
        char *dir_check_org = dir_check;
        dir_check = basename(dir_check);

        ASSERT_STREQ(dir_check, dir);
        sdsfree(dir);
        free(dir_check_org);
        p++;
    }
}

UTEST(sds_file, test_basename_uri) {
    struct t_input_result testcases[] = {
        {"http://host:80/verz/verz/test?safsaf#798234",   "http://host:80/verz/verz/test" },
        {"https://host:443/verz/verz/test?safsaf#798234", "https://host:443/verz/verz/test" },
        {"https://host/verz/verz/test",                   "https://host/verz/verz/test" },
        {"",                                              "" },
        {"/test/test.mp3",                                "test.mp3" },
        {NULL,                                            NULL}
    };
    struct t_input_result *p = testcases;
    sds test_input = sdsempty();
    while (p->input != NULL) {
        test_input = sdscatfmt(test_input, "%s", p->input);
        sds_basename_uri(test_input);
        ASSERT_STREQ(p->result, test_input);
        sdsclear(test_input);
        p++;
    }
    sdsfree(test_input);
}

UTEST(sds_file, test_strip_slash) {
    struct t_input_result testcases[] = {
        {"//",           ""},
        {"///",          ""},
        {"/test/woext/", "/test/woext"},
        {"",             ""},
        {"sdf/",         "sdf"},
        {"/",            ""},
        {NULL,           NULL}
    };
    struct t_input_result *p = testcases;
    sds testfilename = sdsempty();
    while (p->input != NULL) {
        testfilename = sdscatfmt(testfilename, "%s", *p);
        sds_strip_slash(testfilename);
        ASSERT_STREQ(p->result, testfilename);
        sdsclear(testfilename);
        p++;
    }
    sdsfree(testfilename);
}

UTEST(sds_file, test_strip_file_extension) {
    struct t_input_result testcases[] = {
        {"/test/test.mp3",   "/test/test"},
        {"/test/woext",      "/test/woext"},
        {"filename",         "filename"},
        {"",                 ""},
        {"/tes/tet.mp3.mp3", "/tes/tet.mp3"},
        {NULL,               NULL}
    };
    struct t_input_result *p = testcases;
    sds test_input = sdsempty();
    while (p->input != NULL) {
        test_input = sdscatfmt(test_input, "%s", p->input);
        sds_strip_file_extension(test_input);
        ASSERT_STREQ(p->result, test_input);
        sdsclear(test_input);
        p++;
    }
    sdsfree(test_input);
}

UTEST(sds_file, test_replace_file_extension) {
    struct t_input_result testcases[] = {
        {"/test/test.mp3",   "/test/test.lrc"},
        {"/test/woext",      "/test/woext.lrc"},
        {"",                 ""},
        {"/tes/tet.mp3.mp3", "/tes/tet.mp3.lrc"},
        {NULL,               NULL}
    };
    struct t_input_result *p = testcases;
    sds test_input = sdsempty();
    while (p->input != NULL) {
        test_input = sdscatfmt(test_input, "%s", p->input);
        sds test_output = sds_replace_file_extension(test_input, "lrc");
        ASSERT_STREQ(p->result, test_output);
        sdsclear(test_input);
        sdsfree(test_output);
        p++;
    }
    sdsfree(test_input);
}

UTEST(sds_file, test_sanitize_filename) {
    struct t_input_result testcases[] = {
        {"http://host:80/verz/verz/test?safsaf#798234",   "http___host_80_verz_verz_test_safsaf_798234" },
        {"https://host:443/verz/verz/test?safsaf#798234", "https___host_443_verz_verz_test_safsaf_798234" },
        {"https://host/verz/verz/test",                   "https___host_verz_verz_test" },
        {"",                                              "" },
        {"/test/test.mp3.mp3",                            "_test_test_mp3_mp3" },
        {NULL,                                            NULL}
    };
    struct t_input_result *p = testcases;
    sds test_input = sdsempty();
    while (p->input != NULL) {
        test_input = sdscatfmt(test_input, "%s", p->input);
        sds_sanitize_filename(test_input);
        ASSERT_STREQ(p->result, test_input);
        sdsclear(test_input);
        p++;
    }
    sdsfree(test_input);
}

UTEST(sds_file, test_sanitize_filename2) {
    struct t_input_result testcases[] = {
        {"http://host:80/verz/verz/test?safsaf#798234",   "http:__host:80_verz_verz_test?safsaf#798234" },
        {"",                                              "" },
        {"/test/test.mp3.mp3",                            "_test_test.mp3.mp3" },
        {NULL,                                            NULL}
    };
    struct t_input_result *p = testcases;
    sds test_input = sdsempty();
    while (p->input != NULL) {
        test_input = sdscatfmt(test_input, "%s", p->input);
        sds_sanitize_filename2(test_input);
        ASSERT_STREQ(p->result, test_input);
        sdsclear(test_input);
        p++;
    }
    sdsfree(test_input);
}
