"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the webradio category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testWebradio() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_WEBRADIODB_UPDATE",
        "MYMPD_API_WEBRADIODB_SEARCH",
        "MYMPD_API_WEBRADIODB_RADIO_GET_BY_NAME",
        "MYMPD_API_WEBRADIODB_RADIO_GET_BY_URI",
    ]);
    return testResult(failures);
}

apiTests.push(testWebradio);
