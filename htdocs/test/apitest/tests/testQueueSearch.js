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
async function testQueueSearch() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_SEARCH', {
        "expression": "((Title contains 'ende'))",
        "sort": "Title",
        "sortdesc": false,
        "play": false
    }, 'Append search to playlist');

    let actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 2000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures,
        actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');

    for (let i = 0; i < actualQueueContent.obj.result.returnedEntities; i++) {
        recordAssertion(failures,
            actualQueueContent.obj.result.data[i].Title.toLowerCase().includes('ende'),
            'Returned entity does not contain "ende"');
    }

    const queueLength = actualQueueContent.obj.result.returnedEntities;
    await runApiTest(failures, 'MYMPD_API_QUEUE_INSERT_SEARCH', {
        "expression": "((Title contains 'ende'))",
        "to": 0,
        "whence": 0,
        "sort": "Title",
        "sortdesc": false,
        "play": false
    }, 'Get current queue');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 2000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures,
        (queueLength * 2) === actualQueueContent.obj.result.returnedEntities,
        'Queue length does not match expected length after insert search');

    await runApiTest(failures, 'MYMPD_API_QUEUE_REPLACE_SEARCH', {
        "expression": "((Title contains 'ende'))",
        "sort": "Title",
        "sortdesc": false,
        "play": false
    }, 'Get current queue');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 2000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures,
        queueLength === actualQueueContent.obj.result.returnedEntities,
        'Queue length does not match expected length after replace search');

    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');
    return testResult(failures);
}

apiTests.push(testQueueSearch);
