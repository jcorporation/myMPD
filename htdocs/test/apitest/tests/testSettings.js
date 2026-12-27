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
        "view": "viewPlaybackQueueCurrent",
        "name": "Default",
        "settings": {
            "viewPlaybackQueueCurrent": {"mode": "table", "fields": ["Artist", "Album", "Title"]}
        }
    }, "Save default view profile");

    await runApiTest(failures, 'MYMPD_API_VIEW_SAVE', {
        "view": "viewFutureView",
        "name": "TestProfile",
        "settings": {
            "viewLibraryDatabaseAlbumDetail": {"mode": "list", "fields": ["Album"]},
            "viewLibraryDatabaseAlbumDetailInfo": {"mode": "table", "fields": ["Artist"]}
        }
    }, "Save named view profile");

    await runApiTest(failures, 'MYMPD_API_VIEW_SAVE', {
        "view": "viewFutureView",
        "name": "SecondProfile",
        "settings": {
            "viewFutureView": {"mode": "grid", "fields": ["Artist"], "custom": {"enabled": true}}
        }
    }, "Save second profile for the same view");

    const profileSettings = await runApiTest(failures, 'MYMPD_API_SETTINGS_GET', {}, 'Get saved view profiles');
    if (profileSettings.success) {
        const defaultProfile = profileSettings.obj.result.viewProfiles.find(item =>
            item.view === 'viewPlaybackQueueCurrent' && item.name === 'Default'
        );
        const profiles = profileSettings.obj.result.viewProfiles.filter(item =>
            item.view === 'viewFutureView'
        );
        const profile = profiles.find(item => item.name === 'TestProfile');
        const secondProfile = profiles.find(item => item.name === 'SecondProfile');
        if (defaultProfile?.settings?.viewPlaybackQueueCurrent?.fields?.[0] !== 'Artist' ||
            profiles.length < 2 || profile === undefined || profile.settings === undefined ||
            profile.settings.viewLibraryDatabaseAlbumDetail.mode !== 'list' ||
            profile.settings.viewLibraryDatabaseAlbumDetail.fields[0] !== 'Album' ||
            profile.settings.viewLibraryDatabaseAlbumDetailInfo.mode !== 'table' ||
            profile.settings.viewLibraryDatabaseAlbumDetailInfo.fields[0] !== 'Artist' ||
            secondProfile === undefined || secondProfile.settings === undefined ||
            secondProfile.settings.viewFutureView.mode !== 'grid' ||
            secondProfile.settings.viewFutureView.fields[0] !== 'Artist' ||
            secondProfile.settings.viewFutureView.custom.enabled !== true ||
            'mode' in profile || 'fields' in profile)
        {
            failures.push('Saved view profiles were not returned separately in settings');
        }
    }

    await runApiTest(failures, 'MYMPD_API_VIEW_RM', {
        "view": "viewFutureView",
        "name": "TestProfile"
    }, 'Delete named view profile');

    await runApiTest(failures, 'MYMPD_API_VIEW_RM', {
        "view": "viewFutureView",
        "name": "SecondProfile"
    }, 'Delete second view profile');

    return testResult(failures);
}

apiTests.push(testSettings);
