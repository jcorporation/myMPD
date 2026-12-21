"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the jukebox category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testJukebox() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_PLAYER_OPTIONS_SET', {
        "name": "default",
        "consume": "0",
        "random": false,
        "single": "0",
        "repeat": false,
        "replaygain": "off",
        "crossfade": 0,
        "mixrampDb": 0,
        "mixrampDelay": 0,
        "jukeboxMode": "off",
        "jukeboxPlaylist": "Database",
        "jukeboxQueueLength": 1,
        "jukeboxLastPlayed": 24,
        "jukeboxUniqueTag": "Album",
        "jukeboxIgnoreHated": true,
        "jukeboxAutostart": true,
        "jukeboxFilterInclude": "",
        "jukeboxFilterExclude": "",
        "jukeboxMinSongDuration": 60,
        "autoPlay": false
    }, 'Reset player and jukebox options');

    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear playback queue');
    await runApiTest(failures, 'MYMPD_API_JUKEBOX_CLEAR', {}, 'Clear jukebox queue');
    await runApiTest(failures, 'MYMPD_API_JUKEBOX_LENGTH', {}, 'Check jukebox queue length is empty', function(obj) {
        return obj.result.length === 0;
    });

    await runApiTest(failures, 'MYMPD_API_PLAYER_OPTIONS_SET', {
        "name": "default",
        "consume": "1",
        "random": false,
        "single": "0",
        "repeat": false,
        "replaygain": "off",
        "crossfade": 0,
        "mixrampDb": 0,
        "mixrampDelay": 0,
        "jukeboxMode": "song",
        "jukeboxPlaylist": "Database",
        "jukeboxQueueLength": 1,
        "jukeboxLastPlayed": 24,
        "jukeboxUniqueTag": "Album",
        "jukeboxIgnoreHated": true,
        "jukeboxAutostart": true,
        "jukeboxFilterInclude": "",
        "jukeboxFilterExclude": "",
        "jukeboxMinSongDuration": 60,
        "autoPlay": false
    }, 'Enable jukebox');

    // Wait for jukebox to be ready
    for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 2000));
        const state = await runApiTest(failures, 'MYMPD_API_PLAYER_STATE', {}, 'Get playback state');
        if (state.obj.result.state === 'play') {
            break;
        }
    }

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');

    const jukeboxQueue = await runApiTest(failures, 'MYMPD_API_JUKEBOX_LIST', {
        "offset": 0,
        "limit": 100,
        "expression": "",
        "fields": ["Title"]
    }, 'List jukebox queue', function(obj) {
        return checkReturnedEntities(obj) && obj.result.returnedEntities > 0;
    });

    await runApiTest(failures, 'MYMPD_API_JUKEBOX_RM', {
        "positions": [0, 1]
    }, 'Remove jukebox queue entries');

    let jukeboxQueueAfter = await runApiTest(failures, 'MYMPD_API_JUKEBOX_LIST', {
        "offset": 0,
        "limit": 100,
        "expression": "",
        "fields": ["Title"]
    }, 'List jukebox queue after removal', function(obj) {
        return checkReturnedEntities(obj) && obj.result.returnedEntities > 0;
    });

    recordAssertion(failures, jukeboxQueue.obj.result.data[0].uri !== jukeboxQueueAfter.obj.result.data[0].uri, 'Jukebox queue should be changed');
    recordAssertion(failures, jukeboxQueue.obj.result.data[1].uri !== jukeboxQueueAfter.obj.result.data[1].uri, 'Jukebox queue should be changed');

    await runApiTest(failures, 'MYMPD_API_JUKEBOX_REFILL', {}, 'Refill jukebox queue');

    // Wait for jukebox to be ready
    for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 2000));
        const jukeboxLength = await runApiTest(failures, 'MYMPD_API_JUKEBOX_LENGTH', {}, 'Check jukebox queue length has 100 entries');
        if (jukeboxLength.obj.result.length === 100) {
            break;
        }
    }
    await runApiTest(failures, 'MYMPD_API_JUKEBOX_LENGTH', {}, 'Check jukebox queue length has 100 entries', function(obj) {
        return obj.result.length === 100;
    });

    await runApiTest(failures, 'MYMPD_API_JUKEBOX_RM', {
        "positions": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
    }, 'Remove jukebox queue entries');

    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear playback queue');

    await runApiTest(failures, 'MYMPD_API_JUKEBOX_REFILL_ADD', {
        "addSongs": 5
    }, 'Refill jukebox queue');

    for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 2000));
        const state = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
            "expression": "",
            "sort": "Title",
            "sortdesc": false,
            "offset": 0,
            "limit": 100,
            "fields": ["Title"]
        }, 'Get queue');
        if (state.obj.result.returnedEntities >= 5) {
            break;
        }
    }

    await runApiTest(failures, 'MYMPD_API_JUKEBOX_RESTART', {}, 'Restart jukebox');
    await runApiTest(failures, 'MYMPD_API_JUKEBOX_CLEARERROR', {}, 'Clear jukebox error');

    const song = await runApiTest(failures, 'MYMPD_API_DATABASE_SEARCH', {
        "offset": 0,
        "limit": 2,
        "expression": "((any contains 'test'))",
        "sort": "Title",
        "sortdesc": false,
        "fields": ["Artist", "Album", "Title"]
    }, 'Search for song');
    recordAssertion(failures, song.obj.result.returnedEntities > 0, 'No songs found');

    await runApiTest(failures, 'MYMPD_API_JUKEBOX_APPEND_URIS', {
        "uris": [
            song.obj.result.data[0].uri,
            song.obj.result.data[1].uri
        ]
    }, 'Manual add jukebox entries');

    await runApiTest(failures, 'MYMPD_API_PLAYER_OPTIONS_SET', {
        "name": "default",
        "jukeboxMode": "off",
    }, 'Disable jukebox mode');
    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear playback queue');

    return testResult(failures);
}

apiTests.push(testJukebox);
