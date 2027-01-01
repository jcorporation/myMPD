/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "utility.h"

#include "compile_time.h"
#include "dist/utest/utest.h"
#include "src/config/config.h"
#include "src/config/partition_state.h"
#include "src/config/state_files.h"
#include "src/lib/filehandler.h"
#include "src/lib/last_played.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/mympd_api/settings/common.h"
#include "src/mympd_api/trigger.h"
#include "src/mympd_client/presets.h"
#include "src/config/statefiles_def.h"

#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

UTEST(state_files, test_last_played_corrupt_file_preserves_existing_history) {
    init_testenv();

    const unsigned char corrupt_file[] = {
        0x92, 0x82, 0xab, 'L', 'a', 's', 't', '-', 'P', 'l', 'a', 'y', 'e', 'd',
        0x01, 0xa3, 'u', 'r', 'i', 0xa5, 'f', 'i', 'r', 's', 't', 0xc1
    };
    sds filepath = sdscatfmt(sdsempty(), "%S/%s/%s", workdir, DIR_WORK_STATE_DEFAULT, FILENAME_LAST_PLAYED);
    ASSERT_TRUE(write_data_to_file(filepath, (const char *)corrupt_file, sizeof(corrupt_file)));

    struct t_config config = {.workdir = workdir};
    struct t_partition_state partition_state = {
        .config = &config,
        .name = sdsnew("default"),
        .state_dir = sdsnew(DIR_WORK_STATE_DEFAULT)
    };
    list_init(&partition_state.last_played);
    ASSERT_TRUE(list_push(&partition_state.last_played, "keep-me", 42, NULL, NULL));

    ASSERT_FALSE(last_played_file_read(&partition_state));
    ASSERT_EQ(1U, partition_state.last_played.length);
    ASSERT_STREQ("keep-me", partition_state.last_played.head->key);
    ASSERT_EQ(42, partition_state.last_played.head->value_i);

    list_clear(&partition_state.last_played);
    FREE_SDS(partition_state.name);
    FREE_SDS(partition_state.state_dir);
    FREE_SDS(filepath);
    clean_testenv();
}

static sds get_file_content(void) {
    int nread = 0;
    sds line = sds_getfile(sdsempty(), "/tmp/mympd-test/state/test", 1000, true, true, &nread);
    return line;
}

UTEST(state_files, test_trigger_file_read_skips_malformed_line) {
    init_testenv();

    sds trigger_file = sdsnew(
        "{\"name\":\"first\",\"event\":1,\"partition\":\"default\",\"script\":\"first.lua\",\"arguments\":{}}\n"
        "not valid json\n"
        "{\"name\":\"second\",\"event\":1,\"partition\":\"default\",\"script\":\"second.lua\",\"arguments\":{}}\n");
    ASSERT_TRUE(state_file_write_sds(workdir, DIR_WORK_STATE, FILENAME_TRIGGER, trigger_file));

    struct t_list triggers;
    list_init(&triggers);
    ASSERT_TRUE(mympd_api_trigger_file_read(&triggers, workdir));
    ASSERT_EQ(2U, triggers.length);
    ASSERT_TRUE(list_get_node(&triggers, "first") != NULL);
    ASSERT_TRUE(list_get_node(&triggers, "second") != NULL);

    ASSERT_TRUE(mympd_api_trigger_file_save(&triggers, workdir));
    mympd_api_trigger_list_clear(&triggers);
    list_clear(&triggers);
    list_init(&triggers);
    ASSERT_TRUE(mympd_api_trigger_file_read(&triggers, workdir));
    ASSERT_EQ(2U, triggers.length);
    ASSERT_TRUE(list_get_node(&triggers, "first") != NULL);
    ASSERT_TRUE(list_get_node(&triggers, "second") != NULL);

    mympd_api_trigger_list_clear(&triggers);
    list_clear(&triggers);
    FREE_SDS(trigger_file);
    clean_testenv();
}

UTEST(state_files, test_preset_list_load_skips_malformed_line) {
    init_testenv();

    sds filepath = sdscatfmt(sdsempty(), "%S/%s/%s", workdir, DIR_WORK_STATE_DEFAULT, FILENAME_PRESETS);
    const char *content = "{\"name\":\"first\"}\n\nnot json\n{\"name\":\"second\"}\n";
    ASSERT_TRUE(write_data_to_file(filepath, content, strlen(content)));

    struct t_config config = {.workdir = workdir};
    struct t_partition_state partition_state = {
        .config = &config,
        .name = sdsnew("default"),
        .state_dir = sdsnew(DIR_WORK_STATE_DEFAULT)
    };
    list_init(&partition_state.preset_list);
    ASSERT_TRUE(preset_list_load(&partition_state));
    ASSERT_EQ(2U, partition_state.preset_list.length);
    ASSERT_STREQ("{\"name\":\"first\"}", list_get_node(&partition_state.preset_list, "first")->value_p);
    ASSERT_STREQ("{\"name\":\"second\"}", list_get_node(&partition_state.preset_list, "second")->value_p);

    list_clear(&partition_state.preset_list);
    FREE_SDS(partition_state.name);
    FREE_SDS(partition_state.state_dir);
    FREE_SDS(filepath);
    clean_testenv();
}

