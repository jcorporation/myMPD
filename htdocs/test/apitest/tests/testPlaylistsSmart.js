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
async function testPlaylistsSmart() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_SMARTPLS_UPDATE_ALL",
        "MYMPD_API_SMARTPLS_UPDATE",
        "MYMPD_API_SMARTPLS_NEWEST_SAVE",
        "MYMPD_API_SMARTPLS_STICKER_SAVE",
        "MYMPD_API_SMARTPLS_SEARCH_SAVE",
        "MYMPD_API_SMARTPLS_GET",
    ]);
    return testResult(failures);
}

apiTests.push(testPlaylistsSmart);
