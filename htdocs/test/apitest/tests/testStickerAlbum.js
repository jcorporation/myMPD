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
async function testStickerAlbum() {
    const failures = [];

    // Album
    const album = await runApiTest(failures, 'MYMPD_API_DATABASE_ALBUM_LIST', {
        "offset": 0,
        "limit": 1,
        "expression": "((any contains 'test'))",
        "sort": "Title",
        "sortdesc": false,
        "fields": ["AlbumArtist", "Album"]
    }, 'Search for album', function (obj) {
        return checkReturnedEntities(obj) &&
            obj.result.returnedEntities === 1;
    });

    const albumId = album.obj.result.data[0].AlbumId;

    await runApiTest(failures, 'MYMPD_API_LIKE', {
        "uri": albumId,
        "like": 2,
        "type": "mympd_album"
    }, 'Sticker like album');

    await runApiTest(failures, 'MYMPD_API_LIKE', {
        "uri": albumId,
        "like": 1,
        "type": "mympd_album"
    }, 'Sticker like album - neutral');

    await runApiTest(failures, 'MYMPD_API_RATING', {
        "uri": albumId,
        "rating": 8,
        "type": "mympd_album"
    }, 'Sticker rate album');

    const allStickers = await runApiTest(failures, 'MYMPD_API_STICKER_GET_ALL', {
        "uri": albumId,
        "type": "mympd_album"
    }, 'Sticker get all');

    for (const sticker of Object.keys(allStickers.obj.result.sticker)) {
        await runApiTest(failures, 'MYMPD_API_STICKER_DELETE', {
            "uri": albumId,
            "type": "mympd_album",
            "name": sticker
        }, 'Sticker delete');
    }

    await runApiTest(failures, 'MYMPD_API_STICKER_SET', {
        "uri": albumId,
        "type": "mympd_album",
        "name": "test-sticker",
        "value": "test-value"
    }, 'Sticker set');

    await runApiTest(failures, 'MYMPD_API_STICKER_GET', {
        "uri": albumId,
        "type": "mympd_album",
        "name": "test-sticker"
    }, 'Sticker get', function (obj) {
        return obj.result.value === "test-value";
    });

    await runApiTest(failures, 'MYMPD_API_STICKER_FIND', {
        "uri": albumId,
        "type": "mympd_album",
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
        "type": "mympd_album",
        "searchstr": "test-sticker"
    }, 'Sticker names', function (obj) {
        return obj.result.data.includes("test-sticker");
    });

    await runApiTest(failures, 'MYMPD_API_STICKER_INC', {
        "uri": albumId,
        "type": "mympd_album",
        "name": "test-sticker-num",
        "value": 1
    }, 'Sticker inc');

    await runApiTest(failures, 'MYMPD_API_STICKER_INC', {
        "uri": albumId,
        "type": "mympd_album",
        "name": "test-sticker-num",
        "value": 2
    }, 'Sticker inc');

    await runApiTest(failures, 'MYMPD_API_STICKER_DEC', {
        "uri": albumId,
        "type": "mympd_album",
        "name": "test-sticker-num",
        "value": 2
    }, 'Sticker dec');

    await runApiTest(failures, 'MYMPD_API_STICKER_GET', {
        "uri": albumId,
        "type": "mympd_album",
        "name": "test-sticker-num"
    }, 'Sticker get', function (obj) {
        return obj.result.value === "1";
    });

    return testResult(failures);
}

apiTests.push(testStickerAlbum);
