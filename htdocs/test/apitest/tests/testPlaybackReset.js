"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Stops playback and clears player, queue, and jukebox state.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPlaybackReset() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_PLAYER_OPTIONS_SET', {
        "name": "default",
        "consume": "0",
        "random": false,
        "single": "1",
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

    return testResult(failures);
}

apiTests.push(testPlaybackReset);
