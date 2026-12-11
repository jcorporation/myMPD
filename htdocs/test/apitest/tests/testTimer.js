"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the timer category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testTimer() {
    const failures = [];

    let timers = await runApiTest(failures, 'MYMPD_API_TIMER_LIST', {
        "offset": 0,
        "limit": 1000
    }, 'List vars');

    for (const timer of timers.obj.result.data) {
        if (timer.name === 'api-test-timer') {
            await runApiTest(failures, 'MYMPD_API_TIMER_RM', {
                "timerid": timer.timerid
            }, 'Delete timer');
            break;
        }
    }

    await runApiTest(failures, 'MYMPD_API_TIMER_SAVE', {
        "timerid": 0,
        "name": "api-test-timer",
        "interval": 86400,
        "enabled": true,
        "startHour": 7,
        "startMinute": 0,
        "weekdays": [
          false,
          false,
          false,
          false,
          false,
          true,
          true
        ],
        "action": "player",
        "subaction": "startplay",
        "volume": 50,
        "playlist": "Database",
        "preset": "default",
        "arguments": {
          "arg1": "value1"
        }
    }, 'Save var');

    timers = await runApiTest(failures, 'MYMPD_API_TIMER_LIST', {
        "offset": 0,
        "limit": 1000
    }, 'List vars');

    for (const timer of timers.obj.result.data) {
        if (timer.name === 'api-test-timer') {
            await runApiTest(failures, 'MYMPD_API_TIMER_GET', {
                "timerid": timer.timerid
            }, 'Get timer');
            await runApiTest(failures, 'MYMPD_API_TIMER_TOGGLE', {
                "timerid": timer.timerid
            }, 'Toggle timer');
            await runApiTest(failures, 'MYMPD_API_TIMER_RM', {
                "timerid": timer.timerid
            }, 'Delete timer');
            break;
        }
    }

    return testResult(failures);
}

apiTests.push(testTimer);
