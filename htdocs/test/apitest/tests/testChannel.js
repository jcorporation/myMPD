"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the channel category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testChannel() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_CHANNEL_MESSAGES_READ",
    ]);

    let channels = await runApiTest(failures, 'MYMPD_API_CHANNEL_LIST', {
        "offset": 0,
        "limit": 50
    }, 'List channels');
    if (channels.obj.result.returnedEntities > 0) {
        for (const channel of channels.obj.result.data) {
            await runApiTest(failures, 'MYMPD_API_CHANNEL_UNSUBSCRIBE', {
                "channel": channel
            }, 'Unsubscribe channel');
        }
    }

    await runApiTest(failures, 'MYMPD_API_CHANNEL_SUBSCRIBE', {
        "channel": "test-channel"
    }, 'Subscribe a channel');

    channels = await runApiTest(failures, 'MYMPD_API_CHANNEL_LIST', {
        "offset": 0,
        "limit": 50
    }, 'List channels', function(obj) {
            return checkReturnedEntities(obj) &&
                obj.result.returnedEntities > 0 &&
                obj.result.data.length > 0;
    });

    await runApiTest(failures, 'MYMPD_API_CHANNEL_MESSAGE_SEND', {
        "channel": "test-channel",
        "message": "love"
    }, 'Unsubscribe channel');

    channels = await runApiTest(failures, 'MYMPD_API_CHANNEL_MESSAGES_READ', {
        "channel": "test-channel"
    }, 'Read channel messages', function(obj) {
            return checkReturnedEntities(obj) &&
                obj.result.returnedEntities > 0 &&
                obj.result.data.length > 0;
    });

    await runApiTest(failures, 'MYMPD_API_CHANNEL_UNSUBSCRIBE', {
        "channel": "test-channel"
    }, 'Unsubscribe channel');

    return testResult(failures);
}

apiTests.push(testChannel);
