"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the player category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPlayer() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_OPTIONS_SET', {
        "name": "default",
        "consume": "0",
        "random": false,
        "single": "0",
        "jukeboxMode": "off"
    }, 'Reset player and jukebox options');

    await runApiTest(failures, 'MYMPD_API_SETTINGS_SET', {
        "volumeMin": 0,
        "volumeMax": 90,
    }, 'Reset player and jukebox options');

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear playback queue');

    const songs = await runApiTest(failures, 'MYMPD_API_DATABASE_SEARCH', {
        "offset": 0,
        "limit": 3,
        "expression": "((any contains 'test'))",
        "sort": "Title",
        "sortdesc": false,
        "fields": ["Artist", "Album", "Title"]
    }, 'Search for song', function(obj) {
        return checkReturnedEntities(obj) &&
            obj.result.returnedEntities === 3;
    });

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_URIS', {
        "uris": [
            songs.obj.result.data[0].uri,
            songs.obj.result.data[1].uri,
            songs.obj.result.data[2].uri
        ],
        "play": false
    }, 'Add songs to queue');

    const queueSongs = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Priority",
        "sortdesc": false,
        "offset": 0,
        "limit": 50,
        "fields": ["Title"]
    }, 'Check for exactly 3 songs in queue', function(obj) {
        return checkReturnedEntities(obj) &&
            obj.result.returnedEntities === 3;
    });

    await runApiTest(failures, 'MYMPD_API_PLAYER_PLAY_SONG', {
        "songId": queueSongs.obj.result.data[1].id
    }, 'Play middle song');

    await runApiTest(failures, 'MYMPD_API_PLAYER_CURRENT_SONG', {}, 'Get current song', function(obj) {
        return obj.result.currentSongId === queueSongs.obj.result.data[1].id;
    });

    await runApiTest(failures, 'MYMPD_API_PLAYER_PAUSE', {}, 'Pause playback');
    await runApiTest(failures, 'MYMPD_API_PLAYER_RESUME', {}, 'Resume playback');
    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_PLAYER_PLAY', {}, 'Play playback');
    await runApiTest(failures, 'MYMPD_API_PLAYER_SEEK_CURRENT', {
        "seek": 5,
        "relative": true
    }, 'Seek playing song');

    await runApiTest(failures, 'MYMPD_API_PLAYER_PREV', {}, 'Play previous song');
    await runApiTest(failures, 'MYMPD_API_PLAYER_NEXT', {}, 'Play next song');

    await runApiTest(failures, 'MYMPD_API_PLAYER_STATE', {}, 'Get player state');
    await runApiTest(failures, 'MYMPD_API_PLAYER_CLEARERROR', {}, 'Clear player errors');

    await runApiTest(failures, 'MYMPD_API_PLAYER_VOLUME_SET', {
        "volume": 50
    }, 'Set absolute volume');
    await runApiTest(failures, 'MYMPD_API_PLAYER_VOLUME_CHANGE', {
        "volume": -5
    }, 'Change relative volume');
    await runApiTest(failures, 'MYMPD_API_PLAYER_VOLUME_GET', {},
        'Get volume', function(obj) {
            return obj.result.volume === 45;
        });

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear playback queue');

    return testResult(failures);
}

apiTests.push(testPlayer);
