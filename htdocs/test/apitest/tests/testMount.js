"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the mount category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testMount() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_MOUNT_LIST",
        "MYMPD_API_MOUNT_NEIGHBOR_LIST",
        "MYMPD_API_MOUNT_MOUNT",
        "MYMPD_API_MOUNT_UNMOUNT",
        "MYMPD_API_MOUNT_URLHANDLER_LIST",
    ]);
    return testResult(failures);
}

apiTests.push(testMount);
