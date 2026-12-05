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
    await runApiMethodTests(failures, [
        "MYMPD_API_PLAYER_OUTPUT_GET",
        "MYMPD_API_PLAYER_OUTPUT_LIST",
        "MYMPD_API_PLAYER_OUTPUT_TOGGLE",
        "MYMPD_API_PLAYER_OUTPUT_ATTRIBUTES_SET",
    ]);
    return testResult(failures);
}

apiTests.push(testOutputs);
