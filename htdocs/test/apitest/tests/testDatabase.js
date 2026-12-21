"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the data category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testDatabase() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_DATABASE_FILESYSTEM_LIST",
        "MYMPD_API_DATABASE_TAG_LIST",
        "MYMPD_API_STATS",
        "MYMPD_API_DATABASE_LIST_RANDOM",
        "MYMPD_API_LAST_PLAYED_LIST",
        "MYMPD_API_PICTURE_LIST",
        "MYMPD_API_DATABASE_UPDATE",
        "MYMPD_API_DATABASE_RESCAN",
    ]);
    return testResult(failures);
}

apiTests.push(testDatabase);