UTEST(state_files, test_state_files_cleanup) {
    init_testenv();

    ASSERT_TRUE(state_file_write(workdir, DIR_WORK_STATE, "mpd_host", "localhost"));
    ASSERT_TRUE(state_file_write(workdir, DIR_WORK_STATE, "unknown", "remove"));
    ASSERT_TRUE(state_file_write(workdir, DIR_WORK_STATE_DEFAULT, "auto_play", "true"));
    ASSERT_TRUE(state_file_write(workdir, DIR_WORK_STATE_DEFAULT, "unknown", "remove"));

    ASSERT_TRUE(state_files_cleanup(workdir));
    ASSERT_EQ(0, access("/tmp/mympd-test/state/mpd_host", F_OK));
    ASSERT_EQ(-1, access("/tmp/mympd-test/state/unknown", F_OK));
    ASSERT_EQ(0, access("/tmp/mympd-test/state/partitions/default/auto_play", F_OK));
    ASSERT_EQ(-1, access("/tmp/mympd-test/state/partitions/default/unknown", F_OK));

    clean_testenv();
}

UTEST(state_files, test_check_partition_state_dir) {
    init_testenv();

    sds partition = sdsnew(MPD_PARTITION_DEFAULT);
    ASSERT_TRUE(check_partition_state_dir(workdir, partition));
    FREE_SDS(partition);

    partition = sdsnew("../default");
    ASSERT_FALSE(check_partition_state_dir(workdir, partition));
    FREE_SDS(partition);

    clean_testenv();
}

UTEST(state_files, test_config_files_cleanup) {
    init_testenv();
    mkdir("/tmp/mympd-test/config", 0770);

    ASSERT_TRUE(state_file_write(workdir, DIR_WORK_CONFIG, "http_port", "8080"));
    ASSERT_TRUE(state_file_write(workdir, DIR_WORK_CONFIG, "custom.css", "body {}"));
    ASSERT_TRUE(state_file_write(workdir, DIR_WORK_CONFIG, "unknown", "remove"));

    ASSERT_TRUE(mympd_config_files_cleanup(workdir));
    ASSERT_EQ(0, access("/tmp/mympd-test/config/http_port", F_OK));
    ASSERT_EQ(0, access("/tmp/mympd-test/config/custom.css", F_OK));
    ASSERT_EQ(-1, access("/tmp/mympd-test/config/unknown", F_OK));

    clean_testenv();
}

#define CHECK_STATEFILE_KEY(api_key, filename, type, field, default_value, validator, min, max) \
    do { \
        const char *actual_filename = mympd_api_statefile_name(api_key); \
        filenames_match = actual_filename != NULL && strcmp(filename, actual_filename) == 0 && filenames_match; \
    } while (0);
UTEST(state_files, test_statefile_names) {
    bool filenames_match = true;
    MYMPD_GLOBAL_STATE_MPD_ITEMS(CHECK_STATEFILE_KEY)
    MYMPD_GLOBAL_STATE_STICKERDB_ITEMS(CHECK_STATEFILE_KEY)
    MYMPD_GLOBAL_STATE_SETTINGS_BEFORE_VIEWS(CHECK_STATEFILE_KEY)
    MYMPD_GLOBAL_STATE_SETTINGS_AFTER_VIEWS(CHECK_STATEFILE_KEY)
    MYMPD_PARTITION_STATE_ITEMS(CHECK_STATEFILE_KEY)
    filenames_match = strcmp("name", mympd_api_statefile_name("name")) == 0 && filenames_match;
    filenames_match = mympd_api_statefile_name("unknown") == NULL && filenames_match;
    ASSERT_TRUE(filenames_match);
}
#undef CHECK_STATEFILE_KEY

