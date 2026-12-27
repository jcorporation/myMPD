"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Clears the configured home icons and verifies the list is empty.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testHomeIcons() {
    const failures = [];

    // Clear home icons
    let result = await runApiTest(failures, 'MYMPD_API_HOME_ICON_LIST', {
        "offset": 0,
        "limit": 1000
    }, 'List home icons before cleanup', function(obj) {
        return checkReturnedEntities(obj);
    });
    for (let i = 0, j = result.obj.result.returnedEntities; i < j; i++) {
        await runApiTest(failures, 'MYMPD_API_HOME_ICON_RM', { pos: 0 },
            'Remove home icon ' + (i + 1) + ' of ' + j);
    }
    await runApiTest(failures, 'MYMPD_API_HOME_ICON_LIST', {
        "offset": 0,
        "limit": 50
    }, 'Verify home icon list is empty after cleanup', function(obj) {
        return checkReturnedEntities(obj) &&
            obj.result.returnedEntities === 0 &&
            obj.result.data.length === 0;
    });

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_SAVE', {
        "replace": false,
        "oldpos": 0,
        "item": {
            "type": "icon",
            "name": "Test-Icon",
            "icon": "preview",
            "bgcolor": "#28a745",
            "color": "#f8f9fa",
            "image": "",
            "cmd": "appGoto",
            "route": {"view":"LibraryDatabaseAlbumList","profile":"RecentlyAdded","offset":0,"limit":100,"filter":"any","sort":{"tag":"Added","desc":false},"tag":"Album","search":""},
            "options": [],
            "customData": {"key":"preserved"}
        }
    }, 'Save home icon');

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_GET', {
        "pos": 0
    }, 'Verify saved home icon', function(obj) {
        return obj.result.data.name === 'Test-Icon' &&
            obj.result.data.route.view === 'LibraryDatabaseAlbumList' &&
            obj.result.data.route.profile === 'RecentlyAdded' &&
            obj.result.data.options.length === 0 &&
            obj.result.data.customData.key === 'preserved';
    });

    await runApiTest(failures, 'MYMPD_API_HOME_WIDGET_IFRAME_SAVE', {
        "replace": false,
        "oldpos": 0,
        "item": {
            "type": "widget_iframe",
            "name": "test-iframe-widget",
            "refresh": 0,
            "size": "2x2",
            "uri": "http://localhost/"
        }
    }, 'Save home widget iframe');

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_GET', {
        "pos": 1
    }, 'Verify saved home widget iframe', function(obj) {
        return obj.result.data.name === 'test-iframe-widget';
    });

    await runApiTest(failures, 'MYMPD_API_HOME_WIDGET_SCRIPT_SAVE', {
        "replace": false,
        "oldpos": 0,
        "item": {
            "type": "widget_script",
            "name": "test-script-widget",
            "refresh": 0,
            "size": "2x2",
            "script": "test",
            "arguments": {}
        }
    }, 'Save home widget script');

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_GET', {
        "pos": 2
    }, 'Verify saved home widget script', function(obj) {
            return obj.result.data.name === 'test-script-widget';
    });

    await runApiTest(failures, 'MYMPD_API_HOME_LAYOUT_SAVE', {
        "positions": [
            {"pos": 0, "column": 1, "row": 1, "columns": 12},
            {"pos": 1, "column": 3, "row": 1, "columns": 12},
            {"pos": 2, "column": 13, "row": 1, "columns": 13}
        ]
    }, 'Save exact home positions');

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_GET', {
        "pos": 1
    }, 'Verify saved home position', function(obj) {
        return obj.result.data.position.column === 3 &&
            obj.result.data.position.row === 1 &&
            obj.result.data.position.columns === 12;
    });

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_GET', {
        "pos": 2
    }, 'Verify saved wide-screen position', function(obj) {
        return obj.result.data.position.column === 13 &&
            obj.result.data.position.columns === 13;
    });

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_MOVE', {
        "from": 0,
        "to": 1
    }, 'Move home icon before its adjacent position');

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_MOVE', {
        "from": 0,
        "to": 2
    }, 'Move home icon before position 2');

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_GET', {
        "pos": 0
    }, 'Verify home icon at position 0', function(obj) {
        return obj.result.data.name === 'test-iframe-widget' &&
            obj.result.data.position.column === 3;
    });

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_GET', {
        "pos": 1
    }, 'Verify home icon at position 1', function(obj) {
        return obj.result.data.name === 'Test-Icon';
    });

    await runApiTest(failures, 'MYMPD_API_HOME_ICON_GET', {
        "pos": 2
    }, 'Verify home icon at position 2', function(obj) {
        return obj.result.data.name === 'test-script-widget';
    });

    // Cleanup
    result = await runApiTest(failures, 'MYMPD_API_HOME_ICON_LIST', {
        "offset": 0,
        "limit": 50
    }, 'List home icons before cleanup', function(obj) {
        return checkReturnedEntities(obj);
    });
    for (let i = 0, j = result.obj.result.returnedEntities; i < j; i++) {
        await runApiTest(failures, 'MYMPD_API_HOME_ICON_RM', { pos: 0 },
            'Remove home icon ' + (i + 1) + ' of ' + j);
    }

    return testResult(failures);
}

apiTests.push(testHomeIcons);
