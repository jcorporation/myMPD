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
async function testScriptVar() {
    const failures = [];

    let scriptVars = await runApiTest(failures, 'MYMPD_API_SCRIPT_VAR_LIST', {
        "offset": 0,
        "limit": 1000
    }, 'List vars');

    for (const scriptVar of scriptVars.obj.result.data) {
        await runApiTest(failures, 'MYMPD_API_SCRIPT_VAR_DELETE', {
            "key": scriptVar.key
        }, 'Delete var');
        break;
    }

    await runApiTest(failures, 'MYMPD_API_SCRIPT_VAR_SET', {
        "key": "api-test-tmp",
        "value": "abc"
    }, 'Save var');

    await runApiTest(failures, 'MYMPD_API_SCRIPT_VAR_DELETE', {
        "key": "api-test-tmp"
    }, 'List scripts');

    return testResult(failures);
}

apiTests.push(testScriptVar);
