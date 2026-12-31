/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "dist/utest/utest.h"


#include "src/lib/album.h"
#include "src/lib/cache/cache_rax_album.h"
#include "src/lib/filehandler.h"
#include "src/lib/sds/sds_extras.h"
#include "utility.h"

#include <errno.h>
#include <sys/resource.h>
#include <sys/stat.h>

#define PCRE2_CODE_UNIT_WIDTH 8
#include <pcre2.h>

UTEST(album_cache, test_album_cache_read_removes_corrupt_cache) {
    init_testenv();
    ASSERT_EQ(mkdir("/tmp/mympd-test/tags", 0770), 0);

    const char corrupt_cache[] = {(char)0xc1};
    ASSERT_TRUE(write_data_to_file("/tmp/mympd-test/tags/album_cache.mpack",
        corrupt_cache, sizeof(corrupt_cache)));

    struct t_albums_config album_config = {
        .group_tag = MPD_TAG_ALBUM,
        .mode = ALBUM_MODE_ADV,
    };
    struct t_cache cache = {0};
    sds cache_workdir = sdsnew("/tmp/mympd-test");
    ASSERT_FALSE(album_cache_read(&cache, cache_workdir, &album_config));

    struct stat status;
    ASSERT_EQ(-1, stat("/tmp/mympd-test/tags/album_cache.mpack", &status));
    ASSERT_EQ(ENOENT, errno);

    FREE_SDS(cache_workdir);
    clean_testenv();
}

UTEST(album_cache, test_album_cache_read_preserves_cache_on_open_io_error) {
    init_testenv();
    ASSERT_EQ(mkdir("/tmp/mympd-test/tags", 0770), 0);
    ASSERT_TRUE(write_data_to_file("/tmp/mympd-test/tags/album_cache.mpack", "cache", 5));

    struct t_albums_config album_config = {
        .group_tag = MPD_TAG_ALBUM,
        .mode = ALBUM_MODE_ADV,
    };
    struct t_cache cache = {0};
    sds cache_workdir = sdsnew("/tmp/mympd-test");
    struct rlimit original_limit;
    ASSERT_EQ(0, getrlimit(RLIMIT_NOFILE, &original_limit));
    struct rlimit no_open_files = original_limit;
    no_open_files.rlim_cur = 0;
    ASSERT_EQ(0, setrlimit(RLIMIT_NOFILE, &no_open_files));

    bool rc = album_cache_read(&cache, cache_workdir, &album_config);
    ASSERT_EQ(0, setrlimit(RLIMIT_NOFILE, &original_limit));
    ASSERT_FALSE(rc);

    struct stat status;
    ASSERT_EQ(0, stat("/tmp/mympd-test/tags/album_cache.mpack", &status));

    FREE_SDS(cache_workdir);
    clean_testenv();
}

UTEST(album_cache, test_album_cache_write_keeps_live_cache) {
    init_testenv();
    ASSERT_EQ(mkdir("/tmp/mympd-test/tags", 0770), 0);

    struct t_albums_config album_config = {
        .group_tag = MPD_TAG_ALBUM,
        .mode = ALBUM_MODE_ADV,
    };
    struct t_mympd_mpd_tags tags = {
        .len = 3,
        .tags = {MPD_TAG_ARTIST, MPD_TAG_ALBUM_ARTIST, MPD_TAG_ALBUM},
    };
    struct t_cache cache = {.cache = raxNew()};
    struct t_album *album = new_test_album();
    sds key = album_cache_get_key_from_album(sdsempty(), album, &album_config);
    ASSERT_EQ(1, raxTryInsert(cache.cache, (unsigned char *)key, sdslen(key), album, NULL));

    sds cache_workdir = sdsnew("/tmp/mympd-test");
    ASSERT_TRUE(album_cache_write(&cache, cache_workdir, &tags, &album_config));
    ASSERT_TRUE(cache.cache != NULL);
    ASSERT_TRUE(album_cache_get_album(&cache, key) == album);

    FREE_SDS(cache_workdir);
    FREE_SDS(key);
    album_cache_free(&cache);
    clean_testenv();
}

