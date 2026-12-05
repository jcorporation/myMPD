"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the settings category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPresets() {
    const failures = [];

    // Remove all presets
    let settings = await runApiTest(failures, 'MYMPD_API_SETTINGS_GET', {}, 'Get settings');
    if (settings.obj.result.partition.presets.length > 0) {
        for (const preset of settings.obj.result.partition.presets) {
            await runApiTest(failures, 'MYMPD_API_PRESET_RM', { "name": preset }, `Remove preset ${preset}`);
        }
    }

    // Create new preset
    await runApiTest(failures, 'MYMPD_API_PLAYER_OPTIONS_SET', {
        "name": "test-preset",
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

    settings = await runApiTest(failures, 'MYMPD_API_SETTINGS_GET', {}, 'Get settings');
    recordAssertion(failures, settings.obj.result.partition.presets.length > 0,
        'No presets found');

    await runApiTest(failures, 'MYMPD_API_PRESET_APPLY', {
        "name": "test-preset"
    }, 'Apply preset');

    await runApiTest(failures, 'MYMPD_API_PRESET_RM', {
        "name": "test-preset"
    }, 'Apply preset');

    return testResult(failures);
}

apiTests.push(testPresets);
