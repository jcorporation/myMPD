/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/rax/rax.h"
#include "dist/utest/utest.h"
#include "src/lib/array/array.h"
#include "src/mympd_api/playlists/playlists.h"

#include <dirent.h>
#include <fcntl.h>
#include <stdio.h>
#include <sys/stat.h>
#include <unistd.h>

#define TEST_SMARTPLS_DIR "/tmp/mympd-test/smartpls"

static void create_empty_file(const char *path) {
    FILE *fp = fopen(path, "w");
    if (fp != NULL) {
        fclose(fp);
    }
}

UTEST(playlists, test_list_smartpls_dir) {
    init_testenv();
    mkdir(TEST_SMARTPLS_DIR, 0770);
    create_empty_file(TEST_SMARTPLS_DIR "/first.json");
    create_empty_file(TEST_SMARTPLS_DIR "/second.json");

    DIR *dir = opendir(TEST_SMARTPLS_DIR);
    ASSERT_TRUE(dir != NULL);
    struct t_array *entity_list = array_new();
    rax *seen_sort_keys = raxNew();
    bool array_error = false;

    bool rc = playlist_list_smartpls_dir(NULL, dir, TEST_SMARTPLS_DIR, "", 0, entity_list, seen_sort_keys, &array_error);
    closedir(dir);

    ASSERT_TRUE(rc);
    ASSERT_FALSE(array_error);
    ASSERT_EQ(2U, entity_list->length);

    array_free(entity_list, NULL);
    raxFree(seen_sort_keys);
    clean_testenv();
}

UTEST(playlists, test_list_smartpls_dir_search) {
    init_testenv();
    mkdir(TEST_SMARTPLS_DIR, 0770);
    create_empty_file(TEST_SMARTPLS_DIR "/first.json");
    create_empty_file(TEST_SMARTPLS_DIR "/second.json");

    DIR *dir = opendir(TEST_SMARTPLS_DIR);
    ASSERT_TRUE(dir != NULL);
    struct t_array *entity_list = array_new();
    rax *seen_sort_keys = raxNew();
    bool array_error = false;

    bool rc = playlist_list_smartpls_dir(NULL, dir, TEST_SMARTPLS_DIR, "second", 6, entity_list, seen_sort_keys, &array_error);
    closedir(dir);

    ASSERT_TRUE(rc);
    ASSERT_FALSE(array_error);
    ASSERT_EQ(1U, entity_list->length);

    array_free(entity_list, NULL);
    raxFree(seen_sort_keys);
    clean_testenv();
}

UTEST(playlists, test_list_smartpls_dir_read_error) {
    init_testenv();
    mkdir(TEST_SMARTPLS_DIR, 0770);
    create_empty_file(TEST_SMARTPLS_DIR "/first.json");
    const char *regular_file = "/tmp/mympd-test/regular_file";
    create_empty_file(regular_file);

    DIR *dir = opendir(TEST_SMARTPLS_DIR);
    ASSERT_TRUE(dir != NULL);
    int file_fd = open(regular_file, O_RDONLY);
    ASSERT_TRUE(file_fd != -1);
    //readdir() on a regular file fails with ENOTDIR
    ASSERT_TRUE(dup2(file_fd, dirfd(dir)) != -1);

    struct t_array *entity_list = array_new();
    rax *seen_sort_keys = raxNew();
    bool array_error = false;

    bool rc = playlist_list_smartpls_dir(NULL, dir, TEST_SMARTPLS_DIR, "", 0, entity_list, seen_sort_keys, &array_error);
    ASSERT_FALSE(rc);
    ASSERT_FALSE(array_error);

    closedir(dir);
    close(file_fd);
    array_free(entity_list, NULL);
    raxFree(seen_sort_keys);
    clean_testenv();
}
