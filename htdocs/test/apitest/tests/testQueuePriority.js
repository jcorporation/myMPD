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
async function testQueuePriority() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');

    await runApiTest(failures, 'MYMPD_API_QUEUE_ADD_RANDOM', {
        "plist": "Database",
        "quantity": 4,
        "mode": 1,
        "play": false
    }, 'Add random songs to queue');

    // Wait for filled queue
    let curQueue;
    for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 2000));
        curQueue = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
            "expression": "",
            "sort": "Title",
            "sortdesc": false,
            "offset": 0,
            "limit": 100,
            "fields": ["Title"]
        }, 'Search queue');
        if (curQueue.obj.result.data.length === 20) {
            break;
        }
    }

    await runApiTest(failures, 'MYMPD_API_QUEUE_PRIO_SET', {
        "songIds": [
            curQueue.obj.result.data[0].id,
            curQueue.obj.result.data[1].id
        ],
        "priority": 10
    }, 'Set song priority');

    curQueue = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 100,
        "fields": ["Title"]
    }, 'Search queue', function(obj) {
        return checkReturnedEntities(obj) &&
            obj.result.data[0].Priority === 10 &&
            obj.result.data[1].Priority === 10;
    });

    await runApiTest(failures, 'MYMPD_API_PLAYER_OPTIONS_SET', {
        "name": "default",
        "random": true,
    }, 'Enable random mode');

    await runApiTest(failures, 'MYMPD_API_PLAYER_PLAY', {}, 'Start playback');

    await runApiTest(failures, 'MYMPD_API_QUEUE_PRIO_SET_HIGHEST', {
        "songIds": [
            curQueue.obj.result.data[2].id,
            curQueue.obj.result.data[3].id
        ]
    }, 'Set song priority to highest');

    await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 100,
        "fields": ["Title"]
    }, 'Search queue', function(obj) {
        return checkReturnedEntities(obj) &&
            obj.result.data[2].Priority === 11 &&
            obj.result.data[3].Priority === 11;
    });

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');

    return testResult(failures);
}

apiTests.push(testQueuePriority);
