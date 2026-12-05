"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the queue category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testQueuePlaylists() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_QUEUE_INSERT_PLAYLISTS",
        "MYMPD_API_QUEUE_INSERT_PLAYLIST_RANGE",
        "MYMPD_API_QUEUE_APPEND_PLAYLISTS",
        "MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE",
        "MYMPD_API_QUEUE_REPLACE_PLAYLISTS",
        "MYMPD_API_QUEUE_REPLACE_PLAYLIST_RANGE",
    ]);
    return testResult(failures);
}

apiTests.push(testQueuePlaylists);
