"use strict";
/* global apiTests, runApiTest, setApiTestSession, testConfig, testResult */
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

    await runApiTest(failures, 'MYMPD_API_SESSION_LOGIN', {
        "pin": testConfig.pin
    }, 'Login with pin', function (obj) {
        if (obj.result.session && obj.result.session !== '') {
            setApiTestSession(obj.result.session);
            return true;
        }
        return false;
    });

    await runApiTest(failures, 'MYMPD_API_SESSION_VALIDATE', {}, 'Logout');

    await runApiTest(failures, 'MYMPD_API_SESSION_LOGOUT', {}, 'Logout');

    setApiTestSession('');
    return testResult(failures);
}

apiTests.push(testSession);
