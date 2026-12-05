"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the player category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPlayer() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_PLAYER_PLAY_SONG",
        "MYMPD_API_PLAYER_VOLUME_CHANGE",
        "MYMPD_API_PLAYER_VOLUME_SET",
        "MYMPD_API_PLAYER_VOLUME_GET",
        "MYMPD_API_PLAYER_PAUSE",
        "MYMPD_API_PLAYER_RESUME",
        "MYMPD_API_PLAYER_PLAY",
        "MYMPD_API_PLAYER_SEEK_CURRENT",
        "MYMPD_API_PLAYER_NEXT",
        "MYMPD_API_PLAYER_PREV",
        "MYMPD_API_PLAYER_CURRENT_SONG",
        "MYMPD_API_PLAYER_STATE",
        "MYMPD_API_PLAYER_CLEARERROR",

    ]);
    return testResult(failures);
}

apiTests.push(testPlayer);
