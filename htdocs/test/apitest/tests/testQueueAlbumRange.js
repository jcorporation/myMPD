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
async function testQueueAlbumRange() {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYER_STOP', {}, 'Stop playback');
    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');

    const albums = await runApiTest(failures, 'MYMPD_API_DATABASE_ALBUM_LIST', {
        "offset": 0,
        "limit": 10,
        "expression": "((SongCount > 5))",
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
            "fields": ["AlbumArtist", "Album"]
        }, 'Get details for all albums'));
    }

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_ALBUM_RANGE', {
        "start": 0,
        "end": 2,
        "albumid": albums.obj.result.data[0].AlbumId,
        "play": false
    }, 'Append album to queue');

    let actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === 2,
        'Queue content count mismatch');

    recordAssertion(failures, albumDetails[0].obj.result.data[0].uri === actualQueueContent.obj.result.data[0].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_ALBUM_RANGE');
    recordAssertion(failures, albumDetails[0].obj.result.data[1].uri === actualQueueContent.obj.result.data[1].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_ALBUM_RANGE');

    await runApiTest(failures, 'MYMPD_API_QUEUE_APPEND_ALBUM_RANGE', {
        "start": 1,
        "end": 3,
        "albumid": albums.obj.result.data[1].AlbumId,
        "play": false
    }, 'Append album to queue');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === 4,
        'Queue content count mismatch');

    recordAssertion(failures, albumDetails[1].obj.result.data[1].uri === actualQueueContent.obj.result.data[2].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_ALBUM_RANGE');
    recordAssertion(failures, albumDetails[1].obj.result.data[2].uri === actualQueueContent.obj.result.data[3].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_APPEND_ALBUM_RANGE');


    await runApiTest(failures, 'MYMPD_API_QUEUE_INSERT_ALBUM_RANGE', {
        "start": 0,
        "end": 2,
        "to": 0,
        "whence": 0,
        "albumid": albums.obj.result.data[2].AlbumId,
        "play": false
    }, 'Append album to queue');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === 6,
        'Queue content count mismatch');

    recordAssertion(failures, albumDetails[2].obj.result.data[0].uri === actualQueueContent.obj.result.data[0].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_ALBUM_RANGE');
    recordAssertion(failures, albumDetails[2].obj.result.data[1].uri === actualQueueContent.obj.result.data[1].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_ALBUM_RANGE');

    recordAssertion(failures, albumDetails[0].obj.result.data[0].uri === actualQueueContent.obj.result.data[2].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_ALBUM_RANGE');
    recordAssertion(failures, albumDetails[0].obj.result.data[1].uri === actualQueueContent.obj.result.data[3].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_ALBUM_RANGE');

    recordAssertion(failures, albumDetails[1].obj.result.data[1].uri === actualQueueContent.obj.result.data[4].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_ALBUM_RANGE');
    recordAssertion(failures, albumDetails[1].obj.result.data[2].uri === actualQueueContent.obj.result.data[5].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_ALBUM_RANGE');

    await runApiTest(failures, 'MYMPD_API_QUEUE_REPLACE_ALBUM_RANGE', {
        "start": 0,
        "end": 2,
        "albumid": albums.obj.result.data[3].AlbumId,
        "play": false
    }, 'Replace queue with albums');

    actualQueueContent = await runApiTest(failures, 'MYMPD_API_QUEUE_SEARCH', {
        "expression": "",
        "sort": "Title",
        "sortdesc": false,
        "offset": 0,
        "limit": 1000,
        "fields": ["Title"]
    }, 'Get current queue');

    recordAssertion(failures, actualQueueContent.obj.result.returnedEntities === actualQueueContent.obj.result.data.length,
        'Returned entity count does not match queue data length');
    recordAssertion(failures, actualQueueContent.obj.result.data.length === 2,
        'Queue content count mismatch');

    recordAssertion(failures, albumDetails[3].obj.result.data[0].uri === actualQueueContent.obj.result.data[0].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_ALBUM_RANGE');
    recordAssertion(failures, albumDetails[3].obj.result.data[1].uri === actualQueueContent.obj.result.data[1].uri,
        'Queue content mismatch for MYMPD_API_QUEUE_REPLACE_ALBUM_RANGE');

    await runApiTest(failures, 'MYMPD_API_QUEUE_CLEAR', {}, 'Clear queue');

    return testResult(failures);
}

apiTests.push(testQueueAlbumRange);
