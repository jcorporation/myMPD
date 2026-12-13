"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the script category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testScriptTmp() {
    const failures = [];

    let tmpVars = await runApiTest(failures, 'MYMPD_API_SCRIPT_TMP_LIST', {
        "offset": 0,
        "limit": 1000
    }, 'List tmp vars');

    for (const tmpVar of tmpVars.obj.result.data) {
        await runApiTest(failures, 'MYMPD_API_SCRIPT_TMP_DELETE', {
            "key": tmpVar.key
        }, 'Delete tmp var');
    }

    await runApiTest(failures, 'MYMPD_API_SCRIPT_TMP_SET', {
        "key": "api-test-tmp",
        "value": "abc",
        "lifetime": 300
    }, 'Save tmp var');

    await runApiTest(failures, 'MYMPD_API_SCRIPT_TMP_GET', {
        "key": "api-test-tmp"
    }, 'Get tmp var');

    await runApiTest(failures, 'MYMPD_API_SCRIPT_TMP_DELETE', {
        "key": "api-test-tmp"
    }, 'List scripts');

    return testResult(failures);
}

apiTests.push(testScriptTmp);
