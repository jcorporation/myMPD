"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the session category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testSession() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_SESSION_LOGIN",
        "MYMPD_API_SESSION_LOGOUT",
        "MYMPD_API_SESSION_VALIDATE",
    ]);
    return testResult(failures);
}

apiTests.push(testSession);
