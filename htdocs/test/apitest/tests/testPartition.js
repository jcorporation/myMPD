"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the partition category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPartition() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_PARTITION_LIST",
        "MYMPD_API_PARTITION_NEW",
        "MYMPD_API_PARTITION_SAVE",
        "MYMPD_API_PARTITION_RM",
        "MYMPD_API_PARTITION_OUTPUT_MOVE",
    ]);
    return testResult(failures);
}

apiTests.push(testPartition);
