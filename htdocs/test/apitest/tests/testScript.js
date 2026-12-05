"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the script category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testScript() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_SCRIPT_VALIDATE",
        "MYMPD_API_SCRIPT_SAVE",
        "MYMPD_API_SCRIPT_LIST",
        "MYMPD_API_SCRIPT_GET",
        "MYMPD_API_SCRIPT_RELOAD",
        "MYMPD_API_SCRIPT_RM",
        "MYMPD_API_SCRIPT_EXECUTE",
        "MYMPD_API_SCRIPT_VAR_DELETE",
        "MYMPD_API_SCRIPT_VAR_LIST",
        "MYMPD_API_SCRIPT_VAR_SET",
        "MYMPD_API_SCRIPT_VERIFY_SIG",
        "MYMPD_API_SCRIPT_TMP_DELETE",
        "MYMPD_API_SCRIPT_TMP_GET",
        "MYMPD_API_SCRIPT_TMP_LIST",
        "MYMPD_API_SCRIPT_TMP_SET",
    ]);
    return testResult(failures);
}

apiTests.push(testScript);
