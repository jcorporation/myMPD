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
async function testStickerSong() {
    const failures = [];

    // Song
    const song = await runApiTest(failures, 'MYMPD_API_DATABASE_SEARCH', {
        "offset": 0,
        "limit": 1,
        "expression": "((any contains 'test'))",
        "sort": "Title",
        "sortdesc": false,
        "fields": ["Artist", "Album", "Title"]
    }, 'Search for song', function(obj) {
        return checkReturnedEntities(obj) &&
            obj.result.returnedEntities === 1;
    });

    const songUri = song.obj.result.data[0].uri;

    await runApiTest(failures, 'MYMPD_API_LIKE', {
        "uri": songUri,
        "like": 2,
        "type": "song"
    }, 'Sticker like song');

    await runApiTest(failures, 'MYMPD_API_LIKE', {
        "uri": songUri,
        "like": 1,
        "type": "song"
    }, 'Sticker like song - neutral');

    await runApiTest(failures, 'MYMPD_API_RATING', {
        "uri": songUri,
        "rating": 8,
        "type": "song"
    }, 'Sticker rate song');

    await runApiTest(failures, 'MYMPD_API_STICKER_PLAYCOUNT', {
        "uri": songUri
    }, 'Sticker playcount');
    await runApiTest(failures, 'MYMPD_API_STICKER_RESET_PLAYED', {
        "uri": songUri
    }, 'Sticker reset played');
    await runApiTest(failures, 'MYMPD_API_STICKER_SET_PLAYED', {
        "uri": songUri
    }, 'Sticker set played');

    const allStickers = await runApiTest(failures, 'MYMPD_API_STICKER_GET_ALL', {
        "uri": songUri,
        "type": "song"
    }, 'Sticker get all');

    for (const sticker of Object.keys(allStickers.obj.result.sticker)) {
        await runApiTest(failures, 'MYMPD_API_STICKER_DELETE', {
            "uri": songUri,
            "type": "song",
            "name": sticker
        }, 'Sticker delete');
    }

    await runApiTest(failures, 'MYMPD_API_STICKER_SET', {
        "uri": songUri,
        "type": "song",
        "name": "test-sticker",
        "value": "test-value"
    }, 'Sticker set');

    await runApiTest(failures, 'MYMPD_API_STICKER_GET', {
        "uri": songUri,
        "type": "song",
        "name": "test-sticker"
    }, 'Sticker get', function (obj) {
        return obj.result.value === "test-value";
    });

    await runApiTest(failures, 'MYMPD_API_STICKER_FIND', {
        "uri": songUri.replace(/\/[^/]*$/, ''),
        "type": "song",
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
        "type": "song",
        "searchstr": "test-sticker"
    }, 'Sticker names', function (obj) {
        return obj.result.data.includes("test-sticker");
    });

    await runApiTest(failures, 'MYMPD_API_STICKER_INC', {
        "uri": songUri,
        "type": "song",
        "name": "test-sticker-num",
        "value": 1
    }, 'Sticker inc');

    await runApiTest(failures, 'MYMPD_API_STICKER_INC', {
        "uri": songUri,
        "type": "song",
        "name": "test-sticker-num",
        "value": 2
    }, 'Sticker inc');

    await runApiTest(failures, 'MYMPD_API_STICKER_DEC', {
        "uri": songUri,
        "type": "song",
        "name": "test-sticker-num",
        "value": 2
    }, 'Sticker dec');

    await runApiTest(failures, 'MYMPD_API_STICKER_GET', {
        "uri": songUri,
        "type": "song",
        "name": "test-sticker-num"
    }, 'Sticker get', function (obj) {
        return obj.result.value === "1";
    });

    return testResult(failures);
}

apiTests.push(testStickerSong);
