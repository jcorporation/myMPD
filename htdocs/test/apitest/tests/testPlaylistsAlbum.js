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
async function testPlaylistsAlbum() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_PLAYLIST_CONTENT_APPEND_ALBUMS",
        "MYMPD_API_PLAYLIST_CONTENT_APPEND_ALBUM_TAG",
        "MYMPD_API_PLAYLIST_CONTENT_INSERT_ALBUMS",
        "MYMPD_API_PLAYLIST_CONTENT_INSERT_ALBUM_TAG",
        "MYMPD_API_PLAYLIST_CONTENT_REPLACE_ALBUMS",
        "MYMPD_API_PLAYLIST_CONTENT_REPLACE_ALBUM_TAG",
    ]);
    return testResult(failures);
}

apiTests.push(testPlaylistsAlbum);
