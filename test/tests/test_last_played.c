/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"

#include "dist/utest/utest.h"
#include "src/config/partition_state.h"
#include "src/lib/last_played.h"
#include "src/lib/list/list.h"
#include "src/lib/mem.h"
#include "src/lib/sds/sds_extras.h"
#include "utility.h"

#include <stdio.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

static bool last_played_list_matches(const struct t_list *l, const char *const *uris,
        const int64_t *values, unsigned count)
{
    if (l->length != count) {
        return false;
    }
    unsigned idx = 0;
    for (const struct t_list_node *current = l->head; current != NULL; current = current->next) {
        if (strcmp(current->key, uris[idx]) != 0 ||
            current->value_i != values[idx])
        {
            return false;
        }
        idx++;
    }
    return idx == count;
}

UTEST(last_played, test_last_played_file_save_and_read_round_trip) {
    clean_testenv();
    init_testenv();
    ASSERT_EQ(mkdir("/tmp/mympd-test/state/partitions/test", 0770), 0);

    struct t_config config = {0};
    config.workdir = sdsnew("/tmp/mympd-test");
    struct t_mpd_state mpd_state = {0};

    struct t_partition_state *saved = malloc_assert(sizeof(*saved));
    partition_state_default(saved, "test", &mpd_state, &config);
    ASSERT_TRUE(list_push(&saved->last_played, "music/first.mp3", 100, NULL, NULL));
    ASSERT_TRUE(list_push(&saved->last_played, "music/second.mp3", 200, NULL, NULL));
    ASSERT_TRUE(list_insert(&saved->last_played, "music/zero.mp3", 300, NULL, NULL));

    bool save_rc = last_played_file_save(saved);
    partition_state_free(saved);

    struct t_partition_state *loaded = malloc_assert(sizeof(*loaded));
    partition_state_default(loaded, "test", &mpd_state, &config);
    bool read_rc = last_played_file_read(loaded);

    const char *uris[] = {"music/zero.mp3", "music/first.mp3", "music/second.mp3"};
    const int64_t values[] = {300, 100, 200};
    bool matches = last_played_list_matches(&loaded->last_played, uris, values, 3);

    partition_state_free(loaded);
    FREE_SDS(config.workdir);
    clean_testenv();

    ASSERT_TRUE(save_rc);
    ASSERT_TRUE(read_rc);
    ASSERT_TRUE(matches);
}

UTEST(last_played, test_last_played_file_read_missing_file_keeps_list) {
    clean_testenv();
    init_testenv();
    ASSERT_EQ(mkdir("/tmp/mympd-test/state/partitions/test", 0770), 0);

    struct t_config config = {0};
    config.workdir = sdsnew("/tmp/mympd-test");
    struct t_mpd_state mpd_state = {0};

    struct t_partition_state *partition_state = malloc_assert(sizeof(*partition_state));
    partition_state_default(partition_state, "test", &mpd_state, &config);
    ASSERT_TRUE(list_push(&partition_state->last_played, "music/keep1.mp3", 1, NULL, NULL));
    ASSERT_TRUE(list_push(&partition_state->last_played, "music/keep2.mp3", 2, NULL, NULL));

    bool read_rc = last_played_file_read(partition_state);

    const char *uris[] = {"music/keep1.mp3", "music/keep2.mp3"};
    const int64_t values[] = {1, 2};
    bool matches = last_played_list_matches(&partition_state->last_played, uris, values, 2);

    partition_state_free(partition_state);
    FREE_SDS(config.workdir);
    clean_testenv();

    ASSERT_FALSE(read_rc);
    ASSERT_TRUE(matches);
}

UTEST(last_played, test_last_played_file_read_corrupt_file_keeps_list) {
    clean_testenv();
    init_testenv();
    ASSERT_EQ(mkdir("/tmp/mympd-test/state/partitions/test", 0770), 0);

    FILE *fp = fopen("/tmp/mympd-test/state/partitions/test/last_played_list.mpack", "w");
    ASSERT_TRUE(fp != NULL);
    const char garbage[] = {(char)0xc1, (char)0xc1, (char)0xc1, (char)0xff};
    ASSERT_EQ(fwrite(garbage, 1, sizeof(garbage), fp), sizeof(garbage));
    fclose(fp);

    struct t_config config = {0};
    config.workdir = sdsnew("/tmp/mympd-test");
    struct t_mpd_state mpd_state = {0};

    struct t_partition_state *partition_state = malloc_assert(sizeof(*partition_state));
    partition_state_default(partition_state, "test", &mpd_state, &config);
    ASSERT_TRUE(list_push(&partition_state->last_played, "music/keep1.mp3", 1, NULL, NULL));
    ASSERT_TRUE(list_push(&partition_state->last_played, "music/keep2.mp3", 2, NULL, NULL));

    bool read_rc = last_played_file_read(partition_state);

    const char *uris[] = {"music/keep1.mp3", "music/keep2.mp3"};
    const int64_t values[] = {1, 2};
    bool matches = last_played_list_matches(&partition_state->last_played, uris, values, 2);

    partition_state_free(partition_state);
    FREE_SDS(config.workdir);
    clean_testenv();

    ASSERT_FALSE(read_rc);
    ASSERT_TRUE(matches);
}
