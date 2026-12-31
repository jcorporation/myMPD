/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "utility.h"

#include <dirent.h>
#include <errno.h>
#include <stdio.h>
#include <string.h>
#include <sys/stat.h>
#include <sys/types.h>

#include "dist/utest/utest.h"
#include "src/lib/filehandler.h"
#include "src/lib/sds/sds_extras.h"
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

UTEST(filehandler, test_update_mtime) {
    init_testenv();
    ASSERT_TRUE(create_testfile());

    ASSERT_TRUE(update_mtime("/tmp/mympd-test/state/test"));
    ASSERT_FALSE(update_mtime("/tmp/mympd-test/state/not-found"));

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
    while (true) {
        errno = 0;
        next_file = readdir(dir);
        if (next_file == NULL) {
            ASSERT_EQ(errno, 0);
            break;
        }
        if (next_file->d_type != DT_REG) {
            continue;
        }
        found++;
    }
    closedir(dir);
    ASSERT_EQ(found, 0);

    clean_testenv();
}

UTEST(filehandler, tmp_file_publish_and_discard) {
    init_testenv();

    const char *destination = "/tmp/mympd-test/state/published";
    sds tmp_file = sdscatfmt(sdsempty(), "%s.XXXXXX", destination);
    FILE *fp = open_tmp_file(tmp_file);
    ASSERT_TRUE(fp != NULL);
    ASSERT_TRUE(fputs("published data", fp) >= 0);
    ASSERT_TRUE(rename_tmp_file(fp, tmp_file, true));
    ASSERT_TRUE(is_file(destination, false));

    int nread = 0;
    sds data = sds_getfile(sdsempty(), destination, 1000, false, true, &nread);
    ASSERT_EQ(nread, (int)strlen("published data"));
    ASSERT_STREQ(data, "published data");
    FREE_SDS(data);
    FREE_SDS(tmp_file);

    tmp_file = sdscatfmt(sdsempty(), "%s.discard.XXXXXX", destination);
    fp = open_tmp_file(tmp_file);
    ASSERT_TRUE(fp != NULL);
    ASSERT_FALSE(rename_tmp_file(fp, tmp_file, false));
    ASSERT_FALSE(is_file(tmp_file, false));
    FREE_SDS(tmp_file);

    tmp_file = sdsnew("tXXXXXX");
    fp = open_tmp_file(tmp_file);
    ASSERT_TRUE(fp != NULL);
    ASSERT_TRUE(fputs("suffix only", fp) >= 0);
    ASSERT_FALSE(rename_tmp_file(fp, tmp_file, true));
    ASSERT_FALSE(is_file(tmp_file, false));
    FREE_SDS(tmp_file);

    tmp_file = sdscatfmt(sdsempty(), "%s.close-error.XXXXXX", destination);
    FILE *tmp_fp = open_tmp_file(tmp_file);
    ASSERT_TRUE(tmp_fp != NULL);
    ASSERT_EQ(fclose(tmp_fp), 0);
    fp = fopen("/dev/full", "w");
    ASSERT_TRUE(fp != NULL);
    ASSERT_TRUE(fputc('x', fp) != EOF);
    ASSERT_FALSE(rename_tmp_file(fp, tmp_file, true));
    ASSERT_FALSE(is_file(tmp_file, false));
    FREE_SDS(tmp_file);

    sds missing_dir = sdsnew("/tmp/mympd-test/missing/file.XXXXXX");
    ASSERT_TRUE(open_tmp_file(missing_dir) == NULL);
    FREE_SDS(missing_dir);

    clean_testenv();
}

UTEST(filehandler, create_remove_rename_and_remove_at) {
    init_testenv();

    const char *created = "/tmp/mympd-test/state/created";
    ASSERT_TRUE(create_tmp_file(created));
    ASSERT_FALSE(create_tmp_file(created));
    ASSERT_TRUE(is_file(created, false));

    ASSERT_EQ(try_rm_file(created), RM_FILE_OK);
    ASSERT_EQ(try_rm_file(created), RM_FILE_ENOENT);
    ASSERT_FALSE(rm_file(created));

    const char *source = "/tmp/mympd-test/state/source";
    const char *destination = "/tmp/mympd-test/state/destination";
    ASSERT_TRUE(write_data_to_file(source, "rename", 6));
    ASSERT_TRUE(rename_file(source, destination));
    ASSERT_FALSE(is_file(source, false));
    ASSERT_TRUE(is_file(destination, false));
    ASSERT_FALSE(rename_file(source, destination));

    DIR *dir = opendir("/tmp/mympd-test/state");
    ASSERT_TRUE(dir != NULL);
    ASSERT_TRUE(rm_file_at(dirfd(dir), "destination"));
    ASSERT_FALSE(is_file(destination, false));
    closedir(dir);

    clean_testenv();
}

UTEST(filehandler, clean_directory_except_keeps_allowed_and_non_regular_entries) {
    init_testenv();
    ASSERT_TRUE(create_testfile());
    ASSERT_TRUE(write_data_to_file("/tmp/mympd-test/state/remove", "remove", 6));
    ASSERT_EQ(mkdir("/tmp/mympd-test/state/subdir", 0770), 0);
    ASSERT_TRUE(create_symlink("/tmp/mympd-test/state/test", "/tmp/mympd-test/state/link"));

    const char *const allowed_files[] = {"test"};
    ASSERT_TRUE(clean_directory_except("/tmp/mympd-test/state", allowed_files,
        sizeof(allowed_files) / sizeof(allowed_files[0])));
    ASSERT_TRUE(is_file("/tmp/mympd-test/state/test", false));
    ASSERT_FALSE(is_file("/tmp/mympd-test/state/remove", false));
    ASSERT_TRUE(is_dir("/tmp/mympd-test/state/subdir", false));
    ASSERT_FALSE(is_file("/tmp/mympd-test/state/link", false));
    ASSERT_TRUE(is_file("/tmp/mympd-test/state/link", true));

    clean_testenv();
}
