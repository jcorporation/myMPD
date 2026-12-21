"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Records queue count and URI assertions against an expected sequence.
 * @param {string[]} failures Failure descriptions to accumulate.
 * @param {ApiRequestResult} queueResult Queue search request result.
 * @param {string[]} expectedUris Expected queue URI sequence.
 * @param {string} operation Queue operation being tested.
 * @returns {void}
 */
function recordQueueAssertions(failures, queueResult, expectedUris, operation) {
    const result = queueResult.obj?.result;
    const data = result?.data;
    if (!Array.isArray(data)) {
        recordAssertion(failures, false, operation + ': queue response has no data array');
        return;
    }

    recordAssertion(failures, result.returnedEntities === data.length,
        operation + ': returned entity count does not match queue data length');
    recordAssertion(failures, data.length === expectedUris.length,
        operation + ': queue content count mismatch');
    for (let i = 0; i < Math.min(data.length, expectedUris.length); i++) {
        recordAssertion(failures, data[i].uri === expectedUris[i],
            operation + ': queue URI mismatch at index ' + i);
    }
}

/**
 * Tests queue operations that accept multiple playlists.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testQueuePlaylists() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');
    await deleteAllPlaylists(failures);

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_APPEND_SEARCH', {
        "plist": "test_playlist1",
        "expression": "((Title contains 'tes'))",
        "sort": "Title",
        "sortdesc": false
    }, 'Create playlist from search');
    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_RM_RANGE', {
        "plist": "test_playlist1",
        "start": 50,
        "end": -1
    }, 'Crop first playlist');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_APPEND_SEARCH', {
        "plist": "test_playlist2",
        "expression": "((Title contains 'bo'))",
        "sort": "Title",
        "sortdesc": false
    }, 'Create playlist from search');
    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_RM_RANGE', {
        "plist": "test_playlist2",
        "start": 50,
        "end": -1
    }, 'Crop second playlist');

    const playlist1 = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "test_playlist1",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title"]
    }, 'Get playlist content');
    const playlist2 = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "test_playlist2",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title"]
    }, 'Get playlist content');
    const playlistUris = [
        ...playlist1.obj.result.data,
        ...playlist2.obj.result.data
    ].map((song) => song.uri);

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_PLAYLISTS', {
        "plists": [
            "test_playlist1",
            "test_playlist2"
        ],
        "play": false
    }, 'Append playlists');

    let actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordQueueAssertions(failures, actualQueueContent, playlistUris, 'Append playlists');

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_PLAYLISTS', {
        "plists": [
            "test_playlist1",
            "test_playlist2"
        ],
        "play": false
    }, 'Append playlists a second time');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordQueueAssertions(failures, actualQueueContent,
        [...playlistUris, ...playlistUris], 'Append playlists a second time');

    await runApiTest(failures, 'MYMPD_API_QUEUE_INSERT_PLAYLISTS', {
        "plists": [
            "test_playlist1",
            "test_playlist2"
        ],
        "play": false,
        "to": 0,
        "whence": 0
    }, 'Insert playlists at the beginning');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordQueueAssertions(failures, actualQueueContent,
        [...playlistUris, ...playlistUris, ...playlistUris], 'Insert playlists at the beginning');

    await runApiTest(failures, 'MYMPD_API_QUEUE_REPLACE_PLAYLISTS', {
        "plists": [
            "test_playlist1",
            "test_playlist2"
        ],
        "play": false,
        "to": 0,
        "whence": 0
    }, 'Replace queue with playlists');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordQueueAssertions(failures, actualQueueContent, playlistUris, 'Replace queue with playlists');

    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');
    await deleteAllPlaylists(failures);

    return testResult(failures);
}

apiTests.push(testQueuePlaylists);