UTEST(album_cache, test_album_cache_get_key) {
    struct t_albums_config album_config = {
        .group_tag = MPD_TAG_DATE,
        .mode = ALBUM_MODE_ADV
    };
    struct mpd_song *song = new_test_song();
    sds key = album_cache_get_key_from_song(sdsempty(), song, &album_config);
    ASSERT_STREQ("3efe3b6f830dbcf2a14cd563be79ce37605ef493", key);
    sdsfree(key);

    song_append_tag(song, MPD_TAG_MUSICBRAINZ_ALBUMID, "0c50c04e-994b-4e63-b969-ea82e6b36d3b");
    key = album_cache_get_key_from_song(sdsempty(), song, &album_config);
    ASSERT_STREQ("0c50c04e-994b-4e63-b969-ea82e6b36d3b", key);
    sdsfree(key);

    mpd_song_free(song);
}

UTEST(album_cache, test_album_cache_copy_tags) {
    struct t_album *album = new_test_album();
    bool rc = album_copy_tags(album, MPD_TAG_ARTIST, MPD_TAG_ALBUM_ARTIST);
    ASSERT_TRUE(rc);
    const char *value = album_get_tag(album, MPD_TAG_ALBUM_ARTIST, 0);
    ASSERT_STREQ("Einstürzende Neubauten", value);
    value = album_get_tag(album, MPD_TAG_ALBUM_ARTIST, 1);
    ASSERT_STREQ("Blixa Bargeld", value);
    album_free(album);
}

UTEST(album_cache, test_album_tag_iterator) {
    struct t_album *album = new_test_album();
    struct t_album_tag_iterator iterator;
    album_tag_iterator_init(&iterator, album, MPD_TAG_ARTIST);

    ASSERT_STREQ("Einstürzende Neubauten", album_tag_iterator_next(&iterator));
    ASSERT_STREQ("Blixa Bargeld", album_tag_iterator_next(&iterator));
    ASSERT_TRUE(album_tag_iterator_next(&iterator) == NULL);

    album_tag_iterator_init(&iterator, album, MPD_TAG_GENRE);
    ASSERT_TRUE(album_tag_iterator_next(&iterator) == NULL);

    album_tag_iterator_init(&iterator, album, MPD_TAG_COUNT);
    ASSERT_TRUE(album_tag_iterator_next(&iterator) == NULL);
    album_free(album);
}

UTEST(album_cache, test_album_cache_set_discs) {
    struct t_album *album = new_test_album();

    album_set_discs(album, "04");
    ASSERT_EQ((unsigned) 4, album_get_disc_count(album));

    album_set_disc_count(album, 2);
    ASSERT_EQ((unsigned) 2, album_get_disc_count(album));

    album_free(album);
}

UTEST(album_cache, test_album_cache_set_last_modified) {
    struct t_album *album = new_test_album();

    album_set_last_modified(album, 1699304602);
    ASSERT_EQ(1699304602, album_get_last_modified(album));

    album_set_last_modified(album, 1000);
    ASSERT_EQ(1699304602, album_get_last_modified(album));

    album_free(album);
}

UTEST(album_cache, test_album_cache_set_added) {
    struct t_album *album = new_test_album();

    album_set_added(album, 1699304602);
    ASSERT_EQ(1699304451, album_get_added(album));

    album_set_added(album, 1000);
    ASSERT_EQ(1000, album_get_added(album));

    album_free(album);
}

UTEST(album_cache, test_album_cache_inc_total_time) {
    struct t_album *album = new_test_album();

    album_inc_total_time(album, 20);
    ASSERT_EQ((unsigned)30, album_get_total_time(album));

    album_free(album);
}

UTEST(album_cache, test_album_cache_inc_song_count) {
    struct t_album *album = new_test_album();
    album_set_song_count(album, 1);

    unsigned song_count = album_get_song_count(album);
    ASSERT_EQ((unsigned)1, song_count);

    album_inc_song_count(album);
    song_count = album_get_song_count(album);
    ASSERT_EQ((unsigned)2, song_count);

    album_free(album);
}

