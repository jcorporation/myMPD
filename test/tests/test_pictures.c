/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/sds/sds_extras.h"
#include "src/mympd_api/pictures.h"

#include <stdio.h>
#include <string.h>
#include <sys/stat.h>

static void create_empty_file(const char *path) {
    FILE *fp = fopen(path, "w");
    if (fp != NULL) {
        fclose(fp);
    }
}

UTEST(pictures, test_picture_list) {
    init_testenv();
    mkdir("/tmp/mympd-test/pics", 0770);
    create_empty_file("/tmp/mympd-test/pics/first.jpg");
    create_empty_file("/tmp/mympd-test/pics/second.png");
    create_empty_file("/tmp/mympd-test/pics/notes.txt");

    sds test_workdir = sdsnew("/tmp/mympd-test");
    sds subdir = sdsempty();
    sds buffer = mympd_api_settings_picture_list(test_workdir, sdsempty(), 1, subdir, 0, 10);

    ASSERT_TRUE(strstr(buffer, "\"totalEntities\":2,") != NULL);
    ASSERT_TRUE(strstr(buffer, "\"returnedEntities\":2,") != NULL);

    FREE_SDS(buffer);
    FREE_SDS(subdir);
    FREE_SDS(test_workdir);
    clean_testenv();
}

UTEST(pictures, test_picture_list_missing_dir) {
    init_testenv();

    sds test_workdir = sdsnew("/tmp/mympd-test");
    sds subdir = sdsnew("missing");
    sds buffer = mympd_api_settings_picture_list(test_workdir, sdsempty(), 1, subdir, 0, 10);

    ASSERT_TRUE(strstr(buffer, "Can not open directory pics") != NULL);
    ASSERT_TRUE(strstr(buffer, "\"totalEntities\"") == NULL);

    FREE_SDS(buffer);
    FREE_SDS(subdir);
    FREE_SDS(test_workdir);
    clean_testenv();
}
