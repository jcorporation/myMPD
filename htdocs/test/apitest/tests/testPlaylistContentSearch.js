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
async function testPlaylistContentSearch() {
    const failures = [];

    await deleteAllPlaylists(failures);

    let search1 = await runApiTest(failures, 'MYMPD_API_DATABASE_SEARCH', {
        "offset": 0,
        "limit": 200,
        "expression": "((Title contains \"testi\"))",
        "sort": "Title",
        "sortdesc": false,
        "fields": ["Title"]
    }, 'Get songs from database');

    let search2 = await runApiTest(failures, 'MYMPD_API_DATABASE_SEARCH', {
        "offset": 0,
        "limit": 200,
        "expression": "((Title contains \"testo\"))",
        "sort": "Title",
        "sortdesc": false,
        "fields": ["Title"]
    }, 'Get songs from database');

    let search3 = await runApiTest(failures, 'MYMPD_API_DATABASE_SEARCH', {
        "offset": 0,
        "limit": 200,
        "expression": "((Title contains \"tube\"))",
        "sort": "Title",
        "sortdesc": false,
        "fields": ["Title"]
    }, 'Get songs from database');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_APPEND_SEARCH', {
        "plist": "testSearch-plist",
        "expression": "((Title contains \"testi\"))",
        "sort": "Title",
        "sortdesc": false
    }, 'Append search to playlist');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_APPEND_SEARCH', {
        "plist": "testSearch-plist",
        "expression": "((Title contains \"testo\"))",
        "sort": "Title",
        "sortdesc": false
    }, 'Append search to playlist');

    let actualPlaylistContent = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "testSearch-plist",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title"]
    }, 'Get playlist content');

    let expectedPlaylistContent = search1.obj.result.data.concat(search2.obj.result.data);

    comparePlaylists(actualPlaylistContent.obj.result.data, expectedPlaylistContent, failures);

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_INSERT_SEARCH', {
        "plist": "testSearch-plist",
        "to": 0,
        "expression": "((Title contains \"tube\"))",
        "sort": "Title",
        "sortdesc": false
    }, 'Insert search to playlist');

    actualPlaylistContent = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "testSearch-plist",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title"]
    }, 'Get playlist content');

    expectedPlaylistContent = search3.obj.result.data.concat(search1.obj.result.data, search2.obj.result.data);

    comparePlaylists(actualPlaylistContent.obj.result.data, expectedPlaylistContent, failures);

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_REPLACE_SEARCH', {
        "plist": "testSearch-plist",
        "expression": "((Title contains \"tube\"))",
        "sort": "Title",
        "sortdesc": false
    }, 'Replayce playlist content with search');

    actualPlaylistContent = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "testSearch-plist",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title"]
    }, 'Get playlist content');

    comparePlaylists(actualPlaylistContent.obj.result.data, search3.obj.result.data, failures);

    await deleteAllPlaylists(failures);

    return testResult(failures);
}

apiTests.push(testPlaylistContentSearch);
