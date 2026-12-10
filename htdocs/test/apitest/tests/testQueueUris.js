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
async function testQueueUris() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');

    let songs = await runApiTest(failures, 'MYMPD_API_DATABASE_SEARCH', {
        "offset": 0,
        "limit": 200,
        "expression": "((any contains \"test\"))",
        "sort": "Title",
        "sortdesc": false,
        "fields": ["Title"]
    }, 'Get songs from database');

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_URIS', {
        "uris": [
            songs.obj.result.data[0].uri,
            songs.obj.result.data[1].uri
        ],
        "play": false
    }, 'Get current queue');

    await runApiTest(failures, 'MYMPD_API_QUEUE_INSERT_URIS', {
        "uris": [
            songs.obj.result.data[2].uri,
            songs.obj.result.data[3].uri
        ],
        "to": 0,
        "whence": 0,
        "play": false
    }, 'Get current queue');

    let actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.data.length == 4,
        'Queue content count mismatch');

    recordAssertion(failures, songs.obj.result.data[2].uri === actualQueueContent.obj.result.data[0].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_INSERT_URIS');
    recordAssertion(failures, songs.obj.result.data[3].uri === actualQueueContent.obj.result.data[1].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_INSERT_URIS');
    recordAssertion(failures, songs.obj.result.data[0].uri === actualQueueContent.obj.result.data[2].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_INSERT_URIS');
    recordAssertion(failures, songs.obj.result.data[1].uri === actualQueueContent.obj.result.data[3].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_INSERT_URIS');

    await runApiTest(failures, 'MYMPD_API_QUEUE_REPLACE_URIS', {
        "uris": [
            songs.obj.result.data[0].uri,
            songs.obj.result.data[1].uri
        ],
        "play": false
    }, 'Get current queue');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.data.length == 2,
        'Queue content count mismatch');

    recordAssertion(failures, songs.obj.result.data[0].uri === actualQueueContent.obj.result.data[0].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_URIS');
    recordAssertion(failures, songs.obj.result.data[1].uri === actualQueueContent.obj.result.data[1].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_URIS');

    return testResult(failures);
}

apiTests.push(testQueueUris);