UTEST(album_cache, test_album_cache_set_uri) {
    struct t_album *album = new_test_album();
    album_set_uri(album, "/newuri");
    ASSERT_STREQ("/newuri", album_get_uri(album));
    album_free(album);
}

UTEST(album_cache, test_album_append_tag_deduplicates_and_checks_type) {
    struct t_album *album = album_new();

    ASSERT_TRUE(album_append_tag(album, MPD_TAG_ARTIST, "Artist"));
    ASSERT_TRUE(album_append_tag(album, MPD_TAG_ARTIST, "Artist"));
    ASSERT_TRUE(album_append_tag(album, MPD_TAG_ARTIST, "Guest"));
    ASSERT_STREQ("Artist", album_get_tag(album, MPD_TAG_ARTIST, 0));
    ASSERT_STREQ("Guest", album_get_tag(album, MPD_TAG_ARTIST, 1));
    ASSERT_TRUE(album_get_tag(album, MPD_TAG_ARTIST, 2) == NULL);
    ASSERT_FALSE(album_append_tag(album, (enum mpd_tag_type)-1, "Invalid"));
    ASSERT_FALSE(album_append_tag(album, MPD_TAG_COUNT, "Invalid"));
    ASSERT_TRUE(album_get_tag(album, (enum mpd_tag_type)-1, 0) == NULL);
    ASSERT_TRUE(album_get_tag(album, MPD_TAG_COUNT, 0) == NULL);

    album_free(album);
}

UTEST(album_cache, test_album_append_tags_only_copies_multivalue_tags) {
    struct mpd_song *song = new_test_song();
    struct t_mympd_mpd_tags tags = {
        .len = 2,
        .tags = {MPD_TAG_ARTIST, MPD_TAG_TITLE}
    };
    struct t_album *album = album_new();

    ASSERT_TRUE(album_append_tags(album, song, &tags));
    ASSERT_STREQ("Einstürzende Neubauten", album_get_tag(album, MPD_TAG_ARTIST, 0));
    ASSERT_STREQ("Blixa Bargeld", album_get_tag(album, MPD_TAG_ARTIST, 1));
    ASSERT_TRUE(album_get_tag(album, MPD_TAG_ARTIST, 2) == NULL);
    ASSERT_TRUE(album_get_tag(album, MPD_TAG_TITLE, 0) == NULL);

    album_free(album);
    mpd_song_free(song);
}

UTEST(album_cache, test_album_tag_value_formatting) {
    struct t_album *album = new_test_album();
    sds values = album_get_tag_value_string(album, MPD_TAG_ARTIST, sdsempty());
    ASSERT_STREQ("Einstürzende Neubauten, Blixa Bargeld", values);
    FREE_SDS(values);

    values = album_get_tag_value_string(album, MPD_TAG_TITLE, sdsempty());
    ASSERT_STREQ("test.mp3", values);
    FREE_SDS(values);

    ASSERT_TRUE(album_append_tag(album, MPD_TAG_NAME, "Fallback name"));
    values = album_get_tag_value_string(album, MPD_TAG_TITLE, sdsempty());
    ASSERT_STREQ("Fallback name", values);
    FREE_SDS(values);

    values = album_get_tag_values(album, MPD_TAG_ARTIST, sdsempty());
    ASSERT_STREQ("[\"Einstürzende Neubauten\",\"Blixa Bargeld\"]", values);
    FREE_SDS(values);

    values = album_get_tag_values(album, MPD_TAG_TITLE, sdsempty());
    ASSERT_STREQ("\"\"", values);
    FREE_SDS(values);

    values = album_get_tag_value_padded(album, MPD_TAG_ALBUM, '.', 14, sdsempty());
    ASSERT_STREQ("...Tabula Rasa", values);
    FREE_SDS(values);

    album_set_total_time(album, 42);
    ASSERT_EQ(album_get_total_time(album), 42U);
    album_set_unknown(album, true);
    ASSERT_TRUE(album_get_unknown(album));
    album_set_unknown(album, false);
    ASSERT_FALSE(album_get_unknown(album));

    album_free(album);
}
