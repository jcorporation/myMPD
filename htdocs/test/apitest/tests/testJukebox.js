"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the jukebox category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testJukebox() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_JUKEBOX_LENGTH",
        "MYMPD_API_JUKEBOX_APPEND_URIS",
        "MYMPD_API_JUKEBOX_LIST",
        "MYMPD_API_JUKEBOX_RM",
        "MYMPD_API_JUKEBOX_CLEARERROR",
        "MYMPD_API_JUKEBOX_RESTART",
        "MYMPD_API_JUKEBOX_REFILL",
        "MYMPD_API_JUKEBOX_REFILL_ADD",
    ]);
    return testResult(failures);
}

apiTests.push(testJukebox);
