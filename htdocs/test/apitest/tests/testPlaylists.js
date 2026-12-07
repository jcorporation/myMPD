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

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_RM_ALL', {
        "plistType": "deleteAllPlaylists"
    }, 'Delete all playlists');

    const plist1 = await createPlaylist("test-plist", 5, true);
    failures.push(...plist1.failures);

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_RENAME', {
        "plist": "test-plist",
        "newName": "test-plist-renamed"
    }, 'Rename playlist',);

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_CLEAR', {
        "plist": "test-plist-renamed"
    }, 'Clear playlist',);

    await getPlaylist(failures, "test-plist-renamed", 0);

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_RM', {
        "plists": [
            "test-plist-renamed"
        ]
    }, 'Remove playlist',);

    return testResult(failures);
}

apiTests.push(testPlaylists);
