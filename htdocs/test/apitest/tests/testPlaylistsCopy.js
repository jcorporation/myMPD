"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Tests each supported playlist-copy mode and verifies copied entries.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPlaylistsCopy() {
    const failures = [];

    for (let copyMode = 0; copyMode <= 4; copyMode++) {
        await deleteAllPlaylists(failures);

        const plist1 = await createPlaylist("test1-" + copyMode, 5, true);
        failures.push(...plist1.failures);
        const plist2 = await createPlaylist("test2-" + copyMode, 5, true);
        failures.push(...plist2.failures);
        const plist3 = await createPlaylist("test3-" + copyMode, 5, true);
        failures.push(...plist3.failures);
        const plist4 = await createPlaylist("test4-" + copyMode, 5, true);
        failures.push(...plist4.failures);

        await runApiTest(failures, 'MYMPD_API_PLAYLIST_COPY', {
            "srcPlists": ["test1-" + copyMode, "test2-" + copyMode, "test3-" + copyMode],
            "dstPlist": "test4-" + copyMode,
            "mode": copyMode
        }, 'Copy test1-' + copyMode + ', test2-' + copyMode + ', and test3-' + copyMode + ' into test4-' + copyMode);

        const expectedCount = copyMode === 2 ? 15 : 20;

        const plistCopied = await getPlaylist(failures, "test4-" + copyMode, expectedCount);

        let combined;
        if (copyMode === 0 || copyMode === 3) {
            // copy-append
            combined = plist4.obj.result.data.concat(plist1.obj.result.data, plist2.obj.result.data, plist3.obj.result.data);
        }
        else if (copyMode === 1 || copyMode === 4) {
            // copy-insert
            combined = plist1.obj.result.data.concat(plist2.obj.result.data, plist3.obj.result.data, plist4.obj.result.data);
        }
        else if (copyMode === 2) {
            // copy-replace
            combined = plist1.obj.result.data.concat(plist2.obj.result.data, plist3.obj.result.data);
        }

        if (copyMode === 3 || copyMode === 4) {
            // All source playlists should be removed
            await runApiTest(failures, 'MYMPD_API_PLAYLIST_LIST', {
                "searchstr": "",
                "type": 0,
                "offset": 0,
                "limit": 100,
                "sort": "Name",
                "sortdesc": false,
                "fields": ["Type", "Name", "Last-Modified"]
            }, 'Verify that all source playlists are removed', function (obj) {
                return checkReturnedEntities(obj) &&
                    obj.result.data.length === 1;
            });
        }

        comparePlaylists(combined, plistCopied.obj.result.data, failures);
    }

    await deleteAllPlaylists(failures);

    return testResult(failures);
}

apiTests.push(testPlaylistsCopy);
