/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"

#include "dist/utest/utest.h"
#include "src/config/jukebox_state.h"
#include "src/config/mympd_state.h"
#include "src/config/state_files.h"
#include "src/lib/jukebox.h"
#include "src/lib/last_played.h"
#include "src/lib/list/list.h"
#include "src/lib/mem.h"
#include "src/lib/sds/sds_extras.h"
#include "src/mympd_api/settings/views.h"
#include "src/mympd_client/presets.h"
#include "utility.h"

#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

UTEST(mympd_state, test_partition_state_save) {
    clean_testenv();
    init_testenv();
    ASSERT_EQ(mkdir("/tmp/mympd-test/state/partitions/test", 0770), 0);

    struct t_config config = {0};
    config.workdir = sdsnew("/tmp/mympd-test");
    struct t_mpd_state mpd_state = {0};
    struct t_partition_state *partition_state = malloc_assert(sizeof(*partition_state));
    partition_state_default(partition_state, "test", &mpd_state, &config);

    bool save_rc = mympd_partition_state_save(partition_state);
    int last_played_rc = access("/tmp/mympd-test/state/partitions/test/last_played_list.mpack", F_OK);
    int jukebox_rc = access("/tmp/mympd-test/state/partitions/test/jukebox_list.mpack", F_OK);
    partition_state_free(partition_state);
    FREE_SDS(config.workdir);
    clean_testenv();

    ASSERT_TRUE(save_rc);
    ASSERT_EQ(0, last_played_rc);
    ASSERT_EQ(0, jukebox_rc);
}

UTEST(mympd_state, test_copy_tag_types) {
    struct t_mympd_mpd_tags src_taglist;
    struct t_mympd_mpd_tags dst_taglist;
    mympd_mpd_tags_reset(&src_taglist);
    mympd_mpd_tags_reset(&dst_taglist);

    src_taglist.tags[0] = MPD_TAG_ALBUM;
    src_taglist.tags[1] = MPD_TAG_ALBUM_ARTIST;
    src_taglist.len = 2;

    mympd_mpd_tags_clone(&src_taglist, &dst_taglist);

    ASSERT_EQ(MPD_TAG_ALBUM, dst_taglist.tags[0]);
    ASSERT_EQ(MPD_TAG_ALBUM_ARTIST, dst_taglist.tags[1]);

}

UTEST(mympd_state, test_jukebox_filling_shared_across_copy) {
    struct t_jukebox_state source = {0};
    struct t_jukebox_state worker = {0};
    jukebox_state_default(&source);
    jukebox_state_default(&worker);

    jukebox_state_set_filling(&source, true);
    jukebox_state_copy(&source, &worker);
    ASSERT_TRUE(jukebox_state_is_filling(&worker));

    jukebox_state_free(&source);
    jukebox_state_set_filling(&worker, false);
    ASSERT_FALSE(jukebox_state_is_filling(&worker));
    jukebox_state_free(&worker);
}

UTEST(mympd_state, test_mpd_state_copy) {
    struct t_mpd_state *src = malloc(sizeof(struct t_mpd_state));
    mympd_mpd_state_default(src, NULL);

    struct t_mpd_state *dst = malloc(sizeof(struct t_mpd_state));
    mympd_mpd_state_copy(src, dst);
    ASSERT_EQ(6600U, dst->mpd_port);

    mympd_mpd_state_free(src);
    mympd_mpd_state_free(dst);
}

