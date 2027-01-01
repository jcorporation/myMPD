"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the playlists category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPlaylistContentAlbumTag() {
    const failures = [];

    await deleteAllPlaylists(failures);

    const albums = await runApiTest(failures, 'MYMPD_API_DATABASE_ALBUM_LIST', {
        "offset": 0,
        "limit": 10,
        "expression": "",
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

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_APPEND_ALBUM_TAG', {
        "plist": "testAlbum-plist",
        "tag": "Disc",
        "value": "1",
        "albumid": albums.obj.result.data[0].AlbumId
    }, 'Append album to playlist');

    let joinedAlbums = albumDetails[0].obj.result.data;
    let expectedPlaylistContent = joinedAlbums.filter(item => item.Disc === "1");
    let actualPlaylistContent = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "testAlbum-plist",
        "offset": 0,
        "limit": 200,
        "expression": "",
        "fields": ["Title", "Disc"]
    }, 'Get playlist content');

    recordAssertion(failures,
        actualPlaylistContent.obj.result.returnedEntities === actualPlaylistContent.obj.result.data.length,
        'Returned entity count does not match playlist data length');
    recordAssertion(failures, actualPlaylistContent.obj.result.data.length === expectedPlaylistContent.length,
        'Playlist content count mismatch');
    for (let i = 0; i < Math.min(actualPlaylistContent.obj.result.data.length, expectedPlaylistContent.length); i++) {
        recordAssertion(failures,
            actualPlaylistContent.obj.result.data[i].uri === expectedPlaylistContent[i].uri,
            `Playlist content mismatch at index ${i}`);
    }

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_INSERT_ALBUM_TAG', {
        "plist": "testAlbum-plist",
        "tag": "Disc",
        "value": "1",
        "to": 0,
        "albumid": albums.obj.result.data[1].AlbumId
    }, 'Append album to playlist');

    joinedAlbums = albumDetails[1].obj.result.data.concat(albumDetails[0].obj.result.data);
    expectedPlaylistContent = joinedAlbums.filter(item => item.Disc === "1");
    actualPlaylistContent = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "testAlbum-plist",
        "offset": 0,
        "limit": 1000,
        "expression": "",
        "fields": ["Title", "Disc"]
    }, 'Get playlist content');

    recordAssertion(failures,
        actualPlaylistContent.obj.result.returnedEntities === actualPlaylistContent.obj.result.data.length,
        'Returned entity count does not match playlist data length');
    recordAssertion(failures, actualPlaylistContent.obj.result.data.length === expectedPlaylistContent.length,
        'Playlist content count mismatch');
    for (let i = 0; i < Math.min(actualPlaylistContent.obj.result.data.length, expectedPlaylistContent.length); i++) {
        recordAssertion(failures,
            actualPlaylistContent.obj.result.data[i].uri === expectedPlaylistContent[i].uri,
            `Playlist content mismatch at index ${i}`);
    }

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_REPLACE_ALBUM_TAG', {
        "plist": "testAlbum-plist",
        "tag": "Disc",
        "value": "1",
        "albumid": albums.obj.result.data[2].AlbumId
    }, 'Replace playlist with albums');

    joinedAlbums = albumDetails[2].obj.result.data;
    expectedPlaylistContent = joinedAlbums.filter(item => item.Disc === "1");
    actualPlaylistContent = await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": "testAlbum-plist",
        "offset": 0,
        "limit": 1000,
        "expression": "",
        "fields": ["Title", "Disc"]
    }, 'Get playlist content');

    recordAssertion(failures,
        actualPlaylistContent.obj.result.returnedEntities === actualPlaylistContent.obj.result.data.length,
        'Returned entity count does not match playlist data length');
    recordAssertion(failures, actualPlaylistContent.obj.result.data.length === expectedPlaylistContent.length,
        'Playlist content count mismatch');
    for (let i = 0; i < Math.min(actualPlaylistContent.obj.result.data.length, expectedPlaylistContent.length); i++) {
        recordAssertion(failures,
            actualPlaylistContent.obj.result.data[i].uri === expectedPlaylistContent[i].uri,
            `Playlist content mismatch at index ${i}`);
    }

    await deleteAllPlaylists(failures);

    return testResult(failures);
}

apiTests.push(testPlaylistContentAlbumTag);
