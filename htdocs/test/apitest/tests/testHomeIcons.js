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
    let result = await runApiTest(failures, 'MYMPD_API_HOME_ICON_LIST', {},
        'List home icons before cleanup', function(obj) {
            return checkReturnedEntities(obj);
        });
    for (let i = 0, j = returnedEntities(result.obj); i < j; i++) {
        await runApiTest(failures, 'MYMPD_API_HOME_ICON_RM', { pos: 0 },
            'Remove home icon ' + (i + 1) + ' of ' + j);
    }
    result = await runApiTest(failures, 'MYMPD_API_HOME_ICON_LIST', {},
        'Verify home icon list is empty after cleanup', function(obj) {
            return checkReturnedEntities(obj) &&
                obj.result.returnedEntities === 0 &&
                obj.result.data.length === 0;
        });
    return testResult(failures);
}

apiTests.push(testHomeIcons);