UTEST(mympd_state, test_view_profile_persistence_and_sorting) {
    char tempdir[] = "/tmp/mympd-view-profiles-test-XXXXXX";
    ASSERT_TRUE(mkdtemp(tempdir) != NULL);
    sds tempdir_sds = sdsnew(tempdir);
    sds state_dir = sdscatfmt(sdsempty(), "%S/state", tempdir_sds);
    sds partitions_dir = sdscatfmt(sdsempty(), "%S/partitions", state_dir);
    sds default_partition_dir = sdscatfmt(sdsempty(), "%S/default", partitions_dir);
    ASSERT_EQ(mkdir(state_dir, 0770), 0);
    ASSERT_EQ(mkdir(partitions_dir, 0770), 0);
    ASSERT_EQ(mkdir(default_partition_dir, 0770), 0);

    struct t_config config = {0};
    config.workdir = tempdir_sds;
    struct t_mympd_state state = {0};
    state.config = &config;
    list_init(&state.view_profiles);
    sds view_z = sdsnew("zView");
    sds view_a = sdsnew("aView");
    sds name = sdsnew("Profile");
    sds second_name = sdsnew("Second");
    sds settings = sdsnew("{\"viewFutureView\":{\"unknownSetting\":[null,{\"value\":true}]}}");

    ASSERT_TRUE(mympd_api_settings_view_save(&state, view_z, name, settings));
    ASSERT_TRUE(mympd_api_settings_view_save(&state, view_a, name, settings));
    ASSERT_TRUE(mympd_api_settings_view_save(&state, view_z, second_name, settings));

    sds response = mympd_api_settings_view_profiles_print(&state, sdsempty());
    char *view_a_json = strstr(response, "\"view\":\"aView\"");
    char *view_z_json = strstr(response, "\"view\":\"zView\"");
    ASSERT_TRUE(view_a_json != NULL && view_z_json != NULL && view_a_json < view_z_json);
    FREE_SDS(response);

    ASSERT_TRUE(mympd_api_settings_view_profiles_save(&state));
    ASSERT_TRUE(state_files_cleanup(tempdir_sds));
    mympd_api_settings_view_profiles_clear(&state);
    mympd_api_settings_view_profiles_read(&state);
    ASSERT_EQ(state.view_profiles.length, 3U);
    struct t_list_node *profile = list_get_node_by_key_value_p(&state.view_profiles, view_z, name);
    ASSERT_TRUE(profile != NULL);
    ASSERT_STREQ(settings, profile->user_data);
    ASSERT_TRUE(mympd_api_settings_view_profile_delete(&state, view_z, name));
    ASSERT_TRUE(mympd_api_settings_view_profiles_save(&state));
    mympd_api_settings_view_profiles_clear(&state);
    mympd_api_settings_view_profiles_read(&state);
    ASSERT_EQ(state.view_profiles.length, 2U);
    ASSERT_TRUE(list_get_node_by_key_value_p(&state.view_profiles, view_z, name) == NULL);

    mympd_api_settings_view_profiles_clear(&state);
    sds profiles_file = sdscatfmt(sdsempty(), "%S/state/%s", tempdir_sds, FILENAME_VIEW_PROFILES);
    ASSERT_EQ(unlink(profiles_file), 0);
    FREE_SDS(profiles_file);
    ASSERT_EQ(rmdir(default_partition_dir), 0);
    ASSERT_EQ(rmdir(partitions_dir), 0);
    ASSERT_EQ(rmdir(state_dir), 0);
    ASSERT_EQ(rmdir(tempdir), 0);
    FREE_SDS(state_dir);
    FREE_SDS(default_partition_dir);
    FREE_SDS(partitions_dir);
    FREE_SDS(view_z);
    FREE_SDS(view_a);
    FREE_SDS(name);
    FREE_SDS(second_name);
    FREE_SDS(settings);
    FREE_SDS(tempdir_sds);
}

UTEST(mympd_state, test_mympd_mpd_state_features_copy) {
    struct t_mpd_features src;
    mympd_mpd_state_features_default(&src);
    src.fingerprint = true;

    struct t_mpd_features dst;
    mympd_mpd_state_features_copy(&src, &dst);
    ASSERT_TRUE(dst.fingerprint);
    ASSERT_FALSE(dst.advqueue);

    mympd_mpd_state_features_default(&src);
    ASSERT_FALSE(src.fingerprint);
}
