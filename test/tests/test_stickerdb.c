/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"

#include "dist/utest/utest.h"
#include "src/mympd_client/stickerdb/internal.h"

UTEST(stickerdb, test_get_sticker_all_without_connection) {
    struct t_stickerdb_state stickerdb = {0};
    struct t_sticker sticker = {0};

    ASSERT_TRUE(get_sticker_all(&stickerdb, STICKER_TYPE_SONG, "song.flac", &sticker, false) == NULL);
}

UTEST(stickerdb, test_get_sticker_value_without_connection) {
    struct t_stickerdb_state stickerdb = {0};

    ASSERT_TRUE(get_sticker_value(&stickerdb, STICKER_TYPE_SONG, "song.flac", "rating") == NULL);
}
