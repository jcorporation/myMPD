"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the timer category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testTimer() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_TIMER_SAVE",
        "MYMPD_API_TIMER_LIST",
        "MYMPD_API_TIMER_GET",
        "MYMPD_API_TIMER_RM",
        "MYMPD_API_TIMER_TOGGLE",
    ]);
    return testResult(failures);
}

apiTests.push(testTimer);
