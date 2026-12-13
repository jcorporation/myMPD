"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the metadata category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testStickerTag() {
    const failures = [];

    // Song
    const tagValues = await runApiTest(failures, 'MYMPD_API_DATABASE_TAG_LIST', {
        "offset": 0,
        "limit": 1,
        "searchstr": "",
        "tag": "Title",
        "sortdesc": false
    }, 'Search for tag value', function(obj) {
        return checkReturnedEntities(obj) &&
            obj.result.returnedEntities === 1;
    });

    const tagValue = tagValues.obj.result.data[0].Value;

    await runApiTest(failures, 'MYMPD_API_LIKE', {
        "uri": tagValue,
        "like": 2,
        "type": "Title"
    }, 'Sticker like song');

    await runApiTest(failures, 'MYMPD_API_LIKE', {
        "uri": tagValue,
        "like": 1,
        "type": "Title"
    }, 'Sticker like song - neutral');

    await runApiTest(failures, 'MYMPD_API_RATING', {
        "uri": tagValue,
        "rating": 8,
        "type": "Title"
    }, 'Sticker rate song');

    const allStickers = await runApiTest(failures, 'MYMPD_API_STICKER_GET_ALL', {
        "uri": tagValue,
        "type": "Title"
    }, 'Sticker get all');

    for (const sticker of Object.keys(allStickers.obj.result.sticker)) {
        await runApiTest(failures, 'MYMPD_API_STICKER_DELETE', {
            "uri": tagValue,
            "type": "Title",
            "name": sticker
        }, 'Sticker delete');
    }

    await runApiTest(failures, 'MYMPD_API_STICKER_SET', {
        "uri": tagValue,
        "type": "Title",
        "name": "test-sticker",
        "value": "test-value"
    }, 'Sticker set');

    await runApiTest(failures, 'MYMPD_API_STICKER_GET', {
        "uri": tagValue,
        "type": "Title",
        "name": "test-sticker"
    }, 'Sticker get', function (obj) {
        return obj.result.value === "test-value";
    });

    await runApiTest(failures, 'MYMPD_API_STICKER_FIND', {
        "uri": tagValue,
        "type": "Title",
        "name": "test-sticker",
        "op": "=",
        "value": "test-value",
        "sort": "value",
        "sortdesc": false,
        "offset": 0,
        "limit": 10
    }, 'Sticker find', function (obj) {
        return checkReturnedEntities(obj) &&
            obj.result.data.length === 1;
    });

    await runApiTest(failures, 'MYMPD_API_STICKER_NAMES', {
        "type": "Title",
        "searchstr": "test-sticker"
    }, 'Sticker names', function (obj) {
        return obj.result.data.includes("test-sticker");
    });

    await runApiTest(failures, 'MYMPD_API_STICKER_INC', {
        "uri": tagValue,
        "type": "Title",
        "name": "test-sticker-num",
        "value": 1
    }, 'Sticker inc');

    await runApiTest(failures, 'MYMPD_API_STICKER_INC', {
        "uri": tagValue,
        "type": "Title",
        "name": "test-sticker-num",
        "value": 2
    }, 'Sticker inc');

    await runApiTest(failures, 'MYMPD_API_STICKER_DEC', {
        "uri": tagValue,
        "type": "Title",
        "name": "test-sticker-num",
        "value": 2
    }, 'Sticker dec');

    await runApiTest(failures, 'MYMPD_API_STICKER_GET', {
        "uri": tagValue,
        "type": "Title",
        "name": "test-sticker-num"
    }, 'Sticker get', function (obj) {
        return obj.result.value === "1";
    });

    return testResult(failures);
}

apiTests.push(testStickerTag);
