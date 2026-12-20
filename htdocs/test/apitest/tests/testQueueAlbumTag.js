"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the queue category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testQueueAlbumTag() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');

    const albums = await runApiTest(failures, 'MYMPD_API_DATABASE_ALBUM_LIST', {
        "offset": 0,
        "limit": 10,
        "expression": "((DiscCount > 1))",
        "sort": "Title",
        "sortdesc": false,
        "fields": ["AlbumArtist", "Album"]
    }, 'Search for album', function (obj) {
        return checkReturnedEntities(obj) &&
            obj.result.returnedEntities === 10;
    });

    const albumDetails = [];
    for (let i=0; i<albums.obj.result.returnedEntities; i++) {
        albumDetails.push(await runApiTest(failures, 'MYMPD_API_DATABASE_ALBUM_DETAIL', {
            "albumid": albums.obj.result.data[i].AlbumId,
            "sort": "Track",
            "sortdesc": false,
            "fields": ["AlbumArtist", "Album", "Disc"]
        }, 'Get details for all albums'));
    }

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_ALBUM_TAG', {
        "tag": "Disc",
        "value": "1",
        "albumid": albums.obj.result.data[0].AlbumId,
        "play": false
    }, 'Append album to queue');

    let joinedAlbums = albumDetails[0].obj.result.data;
    let expectedQueueContent = joinedAlbums.filter(item => item.Disc === "1");
    let actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures,
        actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === expectedQueueContent.length,
        'Queue content count mismatch');
    for (let i = 0; i < Math.min(actualQueueContent.obj.result.data.length, expectedQueueContent.length); i++) {
        recordAssertion(failures,
            actualQueueContent.obj.result.data[i].uri === expectedQueueContent[i].uri,
            `Queue content mismatch at index ${i}`);
    }

    await runApiTest(failures, 'MYMPD_API_QUEUE_INSERT_ALBUM_TAG', {
        "tag": "Disc",
        "value": "1",
        "to": 0,
        "whence": 0,
        "albumid": albums.obj.result.data[1].AlbumId,
        "play": false
    }, 'Append album to queue');

    joinedAlbums = albumDetails[1].obj.result.data.concat(albumDetails[0].obj.result.data);
    expectedQueueContent = joinedAlbums.filter(item => item.Disc === "1");
    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures,
        actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === expectedQueueContent.length,
        'Queue content count mismatch');
    for (let i = 0; i < Math.min(actualQueueContent.obj.result.data.length, expectedQueueContent.length); i++) {
        recordAssertion(failures,
            actualQueueContent.obj.result.data[i].uri === expectedQueueContent[i].uri,
            `Queue content mismatch at index ${i}`);
    }

    await runApiTest(failures, 'MYMPD_API_QUEUE_REPLACE_ALBUM_TAG', {
        "tag": "Disc",
        "value": "1",
        "albumid": albums.obj.result.data[2].AlbumId,
        "play": false
    }, 'Replace queue with albums');

    joinedAlbums = albumDetails[2].obj.result.data;
    expectedQueueContent = joinedAlbums.filter(item => item.Disc === "1");
    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures,
        actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === expectedQueueContent.length,
        'Queue content count mismatch');
    for (let i = 0; i < Math.min(actualQueueContent.obj.result.data.length, expectedQueueContent.length); i++) {
        recordAssertion(failures,
            actualQueueContent.obj.result.data[i].uri === expectedQueueContent[i].uri,
            `Queue content mismatch at index ${i}`);
    }

    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');

    return testResult(failures);
}

apiTests.push(testQueueAlbumTag);
