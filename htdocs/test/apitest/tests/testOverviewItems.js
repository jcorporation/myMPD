"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Exercises generic overview item collections and their ordering.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testOverviewItems() {
    const failures = [];
    const pageId = 'apitestOverview';
    let result = await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_LIST', {
        "pageId": pageId,
        "offset": 0,
        "limit": 99
    }, 'List overview items before cleanup', function(obj) {
        return checkReturnedEntities(obj);
    });
    for (let i = 0, j = result.obj.result.returnedEntities; i < j; i++) {
        await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_RM', {"pageId": pageId, "pos": 0},
            'Remove overview item ' + (i + 1) + ' of ' + j);
    }
    await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_LIST', {
        "pageId": pageId,
        "offset": 0,
        "limit": 99
    }, 'Verify overview page is empty', function(obj) {
        return checkReturnedEntities(obj) &&
            obj.result.initialized === true &&
            obj.result.returnedEntities === 0 &&
            obj.result.data.length === 0;
    });

    await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_SAVE', {
        "pageId": pageId,
        "replace": false,
        "oldpos": 0,
        "item": {
            "type": "icon",
            "name": "Test-Shortcut",
            "icon": "preview",
            "bgcolor": "#28a745",
            "color": "#f8f9fa",
            "image": "",
            "cmd": "appGoto",
            "route": {"view": "LibraryDatabaseAlbumList", "profile": "RecentlyAdded", "offset": 0, "limit": 100, "filter": "any", "sort": {"tag": "Added", "desc": false}, "tag": "Album", "search": ""},
            "options": [],
            "layout": {"size": "1x1"},
            "customData": {"key": "preserved"}
        }
    }, 'Save overview shortcut');

    await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_GET', {
        "pageId": pageId,
        "pos": 0
    }, 'Verify saved overview shortcut', function(obj) {
        return obj.result.data.name === 'Test-Shortcut' &&
            obj.result.data.route.view === 'LibraryDatabaseAlbumList' &&
            obj.result.data.route.profile === 'RecentlyAdded' &&
            obj.result.data.layout.size === '1x1' &&
            obj.result.data.customData.key === 'preserved';
    });

    await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_SAVE', {
        "pageId": pageId,
        "replace": false,
        "oldpos": 0,
        "item": {
            "type": "widget_iframe",
            "name": "test-iframe-widget",
            "refresh": 0,
            "layout": {"size": "2x2"},
            "uri": "http://localhost/"
        }
    }, 'Save overview iframe widget');

    await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_SAVE', {
        "pageId": pageId,
        "replace": false,
        "oldpos": 0,
        "item": {
            "type": "widget_script",
            "name": "test-script-widget",
            "refresh": 0,
            "layout": {"size": "2x2"},
            "script": "test",
            "arguments": {}
        }
    }, 'Save overview script widget');


    await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_MOVE', {
        "pageId": pageId,
        "from": 0,
        "to": 1
    }, 'Move overview item');
    await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_GET', {
        "pageId": pageId,
        "pos": 1
    }, 'Verify moved overview item', function(obj) {
        return obj.result.data.name === 'Test-Shortcut';
    });

    result = await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_LIST', {
        "pageId": pageId,
        "offset": 0,
        "limit": 99
    }, 'List overview items before final cleanup', function(obj) {
        return checkReturnedEntities(obj);
    });
    for (let i = 0, j = result.obj.result.returnedEntities; i < j; i++) {
        await runApiTest(failures, 'MYMPD_API_OVERVIEW_ITEM_RM', {"pageId": pageId, "pos": 0},
            'Remove overview item ' + (i + 1) + ' of ' + j);
    }

    return testResult(failures);
}

apiTests.push(testOverviewItems);
