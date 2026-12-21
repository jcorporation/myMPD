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

    await runApiTest(failures, 'MYMPD_API_WEBRADIODB_UPDATE', {
        "force": false
    }, 'Update webradio database');

    const webradios = await runApiTest(failures, 'MYMPD_API_WEBRADIODB_SEARCH', {
        "offset": 0,
        "limit": 1000,
        "expression": "",
        "sort": "Name",
        "sortdesc": false
    }, 'List webradio stations');

    await runApiTest(failures, 'MYMPD_API_WEBRADIODB_RADIO_GET_BY_NAME', {
        "name": webradios.obj.result.data[0].Name
    }, 'Get webradio station by name');

    await runApiTest(failures, 'MYMPD_API_WEBRADIODB_RADIO_GET_BY_URI', {
        "uri": webradios.obj.result.data[0].StreamUri
    }, 'Get webradio station by uri');

    return testResult(failures);
}

apiTests.push(testWebradio);
