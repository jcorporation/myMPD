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
async function testCaches() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_CACHES_CREATE",
        "MYMPD_API_CACHE_DISK_CLEAR",
        "MYMPD_API_CACHE_DISK_CROP",

    ]);
    return testResult(failures);
}

apiTests.push(testCaches);
