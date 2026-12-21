/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include <dirent.h>
#include <stdio.h>
#include <sys/types.h>

#include "dist/utest/utest.h"
#include "src/lib/filehandler.h"
#include "src/lib/sds/sds_file.h"

UTEST(filehandler, test_cleanup_rm_directory) {
    init_testenv();

    int rc = testdir("/tmp/mympd-test/tmp2", "/tmp/mympd-test/tmp2", true, false);
    ASSERT_EQ(rc, DIR_CREATED);
    bool rc2 = clean_rm_directory("/tmp/mympd-test/tmp2");
    ASSERT_TRUE(rc2);

    clean_testenv();
}

UTEST(filehandler, test_testdir) {
    init_testenv();

    int rc = testdir("workdir", workdir, false, false);
    ASSERT_EQ(rc, DIR_EXISTS);

    rc = testdir("/tmp/mympd-test/tmp2", "/tmp/mympd-test/tmp2", false, false);
    ASSERT_EQ(rc, DIR_NOT_EXISTS);

    rc = testdir("/tmp/mympd-test/tmp2", "/tmp/mympd-test/tmp2", true, false);
    ASSERT_EQ(rc, DIR_CREATED);
    rmdir("/tmp/mympd-test/tmp2");

    rc = testdir("/tmp/mympd-test/tmp2/tmp2", "/tmp/mympd-test/tmp2/tmp2", true, false);
    ASSERT_EQ(rc, DIR_CREATE_FAILED);

    clean_testenv();
}

UTEST(filehandler, test_write_data_to_file) {
    init_testenv();

    bool rc = create_testfile();
    ASSERT_TRUE(rc);

    clean_testenv();
}

UTEST(filehandler, test_is_file) {
    init_testenv();

    create_testfile();

    sds file  = sdsnew("/tmp/mympd-test/state/test");
    bool rc = is_file(file, false);
    ASSERT_TRUE(rc);
    sdsclear(file);

    file = sdscat(file, "/tmp/mympd-test/state/test-notexist");
    rc = is_file(file, false);
    ASSERT_FALSE(rc);
    sdsclear(file);

    create_symlink("/tmp/mympd-test/state/test", "/tmp/mympd-test/state/test-link");
    file = sdscat(file, "/tmp/mympd-test/state/test-link");
    rc = is_file(file, false);
    ASSERT_FALSE(rc);

    rc = is_file(file, true);
    ASSERT_TRUE(rc);

    file = sdscat(file, "/tmp/mympd-test/state");
    rc = is_file(file, false);
    ASSERT_FALSE(rc);

    rc = is_file(file, true);
    ASSERT_FALSE(rc);

    sdsfree(file);
    clean_testenv();
}

UTEST(filehandler, test_is_file_silent) {
    init_testenv();

    create_testfile();

    sds file  = sdsnew("/tmp/mympd-test/state/test");
    bool rc = is_file_silent(file, false);
    ASSERT_TRUE(rc);
    sdsclear(file);

    file = sdscat(file, "/tmp/mympd-test/state/test-notexist");
    rc = is_file_silent(file, false);
    ASSERT_FALSE(rc);
    sdsclear(file);

    create_symlink("/tmp/mympd-test/state/test", "/tmp/mympd-test/state/test-link");
    file = sdscat(file, "/tmp/mympd-test/state/test-link");
    rc = is_file_silent(file, false);
    ASSERT_FALSE(rc);

    rc = is_file_silent(file, true);
    ASSERT_TRUE(rc);
    sdsclear(file);

    file = sdscat(file, "/tmp/mympd-test/state");
    rc = is_file_silent(file, false);
    ASSERT_FALSE(rc);

    rc = is_file_silent(file, true);
    ASSERT_FALSE(rc);

    sdsfree(file);
    clean_testenv();
}

