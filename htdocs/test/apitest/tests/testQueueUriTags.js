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
async function testQueueUriTags() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_URI_TAGS', {
        "uri": "http://example.com/song0.mp3",
        "play": false,
        "tags": {
            "Title": "title0",
            "Artist": "artist0"
        }
    }, 'Get current queue');

    await runApiTest(failures, 'MYMPD_API_QUEUE_INSERT_URI_TAGS', {
        "uri": "http://example.com/song1.mp3",
        "to": 0,
        "whence": 0,
        "play": false,
        "tags": {
            "Title": "title1",
            "Artist": "artist1"
        }
    }, 'Get current queue');

    let actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Priority",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title", "Artist"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.data.length == 2,
        'Queue content count mismatch');

    recordAssertion(failures, actualQueueContent.obj.result.data[0].uri === "http://example.com/song1.mp3",
        'Queue content mismatch for MYMPD_API_QUEUE_INSERT_URI_TAGS');
    recordAssertion(failures, actualQueueContent.obj.result.data[0].Title === "title1",
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_URI_TAGS');
    recordAssertion(failures, actualQueueContent.obj.result.data[0].Artist[0] === "artist1",
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_URI_TAGS');

    recordAssertion(failures, actualQueueContent.obj.result.data[1].uri === "http://example.com/song0.mp3",
        'Queue content mismatch for MYMPD_API_QUEUE_INSERT_URI_TAGS');
    recordAssertion(failures, actualQueueContent.obj.result.data[1].Title === "title0",
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_URI_TAGS');
    recordAssertion(failures, actualQueueContent.obj.result.data[1].Artist[0] === "artist0",
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_URI_TAGS');

    await runApiTest(failures, 'MYMPD_API_QUEUE_REPLACE_URI_TAGS', {
        "uri": "http://example.com/song.mp3",
        "play": false,
        "tags": {
            "Title": "title",
            "Artist": "artist"
        }
    }, 'Get current queue');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Priority",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title", "Artist"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.data.length == 1,
        'Queue content count mismatch');

    recordAssertion(failures, actualQueueContent.obj.result.data[0].uri === "http://example.com/song.mp3",
        'Uri mismatch for MYMPD_API_QUEUE_REPLACE_URI_TAGS');
    recordAssertion(failures, actualQueueContent.obj.result.data[0].Title === "title",
        'Title mismatch for MYMPD_API_QUEUE_REPLACE_URI_TAGS');
    recordAssertion(failures, actualQueueContent.obj.result.data[0].Artist[0] === "artist",
        'Artist mismatch for MYMPD_API_QUEUE_REPLACE_URI_TAGS');

    return testResult(failures);
}

apiTests.push(testQueueUriTags);
