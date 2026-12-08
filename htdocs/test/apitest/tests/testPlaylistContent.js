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
async function testPlaylistsContent() {
    const failures = [];

    await deleteAllPlaylists(failures);

    for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 5; j++) {
            await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_APPEND_SEARCH', {
                "plist": "test-plist" + i,
                "expression": "((Title contains \"testi\"))",
                "sort": "Title",
                "sortdesc": false
            }, 'Append search to playlist');
        }
    }

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_DEDUP', {
        "plist": "test-plist1",
        "remove": true
    }, 'Deduplicate playlist');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_VALIDATE', {
        "plist": "test-plist1",
        "remove": true
    }, 'Validate playlist');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_VALIDATE_DEDUP', {
        "plist": "test-plist2",
        "remove": true
    }, 'Deduplicate and validate playlist');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_SORT', {
        "plist": "test-plist2",
        "tag": "Title",
        "sortdesc": false
    }, 'Sort playlist');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_ENUMERATE', {
        "plist": "test-plist2"
    }, 'Enumerate playlist');

    await runApiMethodTests(failures, [
        "MYMPD_API_PLAYLIST_CONTENT_DEDUP_ALL",
        "MYMPD_API_PLAYLIST_CONTENT_VALIDATE_ALL",
        "MYMPD_API_PLAYLIST_CONTENT_VALIDATE_DEDUP_ALL",
    ]);

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_MOVE_TO_PLAYLIST', {
        "srcPlist": "test-plist1",
        "dstPlist": "test-plist2",
        "positions": [0, 1],
        "mode": 0
    }, 'Move songs between playlists');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_RM_POSITIONS', {
        "plist": "test-plist2",
        "positions": [0, 1]
    }, 'Remove positions from playlist');


    let actualPlaylistContentBefore = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "test-plist4",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title"]
    }, 'Get playlist content');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_MOVE_POSITION', {
        "plist": "test-plist4",
        "from": 0,
        "to": 1
    }, 'Move position in playlist');

    let actualPlaylistContentAfter = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "test-plist4",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title"]
    }, 'Get playlist content');

    recordAssertion(failures, actualPlaylistContentBefore.obj.result.data[0].uri !== actualPlaylistContentAfter.obj.result.data[1].uri, 'Positions should be swapped: 0-1');
    recordAssertion(failures, actualPlaylistContentBefore.obj.result.data[1].uri !== actualPlaylistContentAfter.obj.result.data[0].uri, 'Positions should be swapped: 1-0');

    actualPlaylistContentBefore = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "test-plist4",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title"]
    }, 'Get playlist content');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_MOVE_POSITION', {
        "plist": "test-plist4",
        "from": 2,
        "to": 0
    }, 'Move position in playlist');

    actualPlaylistContentAfter = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "test-plist4",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title"]
    }, 'Get playlist content');

    recordAssertion(failures, actualPlaylistContentBefore.obj.result.data[2].uri === actualPlaylistContentAfter.obj.result.data[0].uri, 'Move from position 2 to 0 should move the original third entry to position 0');
    recordAssertion(failures, actualPlaylistContentBefore.obj.result.data[0].uri === actualPlaylistContentAfter.obj.result.data[1].uri, 'Move from position 2 to 0 should move the original first entry to position 1');
    recordAssertion(failures, actualPlaylistContentBefore.obj.result.data[1].uri === actualPlaylistContentAfter.obj.result.data[2].uri, 'Move from position 2 to 0 should move the original second entry to position 2');

    await deleteAllPlaylists(failures);

    return testResult(failures);
}

apiTests.push(testPlaylistsContent);
