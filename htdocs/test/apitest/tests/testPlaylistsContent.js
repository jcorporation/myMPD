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
async function testPlaylistsContent() {
    const failures = [];
    await runApiMethodTests(failures, [
        "MYMPD_API_PLAYLIST_CONTENT_MOVE_TO_PLAYLIST",
        "MYMPD_API_PLAYLIST_CONTENT_MOVE_POSITION",
        "MYMPD_API_PLAYLIST_CONTENT_APPEND_URIS",
        "MYMPD_API_PLAYLIST_CONTENT_INSERT_URIS",
        "MYMPD_API_PLAYLIST_CONTENT_REPLACE_URIS",
        "MYMPD_API_PLAYLIST_CONTENT_INSERT_SEARCH",
        "MYMPD_API_PLAYLIST_CONTENT_REPLACE_SEARCH",
        "MYMPD_API_PLAYLIST_CONTENT_RM_POSITIONS",
        "MYMPD_API_PLAYLIST_CONTENT_ENUMERATE",
        "MYMPD_API_PLAYLIST_CONTENT_SORT",
        "MYMPD_API_PLAYLIST_CONTENT_DEDUP",
        "MYMPD_API_PLAYLIST_CONTENT_DEDUP_ALL",
        "MYMPD_API_PLAYLIST_CONTENT_VALIDATE",
        "MYMPD_API_PLAYLIST_CONTENT_VALIDATE_ALL",
        "MYMPD_API_PLAYLIST_CONTENT_VALIDATE_DEDUP",
        "MYMPD_API_PLAYLIST_CONTENT_VALIDATE_DEDUP_ALL",
    ]);
    return testResult(failures);
}

apiTests.push(testPlaylistsContent);
