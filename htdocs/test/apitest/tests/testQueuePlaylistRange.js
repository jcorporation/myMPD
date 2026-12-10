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
async function testQueuePlaylistRange() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');
    await deleteAllPlaylists(failures);

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_APPEND_SEARCH', {
        "plist": "test_playlist",
        "expression": "((Title contains 'tes'))",
        "sort": "Title",
        "sortdesc": false
    }, 'Create playlist from search');

    let playlist = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "test_playlist",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title"]
    }, 'Get playlist content');

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE', {
        "plist": "test_playlist",
        "start": 0,
        "end": 2,
        "play": false
    }, 'Insert playlist range');

    let actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === 2,
        'Queue content count mismatch');

    recordAssertion(failures, playlist.obj.result.data[0].uri === actualQueueContent.obj.result.data[0].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[1].uri === actualQueueContent.obj.result.data[1].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE', {
        "plist": "test_playlist",
        "start": 4,
        "end": 6,
        "play": false
    }, 'Insert playlist range');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === 4,
        'Queue content count mismatch');

    recordAssertion(failures, playlist.obj.result.data[0].uri === actualQueueContent.obj.result.data[0].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[1].uri === actualQueueContent.obj.result.data[1].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[4].uri === actualQueueContent.obj.result.data[2].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[5].uri === actualQueueContent.obj.result.data[3].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');

    await runApiTest(failures, 'MYMPD_API_QUEUE_INSERT_PLAYLIST_RANGE', {
        "plist": "test_playlist",
        "start": 7,
        "end": 9,
        "play": false,
        "to": 0,
        "whence": 0
    }, 'Insert playlist range');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === 6,
        'Queue content count mismatch');

    recordAssertion(failures, playlist.obj.result.data[7].uri === actualQueueContent.obj.result.data[0].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[8].uri === actualQueueContent.obj.result.data[1].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[0].uri === actualQueueContent.obj.result.data[2].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[1].uri === actualQueueContent.obj.result.data[3].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[4].uri === actualQueueContent.obj.result.data[4].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[5].uri === actualQueueContent.obj.result.data[5].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');

    await runApiTest(failures, 'MYMPD_API_QUEUE_REPLACE_PLAYLIST_RANGE', {
        "plist": "test_playlist",
        "start": 1,
        "end": 4,
        "play": false,
        "to": 0,
        "whence": 0
    }, 'Insert playlist range');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === 3,
        'Queue content count mismatch');

    recordAssertion(failures, playlist.obj.result.data[1].uri === actualQueueContent.obj.result.data[0].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[2].uri === actualQueueContent.obj.result.data[1].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');
    recordAssertion(failures, playlist.obj.result.data[3].uri === actualQueueContent.obj.result.data[2].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_PLAYLIST_RANGE');

    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');
    await deleteAllPlaylists(failures);

    return testResult(failures);
}

apiTests.push(testQueuePlaylistRange);
