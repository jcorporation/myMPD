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
async function testQueue() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');
    await deleteAllPlaylists(failures);

    await runApiTest(failures, 'MYMPD_API_QUEUE_ADD_RANDOM', {
        "plist": "Database",
        "quantity": 20,
        "mode": 1,
        "play": true
    }, 'Add random songs to queue');

    // Wait for playing state
    for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 2000));
        const state = await runApiTest(failures, 'MYMPD_API_PLAYER_STATE', {}, 'Get playback state');
        if (state.obj.result.state === 'play') {
            break;
        }
    }

    await runApiTest(failures, 'MYMPD_API_QUEUE_CROP', {}, 'Crop queue');

    await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 100,
        "fields": ["Title"]
    }, 'Search queue', function (obj) {
        // One playing song must be in the queue
        return checkReturnedEntities(obj) &&
            obj.result.returnedEntities === 1;
    });

    await runApiTest(failures, 'MYMPD_API_QUEUE_CROP_OR_CLEAR', {}, 'Crop or clear queue');

    await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 100,
        "fields": ["Title"]
    }, 'Search queue', function (obj) {
        // One playing song must be in the queue
        return checkReturnedEntities(obj) &&
            obj.result.returnedEntities === 1;
    });

    await runApiTest(failures, 'MYMPD_API_QUEUE_ADD_RANDOM', {
        "plist": "Database",
        "quantity": 10,
        "mode": 2,
        "play": true
    }, 'Add random albums to queue');

    // Wait for playing state
    for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 2000));
        const state = await runApiTest(failures, 'MYMPD_API_PLAYER_STATE', {}, 'Get playback state');
        if (state.obj.result.state === 'play') {
            break;
        }
    }

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');

    let curQueue = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 100,
        "fields": ["Title"]
    }, 'Search queue');

    await runApiTest(failures, 'MYMPD_API_QUEUE_SHUFFLE', {}, 'Shuffle queue');

    await runApiTest(failures, 'MYMPD_API_QUEUE_RM_IDS', {
        "songIds": [
            curQueue.obj.result.data[0].id,
            curQueue.obj.result.data[1].id
        ]
    }, 'Remove queue ids');

    await runApiTest(failures, 'MYMPD_API_QUEUE_RM_RANGE', {
        "start": 1,
        "end": 3
    }, 'Remove queue range');

    await runApiTest(failures, 'MYMPD_API_QUEUE_SAVE', {
        "plist": "test-plist",
        "mode": "create"
    }, 'Save queue');

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_RM', {
        "plists": ["test-plist"]
    }, 'Remove playlist');

    let beforeQueue = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 100,
        "fields": ["Title"]
    }, 'Search queue');

    await runApiTest(failures, 'MYMPD_API_QUEUE_MOVE_POSITION', {
        "from": 0,
        "to": 1
    }, 'Move song to position up');

    await runApiTest(failures, 'MYMPD_API_QUEUE_MOVE_POSITION', {
        "from": 5,
        "to": 3
    }, 'Move song to position down');

    let afterQueue = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 100,
        "fields": ["Title"]
    }, 'Search queue');

    recordAssertion(failures, beforeQueue.obj.result.data[0].uri === afterQueue.obj.result.data[1].uri,
        'Song URIs must be swapped: 0 to 1');
    recordAssertion(failures, beforeQueue.obj.result.data[1].uri === afterQueue.obj.result.data[0].uri,
        'Song URIs must be swapped: 1 to 0');

    recordAssertion(failures, beforeQueue.obj.result.data[5].uri === afterQueue.obj.result.data[3].uri,
        'Song URI from position 5 must move to position 3');
    recordAssertion(failures, beforeQueue.obj.result.data[3].uri === afterQueue.obj.result.data[4].uri,
        'Song URI from position 3 must move to position 4');
    recordAssertion(failures, beforeQueue.obj.result.data[4].uri === afterQueue.obj.result.data[5].uri,
        'Song URI from position 4 must move to position 5');

    await runApiTest(failures, 'MYMPD_API_QUEUE_MOVE_RELATIVE', {
        "songIds": [
            afterQueue.obj.result.data[0].id,
            afterQueue.obj.result.data[1].id,
            afterQueue.obj.result.data[2].id
        ],
        "to": 5,
        "whence": 0
    }, 'Move song to position relative up');

    curQueue = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 100,
        "fields": ["Title"]
    }, 'Search queue');

    recordAssertion(failures, afterQueue.obj.result.data[0].uri === curQueue.obj.result.data[2].uri,
        'Song URI from position 0 must move to position 2');
    recordAssertion(failures, afterQueue.obj.result.data[1].uri === curQueue.obj.result.data[3].uri,
        'Song URI from position 1 must move to position 3');
    recordAssertion(failures, afterQueue.obj.result.data[2].uri === curQueue.obj.result.data[4].uri,
        'Song URI from position 2 must move to position 4');

    await runApiTest(failures, 'MYMPD_API_QUEUE_MOVE_RELATIVE', {
        "songIds": [
            afterQueue.obj.result.data[5].id,
            afterQueue.obj.result.data[6].id,
            afterQueue.obj.result.data[7].id
        ],
        "to": 0,
        "whence": 0
    }, 'Move song to position relative down');

    afterQueue = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 100,
        "fields": ["Title"]
    }, 'Search queue');

    recordAssertion(failures, curQueue.obj.result.data[5].uri === afterQueue.obj.result.data[0].uri,
        'Song URI from position 5 must move to position 0');
    recordAssertion(failures, curQueue.obj.result.data[6].uri === afterQueue.obj.result.data[1].uri,
        'Song URI from position 6 must move to position 1');
    recordAssertion(failures, curQueue.obj.result.data[7].uri === afterQueue.obj.result.data[2].uri,
        'Song URI from position 7 must move to position 2');

    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');

    return testResult(failures);
}

apiTests.push(testQueue);
