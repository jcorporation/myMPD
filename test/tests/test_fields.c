/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "dist/utest/utest.h"
#include "src/lib/fields.h"

UTEST(fields, fields_reset) {
    struct t_fields fields = {
        .mpd_tags = {
            .len = 2,
            .tags = {MPD_TAG_ARTIST, MPD_TAG_ALBUM}
        },
        .stickers = {
            .len = 2,
            .stickers = {STICKER_LIKE, STICKER_RATING},
            .user_defined = true
        }
    };

    fields_reset(&fields);

    ASSERT_EQ(fields.mpd_tags.len, 0U);
    ASSERT_EQ(fields.stickers.len, 0U);
    ASSERT_FALSE(fields.stickers.user_defined);
    for (unsigned i = 0; i < MPD_TAG_COUNT; i++) {
        ASSERT_EQ(fields.mpd_tags.tags[i], 0);
    }
    for (unsigned i = 0; i < STICKER_COUNT; i++) {
        ASSERT_EQ(fields.stickers.stickers[i], 0);
    }
}

UTEST(fields, fields_clone) {
    struct t_fields src = {
        .mpd_tags = {
            .len = 2,
            .tags = {MPD_TAG_ARTIST, MPD_TAG_ALBUM}
        },
        .stickers = {
            .len = 2,
            .stickers = {STICKER_LIKE, STICKER_RATING},
            .user_defined = true
        }
    };
    struct t_fields dst = {0};

    fields_clone(&src, &dst);
    ASSERT_EQ(dst.mpd_tags.len, src.mpd_tags.len);
    ASSERT_EQ(dst.mpd_tags.tags[0], src.mpd_tags.tags[0]);
    ASSERT_EQ(dst.mpd_tags.tags[1], src.mpd_tags.tags[1]);
    ASSERT_EQ(dst.stickers.len, src.stickers.len);
    ASSERT_EQ(dst.stickers.stickers[0], src.stickers.stickers[0]);
    ASSERT_EQ(dst.stickers.stickers[1], src.stickers.stickers[1]);
    ASSERT_EQ(dst.stickers.user_defined, src.stickers.user_defined);

    struct t_mympd_mpd_tags tags = src.mpd_tags;
    struct t_mympd_mpd_tags tags_copy = {0};
    mympd_mpd_tags_clone(&tags, &tags_copy);
    ASSERT_EQ(tags_copy.len, tags.len);
    ASSERT_EQ(tags_copy.tags[0], tags.tags[0]);
    ASSERT_EQ(tags_copy.tags[1], tags.tags[1]);
}

UTEST(fields, stickers_enable_all) {
    struct t_stickers stickers = {0};

    stickers_enable_all(&stickers, STICKER_TYPE_SONG);
    ASSERT_EQ(stickers.len, (size_t)STICKER_COUNT);
    ASSERT_TRUE(stickers.user_defined);
    for (unsigned i = 0; i < STICKER_COUNT; i++) {
        ASSERT_EQ(stickers.stickers[i], (enum mympd_sticker_names)i);
    }

    stickers_reset(&stickers);
    stickers_enable_all(&stickers, STICKER_TYPE_PLAYLIST);
    ASSERT_EQ(stickers.len, 2U);
    ASSERT_EQ(stickers.stickers[0], STICKER_LIKE);
    ASSERT_EQ(stickers.stickers[1], STICKER_RATING);
    ASSERT_TRUE(stickers.user_defined);
}

UTEST(fields, mympd_mpd_tags_reset) {
    struct t_mympd_mpd_tags tags = {
        .len = 2,
        .tags = {MPD_TAG_ARTIST, MPD_TAG_ALBUM}
    };

    mympd_mpd_tags_reset(&tags);

    ASSERT_EQ(tags.len, 0U);
    for (unsigned i = 0; i < MPD_TAG_COUNT; i++) {
        ASSERT_EQ(tags.tags[i], 0);
    }
}
