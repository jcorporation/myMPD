"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the trigger category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testTrigger() {
    const failures = [];

        let triggers = await runApiTest(failures, 'MYMPD_API_TRIGGER_LIST', {
        "offset": 0,
        "limit": 1000
    }, 'List triggers');

    for (const trigger of triggers.obj.result.data) {
        if (trigger.name === 'api-test-trigger') {
            await runApiTest(failures, 'MYMPD_API_TRIGGER_RM', {
                "id": trigger.id
            }, 'Delete trigger');
            break;
        }
    }

    await runApiTest(failures, 'MYMPD_API_TRIGGER_SAVE', {
        "id": -1,
        "name": "api-test-trigger",
        "event": 1,
        "script": "test script",
        "partition": "default",
        "arguments": {
          "argname1": "argvalue1"
        }
    }, 'Save trigger');

    triggers = await runApiTest(failures, 'MYMPD_API_TRIGGER_LIST', {
        "offset": 0,
        "limit": 1000
    }, 'List triggers');

    for (const trigger of triggers.obj.result.data) {
        if (trigger.name === 'api-test-timer') {
            await runApiTest(failures, 'MYMPD_API_TRIGGER_GET', {
                "id": trigger.id
            }, 'Get trigger');
            await runApiTest(failures, 'MYMPD_API_TRIGGER_RM', {
                "id": trigger.id
            }, 'Delete trigger');
            break;
        }
    }

    return testResult(failures);
}

apiTests.push(testTrigger);
