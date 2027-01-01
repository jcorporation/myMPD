"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the data category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testAlbum() {
    const failures = [];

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

    await runApiTest(failures, 'MYMPD_API_DATABASE_ALBUM_DETAIL', {
        "albumid": albumId,
        "sort": "Track",
        "sortdesc": false,
        "fields": ["AlbumArtist", "Album"]
    }, 'Search for album');

    return testResult(failures);
}

apiTests.push(testAlbum);