UTEST(state_files, test_state_file_rw_string_sds) {
    init_testenv();

    sds value = sdsnew("blub");
    value = state_file_rw_string_sds(workdir, "state", "test", value, vcb_isalnum, true);
    ASSERT_STREQ("blub", value);
    sds content = get_file_content();
    ASSERT_STREQ(content, value);
    sdsfree(value);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_string) {
    init_testenv();

    sds value = state_file_rw_string(workdir, "state", "test", "blub", vcb_isalnum, true);
    ASSERT_STREQ("blub", value);
    sds content = get_file_content();
    ASSERT_STREQ(value, content);
    sdsfree(content);
    sdsfree(value);

    value = state_file_rw_string(workdir, "state", "test", NULL, vcb_isalnum, false);
    ASSERT_STREQ("blub", value);
    FREE_SDS(value);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_string_missing_without_default) {
    init_testenv();

    sds value = state_file_rw_string(workdir, "state", "test", NULL, vcb_isalnum, true);
    ASSERT_TRUE(value == NULL);
    ASSERT_EQ(-1, access("/tmp/mympd-test/state/test", F_OK));

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_string_invalid_without_default) {
    init_testenv();

    bool written = state_file_write(workdir, "state", "test", "not valid!");
    ASSERT_TRUE(written);
    sds value = state_file_rw_string(workdir, "state", "test", NULL, vcb_isalnum, false);
    ASSERT_TRUE(value == NULL);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_string_invalid_uses_default) {
    init_testenv();

    bool written = state_file_write(workdir, "state", "test", "not valid!");
    ASSERT_TRUE(written);
    sds value = state_file_rw_string(workdir, "state", "test", "fallback", vcb_isalnum, false);
    ASSERT_STREQ("fallback", value);
    FREE_SDS(value);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_bool) {
    init_testenv();

    bool value = state_file_rw_bool(workdir, "state", "test", true, true);
    ASSERT_TRUE(value);
    sds content = get_file_content();
    ASSERT_STREQ("true", content);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_int) {
    init_testenv();

    int value = state_file_rw_int(workdir, "state", "test", 10, 1, 20, true);
    ASSERT_EQ(10, value);
    sds content = get_file_content();
    ASSERT_STREQ("10", content);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_uint) {
    init_testenv();

    unsigned value = state_file_rw_uint(workdir, "state", "test", 10, 1, 20, true);
    ASSERT_EQ((unsigned)10, value);
    sds content = get_file_content();
    ASSERT_STREQ("10", content);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_tag) {
    init_testenv();

    enum mpd_tag_type tag = state_file_rw_tag(workdir, "state", "test", MPD_TAG_ALBUM, true);
    ASSERT_EQ(MPD_TAG_ALBUM, tag);
    sds content = get_file_content();
    ASSERT_STREQ("Album", content);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_int_reads_existing_value) {
    init_testenv();

    ASSERT_TRUE(state_file_write(workdir, "state", "test", "15"));
    int value = state_file_rw_int(workdir, "state", "test", 10, 1, 20, true);
    ASSERT_EQ(15, value);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_int_invalid_uses_default_without_rewrite) {
    init_testenv();

    ASSERT_TRUE(state_file_write(workdir, "state", "test", "abc"));
    int value = state_file_rw_int(workdir, "state", "test", 10, 1, 20, true);
    ASSERT_EQ(10, value);
    sds content = get_file_content();
    ASSERT_STREQ("abc", content);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_int_out_of_range_uses_default_without_rewrite) {
    init_testenv();

    ASSERT_TRUE(state_file_write(workdir, "state", "test", "50"));
    int value = state_file_rw_int(workdir, "state", "test", 10, 1, 20, true);
    ASSERT_EQ(10, value);
    sds content = get_file_content();
    ASSERT_STREQ("50", content);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_int_missing_without_write_does_not_create) {
    init_testenv();

    int value = state_file_rw_int(workdir, "state", "test", 10, 1, 20, false);
    ASSERT_EQ(10, value);
    ASSERT_EQ(-1, access("/tmp/mympd-test/state/test", F_OK));

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_uint_reads_existing_value) {
    init_testenv();

    ASSERT_TRUE(state_file_write(workdir, "state", "test", "15"));
    unsigned value = state_file_rw_uint(workdir, "state", "test", 10, 1, 20, true);
    ASSERT_EQ((unsigned)15, value);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_uint_invalid_uses_default_without_rewrite) {
    init_testenv();

    ASSERT_TRUE(state_file_write(workdir, "state", "test", "abc"));
    unsigned value = state_file_rw_uint(workdir, "state", "test", 10, 1, 20, true);
    ASSERT_EQ((unsigned)10, value);
    sds content = get_file_content();
    ASSERT_STREQ("abc", content);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_uint_out_of_range_uses_default_without_rewrite) {
    init_testenv();

    ASSERT_TRUE(state_file_write(workdir, "state", "test", "50"));
    unsigned value = state_file_rw_uint(workdir, "state", "test", 10, 1, 20, true);
    ASSERT_EQ((unsigned)10, value);
    sds content = get_file_content();
    ASSERT_STREQ("50", content);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_rw_tag_unknown_uses_default_without_rewrite) {
    init_testenv();

    ASSERT_TRUE(state_file_write(workdir, "state", "test", "NoSuchTag"));
    enum mpd_tag_type tag = state_file_rw_tag(workdir, "state", "test", MPD_TAG_ALBUM, true);
    ASSERT_EQ(MPD_TAG_ALBUM, tag);
    sds content = get_file_content();
    ASSERT_STREQ("NoSuchTag", content);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_write) {
    init_testenv();

    bool rc = state_file_write(workdir, "state", "test", "blub");
    ASSERT_TRUE(rc);
    sds content = get_file_content();
    ASSERT_STREQ("blub", content);
    sdsfree(content);

    clean_testenv();
}

UTEST(state_files, test_state_file_write_sds) {
    init_testenv();

    sds value = sdsnew("blub");
    bool rc = state_file_write_sds(workdir, "state", "test", value);
    ASSERT_TRUE(rc);
    sds content = get_file_content();
    ASSERT_STREQ(value, content);
    sdsfree(content);
    sdsfree(value);

    clean_testenv();
}
