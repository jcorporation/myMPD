"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the player category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testOutputs() {
    const failures = [];

    const outputs = await runApiTest(failures, 'MYMPD_API_PLAYER_OUTPUT_LIST', {
        "offset": 0,
        "limit": 50
    }, 'List outputs');

    await runApiTest(failures, 'MYMPD_API_PLAYER_OUTPUT_GET', {
        "outputName": outputs.obj.result.data[0].name
    }, 'Get an output');

    await runApiTest(failures, 'MYMPD_API_PLAYER_OUTPUT_TOGGLE', {
        "outputId": outputs.obj.result.data[0].id,
        "enabled": true
    }, 'Get an output');

    await runApiTest(failures, 'MYMPD_API_PLAYER_OUTPUT_ATTRIBUTES_SET', {
        "outputId": outputs.obj.result.data[0].id,
        "attributes": {
            "allowed_formats": ""
        }
    }, 'Set output attributes');

    return testResult(failures);
}

apiTests.push(testOutputs);
