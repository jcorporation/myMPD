"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the metadata category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testStickers() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_LIKE",
        "MYMPD_API_RATING",
        "MYMPD_API_STICKER_DELETE",
        "MYMPD_API_STICKER_GET",
        "MYMPD_API_STICKER_FIND",
        "MYMPD_API_STICKER_GET_ALL",
        "MYMPD_API_STICKER_NAMES",
        "MYMPD_API_STICKER_SET",
        "MYMPD_API_STICKER_INC",
        "MYMPD_API_STICKER_DEC",
        "MYMPD_API_STICKER_PLAYCOUNT",
        "MYMPD_API_STICKER_SET_PLAYED",
        "MYMPD_API_STICKER_RESET_PLAYED",
    ]);
    return testResult(failures);
}

apiTests.push(testStickers);
