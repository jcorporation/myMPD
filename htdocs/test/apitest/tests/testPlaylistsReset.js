"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Resets playlist-related settings and verifies all playlists are removed.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPlaylistsReset() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_SETTINGS_SET', {
        "smartplsGenerateTagList": ""
    }, 'Reset smart playlist settings');

    await deleteAllPlaylists(failures);

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_LIST', {
        "searchstr": "",
        "type": 0,
        "offset": 0,
        "limit": 100,
        "sort": "Name",
        "sortdesc": false,
        "fields": ["Type", "Name", "Last-Modified"]
    }, 'Verify deleting all playlists leaves the list empty', function (obj) {
        return checkReturnedEntities(obj) &&
            obj.result.data.length === 0;
    });

    return testResult(failures);
}

apiTests.push(testPlaylistsReset);
