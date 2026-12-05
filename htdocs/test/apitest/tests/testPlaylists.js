"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the playlists category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPlaylists() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_PLAYLIST_RM",
        "MYMPD_API_PLAYLIST_CONTENT_CLEAR",
        "MYMPD_API_PLAYLIST_RENAME",
    ]);
    return testResult(failures);
}

apiTests.push(testPlaylists);
