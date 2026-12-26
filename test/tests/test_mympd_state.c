/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/config/mympd_state.h"
#include "src/lib/sds/sds_extras.h"
#include "src/mympd_api/settings/views.h"

#include <string.h>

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

UTEST(mympd_state, test_mpd_state_copy) {
    struct t_mpd_state *src = malloc(sizeof(struct t_mpd_state));
    mympd_mpd_state_default(src, NULL);

    struct t_mpd_state *dst = malloc(sizeof(struct t_mpd_state));
    mympd_mpd_state_copy(src, dst);
    ASSERT_EQ(6600U, dst->mpd_port);

    mympd_mpd_state_free(src);
    mympd_mpd_state_free(dst);
}

UTEST(mympd_state, test_view_profile_views_print_alphabetically) {
    struct t_mympd_state state = {0};
    sds view_z = sdsnew("zView");
    sds view_a = sdsnew("aView");
    sds name = sdsnew("Profile");
    sds second_name = sdsnew("Second");
    sds settings = sdsnew("{}");

    ASSERT_TRUE(mympd_api_settings_view_save(&state, view_z, name, settings));
    ASSERT_TRUE(mympd_api_settings_view_save(&state, view_a, name, settings));
    ASSERT_TRUE(mympd_api_settings_view_save(&state, view_z, second_name, settings));

    sds response = mympd_api_settings_view_profiles_print(&state, sdsempty());
    char *view_a_json = strstr(response, "\"view\":\"aView\"");
    char *view_z_json = strstr(response, "\"view\":\"zView\"");
    ASSERT_TRUE(view_a_json != NULL && view_z_json != NULL && view_a_json < view_z_json);

    FREE_SDS(response);
    FREE_SDS(view_z);
    FREE_SDS(view_a);
    FREE_SDS(name);
    FREE_SDS(second_name);
    FREE_SDS(settings);
    mympd_api_settings_view_profiles_clear(&state);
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
