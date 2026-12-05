"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the queue category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testQueue() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_QUEUE_CROP",
        "MYMPD_API_QUEUE_CROP_OR_CLEAR",
        "MYMPD_API_QUEUE_ADD_RANDOM",
        "MYMPD_API_QUEUE_SAVE",
        "MYMPD_API_QUEUE_SEARCH",
        "MYMPD_API_QUEUE_RM_IDS",
        "MYMPD_API_QUEUE_RM_RANGE",
        "MYMPD_API_QUEUE_MOVE_POSITION",
        "MYMPD_API_QUEUE_MOVE_RELATIVE",
        "MYMPD_API_QUEUE_SHUFFLE",
        "MYMPD_API_QUEUE_PRIO_SET",
        "MYMPD_API_QUEUE_PRIO_SET_HIGHEST",
    ]);
    return testResult(failures);
}

apiTests.push(testQueue);
