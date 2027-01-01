"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the playlists category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPlaylistsSmart() {
    const failures = [];

    await deleteAllPlaylists(failures);

    await runApiTest(failures, 'MYMPD_API_SETTINGS_SET', {
        "smartplsPrefix": "myMPDsmart",
        "smartpls": true
    }, 'Enable smart playlists');

    await runApiTest(failures, 'MYMPD_API_SMARTPLS_NEWEST_SAVE', {
        "plist": "myMPDsmart-newest",
        "timerange": 604800,
        "sort": "Title",
        "sortdesc": false,
        "maxentries": 100
    }, 'Create smart playlist newest');

    await runApiTest(failures, 'MYMPD_API_SMARTPLS_STICKER_SAVE', {
        "plist": "myMPDsmart-liked",
        "sticker": "like",
        "value": "2",
        "op": "=",
        "sort": "",
        "sortdesc": false,
        "maxentries": 100
    }, 'Create smart playlist sticker like');

    await runApiTest(failures, 'MYMPD_API_SMARTPLS_SEARCH_SAVE', {
        "plist": "myMPDsmart-search-test",
        "expression": "((Title contains \"test\"))",
        "sort": "Title",
        "sortdesc": false,
        "maxentries": 100
    }, 'Create smart playlist search test');

    // SAVE queues playlist regeneration in the background; avoid racing it with an explicit update.
    await new Promise(resolve => setTimeout(resolve, 2000));
    await runApiTest(failures, 'MYMPD_API_SMARTPLS_UPDATE', {
        "plist": "myMPDsmart-search-test"
    }, 'Update smartplaylist myMPDsmart-search-test');

    await runApiTest(failures, 'MYMPD_API_SMARTPLS_GET', {
        "plist": "myMPDsmart-liked"
    }, 'Get smart playlist myMPDsmart-liked');

    await runApiTest(failures, 'MYMPD_API_SMARTPLS_UPDATE_ALL', {
        "force": true
    }, 'Update all smart playlists');

    // UPDATE_ALL acknowledges immediately; allow its background playlist writes to finish before deletion.
    await new Promise(resolve => setTimeout(resolve, 2000));
    await deleteAllPlaylists(failures);

    return testResult(failures);
}

apiTests.push(testPlaylistsSmart);
