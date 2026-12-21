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
async function testSong() {
    const failures = [];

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

    await runApiTest(failures, 'MYMPD_API_SONG_DETAILS', {
        "uri": songUri
    }, 'Get song details');

    await runApiTest(failures, 'MYMPD_API_LYRICS_GET', {
        "uri": songUri
    }, 'Get song lyrics');

    await runApiTest(failures, 'MYMPD_API_SONG_COMMENTS', {
        "uri": songUri
    }, 'Get song comments');

    await runApiTest(failures, 'MYMPD_API_SONG_FINGERPRINT', {
        "uri": songUri
    }, 'Get song fingerprint');

    return testResult(failures);
}

apiTests.push(testSong);
