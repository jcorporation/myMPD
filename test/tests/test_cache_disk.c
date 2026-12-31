/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/config/config_def.h"
#include "src/lib/cache/cache_disk.h"
#include "src/lib/mem.h"
#include "src/lib/sds/sds_extras.h"

#include <sys/stat.h>

static bool create_cache_dirs(const char *cachedir) {
    const char *dirs[] = {
        DIR_CACHE_COVER,
        DIR_CACHE_HTTP,
        DIR_CACHE_LYRICS,
        DIR_CACHE_THUMBS,
        DIR_CACHE_MISC,
    };
    if (mkdir(cachedir, 0770) != 0) {
        return false;
    }
    for (size_t i = 0; i < sizeof(dirs) / sizeof(dirs[0]); i++) {
        sds dir = sdscatfmt(sdsempty(), "%s/%s", cachedir, dirs[i]);
        bool rc = mkdir(dir, 0770) == 0;
        FREE_SDS(dir);
        if (rc == false) {
            return false;
        }
    }
    return true;
}

UTEST(cache_disk, test_clear_and_crop_failures) {
    init_testenv();

    struct t_config config = {
        .cachedir = sdsnew("/tmp/mympd-test/cache-missing"),
        .cache_cover_keep_days = 1,
        .cache_lyrics_keep_days = CACHE_DISK_DISABLED,
        .cache_thumbs_keep_days = CACHE_DISK_DISABLED,
        .cache_http_keep_days = CACHE_DISK_DISABLED,
        .cache_misc_keep_days = 1,
    };
    ASSERT_FALSE(cache_disk_clear(&config));
    ASSERT_FALSE(cache_disk_crop(&config));
    FREE_SDS(config.cachedir);

    clean_testenv();
}

UTEST(cache_disk, test_clear_and_crop_success) {
    init_testenv();
    ASSERT_TRUE(create_cache_dirs("/tmp/mympd-test/cache"));

    struct t_config config = {
        .cachedir = sdsnew("/tmp/mympd-test/cache"),
        .cache_cover_keep_days = 1,
        .cache_lyrics_keep_days = 1,
        .cache_thumbs_keep_days = 1,
        .cache_http_keep_days = 1,
        .cache_misc_keep_days = 1,
    };
    ASSERT_TRUE(cache_disk_clear(&config));
    ASSERT_TRUE(cache_disk_crop(&config));
    FREE_SDS(config.cachedir);

    clean_testenv();
}
