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
    await runApiMethodTests(failures, [
        "MYMPD_API_TRIGGER_LIST",
        "MYMPD_API_TRIGGER_GET",
        "MYMPD_API_TRIGGER_SAVE",
        "MYMPD_API_TRIGGER_RM",
    ]);
    return testResult(failures);
}

apiTests.push(testTrigger);
