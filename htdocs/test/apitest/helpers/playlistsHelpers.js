"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/
/* exported getPlaylist, createPlaylist, comparePlaylists, deleteAllPlaylists */

/**
 * Retrieves a playlist and checks its entity count.
 * @param {string[]} failures Failure descriptions to accumulate.
 * @param {string} name Playlist name.
 * @param {number} elementCount Expected number of entries.
 * @returns {Promise<ApiRequestResult>} Playlist response and check status.
 */
async function getPlaylist(failures, name, elementCount) {
    return await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_LIST', {
        "plist": name,
        "offset": 0,
        "limit": 100,
        "expression": "",
        "fields": ["Pos", "Title", "Artist", "Album", "Duration", "AlbumArtist", "Genre"]
    }, 'Verify playlist "' + name + '" has exactly ' + elementCount + ' entries', function(obj) {
        return checkReturnedEntities(obj) &&
            obj.result.data.length === elementCount;
    });
}

/**
 * Creates a test playlist with a fixed number of matching songs.
 * @param {string} name Playlist name.
 * @param {number} elementCount Number of entries to retain.
 * @param {boolean} shuffle Whether to shuffle the playlist before trimming.
 * @returns {Promise<{obj: unknown, success: boolean, failures: string[]}>} Creation result and failures.
 */
async function createPlaylist(name, elementCount, shuffle) {
    const failures = [];

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_APPEND_SEARCH', {
        "plist": name,
        "expression": "((any contains 'nine'))",
        "sort": "Title",
        "sortdesc": false
    }, 'Append matching songs to playlist "' + name + '"');

    if (shuffle) {
        await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_SHUFFLE', {
            "plist": name
        }, 'Shuffle playlist "' + name + '"');
    }

    await runApiTest(failures, 'MYMPD_API_PLAYLIST_CONTENT_RM_RANGE', {
        "plist": name,
        "start": elementCount,
        "end": -1
    }, 'Trim playlist "' + name + '" to ' + elementCount + ' entries');

    const result = await getPlaylist(failures, name, elementCount);
    return { obj: result.obj, success: failures.length === 0, failures: failures };
}

/**
 * Compares playlist entries by count and URI, recording the first mismatch.
 * @param {Array<{uri: string}>} plist1 Expected playlist entries.
 * @param {Array<{uri: string}>} plist2 Actual playlist entries.
 * @param {string[]} failures Failure descriptions to accumulate.
 * @returns {boolean} Whether the playlists match.
 */
function comparePlaylists(plist1, plist2, failures) {
    if (!recordAssertion(failures, plist1.length === plist2.length,
        'Playlist entry count differs'))
    {
        return false;
    }

    for (let i = 0; i < plist1.length; i++) {
        if (!recordAssertion(failures, plist1[i].uri === plist2[i].uri,
            'Entry ' + i + ' differs between playlists'))
        {
            return false;
        }
    }
    return true;
}

/**
 * Deletes all test playlists and records an API failure if deletion fails.
 * @param {string[]} failures Failure descriptions to accumulate.
 * @returns {Promise<boolean>} Whether the deletion request succeeded.
 */
async function deleteAllPlaylists(failures) {
    const result = await runApiTest(failures, 'MYMPD_API_PLAYLIST_RM_ALL', {
        "plistType": "deleteAllPlaylists"
    }, 'Delete all playlists');
    return result.success;
}
