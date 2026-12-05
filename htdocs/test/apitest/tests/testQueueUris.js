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
async function testQueueUris() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_QUEUE_INSERT_URIS",
        "MYMPD_API_QUEUE_INSERT_URI_TAGS",
        "MYMPD_API_QUEUE_INSERT_URI_RESUME",
        "MYMPD_API_QUEUE_APPEND_URIS",
        "MYMPD_API_QUEUE_APPEND_URI_TAGS",
        "MYMPD_API_QUEUE_APPEND_URI_RESUME",
        "MYMPD_API_QUEUE_REPLACE_URIS",
        "MYMPD_API_QUEUE_REPLACE_URI_TAGS",
        "MYMPD_API_QUEUE_REPLACE_URI_RESUME",
    ]);
    return testResult(failures);
}

apiTests.push(testQueueUris);
