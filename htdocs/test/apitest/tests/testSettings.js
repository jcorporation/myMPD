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
async function testSettings() {
    const failures = [];

    const settings = await runApiTest(failures, 'MYMPD_API_SETTINGS_GET', {}, 'Get settings');
    if (settings.success) {
        await runApiTest(failures, 'MYMPD_API_CONNECTION_SAVE', {
            "mpdHost": settings.obj.result.mpdHost,
            "mpdPort": 6600,
            "mpdPass": "dontsetpassword",
            "mpdTimeout": 180000,
            "mpdKeepalive": true,
            "mpdBinarylimit": 1048576,
            "mpdStringnormalization": true,
            "stickerdbMpdHost": settings.obj.result.mpdHost,
            "stickerdbMpdPort": 6600,
            "stickerdbMpdPass": "dontsetpassword",
            "stickerdbMpdTimeout": 180000,
            "stickerdbMpdKeepalive": false,
            "musicDirectory": "auto",
            "playlistDirectory": "auto",
        }, 'Save connection settings');
    }

    await runApiTest(failures, 'MYMPD_API_LOGLEVEL', {
        "loglevel": 7
    }, "Set log level");

    await runApiTest(failures, 'MYMPD_API_VIEW_SAVE', {
        "view": "viewQueueCurrent",
        "mode": "table",
        "fields": ["Artist","Album","Title"]
    }, "Save view");

    return testResult(failures);
}

apiTests.push(testSettings);