UTEST(filehandler, test_is_dir) {
    init_testenv();

    create_testfile();

    sds file  = sdsnew("/tmp/mympd-test/state");
    bool rc = is_dir(file, false);
    ASSERT_TRUE(rc);
    sdsclear(file);

    file = sdscat(file, "/tmp/mympd-test/state/test-notexist");
    rc = is_dir(file, false);
    ASSERT_FALSE(rc);
    sdsclear(file);

    create_symlink("/tmp/mympd-test/state", "/tmp/mympd-test/state-link");
    file = sdscat(file, "/tmp/mympd-test/state-link");
    rc = is_dir(file, false);
    ASSERT_FALSE(rc);

    rc = is_dir(file, true);
    ASSERT_TRUE(rc);
    sdsclear(file);

    file = sdscat(file, "/tmp/mympd-test/state/test");
    rc = is_dir(file, false);
    ASSERT_FALSE(rc);

    rc = is_dir(file, true);
    ASSERT_FALSE(rc);

    sdsfree(file);
    clean_testenv();
}

UTEST(filehandler, test_get_mtime_at) {
    init_testenv();
    create_testfile();

    DIR *dir = opendir("/tmp/mympd-test/state");
    ASSERT_TRUE(dir != NULL);
    ASSERT_GT(get_mtime_at(dirfd(dir), "test"), 0);

    create_symlink("/tmp/mympd-test/state/test", "/tmp/mympd-test/state/test-link");
    ASSERT_EQ(get_mtime_at(dirfd(dir), "test-link"), 0);

    closedir(dir);
    clean_testenv();
}

UTEST(filehandler, test_sds_getfile_from_fp) {
    init_testenv();

    create_testfile();

    FILE *fp = fopen("/tmp/mympd-test/state/test", "r");
    int nread = 0;
    sds line = sds_getfile_from_fp(sdsempty(), fp, 1000, false, &nread);
    fclose(fp);
    ASSERT_EQ(nread, TESTFILE_CONTENT_LEN);
    ASSERT_STREQ(TESTFILE_CONTENT, line);

    //remove newline
    fp = fopen("/tmp/mympd-test/state/test", "r");
    nread = 0;
    line = sds_getfile_from_fp(line, fp, 1000, true, &nread);
    fclose(fp);
    ASSERT_EQ(nread, TESTFILE_CONTENT_NW_LEN);
    ASSERT_STREQ(TESTFILE_CONTENT_NW, line);

    // too big
    fp = fopen("/tmp/mympd-test/state/test", "r");
    nread = 0;
    line = sds_getfile_from_fp(line, fp, 5, true, &nread);
    fclose(fp);
    ASSERT_EQ(nread, -2);

    sdsfree(line);
    clean_testenv();
}

UTEST(filehandler, test_sds_getfile) {
    init_testenv();

    create_testfile();

    int nread = 0;
    sds line = sds_getfile(sdsempty(), "/tmp/mympd-test/state/test", 1000, false, true, &nread);
    ASSERT_GE(nread, 0);
    ASSERT_STREQ(line, "asdfjlkasdfjklsafd\nasfdsdfawaerwer");

    // too big
    nread = 0;
    line = sds_getfile(line, "/tmp/mympd-test/state/test", 5, true, true, &nread);
    ASSERT_EQ(nread, -2);
    sdsfree(line);

    clean_testenv();
}

UTEST(filehandler, test_sds_getline) {
    init_testenv();

    create_testfile();

    FILE *fp = fopen("/tmp/mympd-test/state/test", "re");
    int nread = 0;
    sds line = sdsempty();
    nread = sds_getline(fp, 1000, &line);
    fclose(fp);
    ASSERT_GT(nread, 0);
    ASSERT_STREQ(line, "asdfjlkasdfjklsafd");

    // read 5 chars
    fp = fopen("/tmp/mympd-test/state/test", "re");
    nread = 0;
    nread = sds_getline(fp, 5, &line);
    fclose(fp);
    ASSERT_EQ(nread, 5);
    sdsfree(line);

    clean_testenv();
}

UTEST(filehandler, test_clean_directory) {
    init_testenv();
    create_testfile();
    clean_directory("/tmp/mympd-test/state");

    DIR *dir = opendir("/tmp/mympd-test/state");
    struct dirent *next_file;
    int found = 0;
    while ((next_file = readdir(dir)) != NULL ) {
        if (next_file->d_type != DT_REG) {
            continue;
        }
        found++;
    }
    closedir(dir);
    ASSERT_EQ(found, 0);

    clean_testenv();
}
