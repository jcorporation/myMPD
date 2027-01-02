"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalPlaylistMoveTo_js */

/**
 * Shows the move to playlist modal
 * @param {string} srcPlist playlist to remove the entries
 * @param {Array} positions song positions in srcPlist to move
 * @returns {void}
 */
function showMoveToPlaylist(srcPlist, positions) {
    const modal = elGetById('modalPlaylistMoveTo');
    const form = elGetById('modalPlaylistMoveToForm');
    if (form.dataset.apiSubmissionInitialized !== 'true') {
        submitFormAPI(form, createPlaylistMoveSubmission);
        form.dataset.apiSubmissionInitialized = 'true';
    }
    cleanupModal(modal);
    setData(modal, 'srcPlist', srcPlist);
    setData(modal, 'positions', positions);
    filterPlaylistsSelect(1, 'modalPlaylistMoveToDstPlistInput', '', '');
    const positionsHuman = [];
    for (const pos of positions) {
        positionsHuman.push(pos + 1);
    }
    populateEntities('modalPlaylistMoveToPositions', positionsHuman);
    uiElements.modalPlaylistMoveTo.show();
}

/**
 * Creates the playlist move API submission.
 * @returns {object} API submission
 */
function createPlaylistMoveSubmission() {
    const modal = elGetById('modalPlaylistMoveTo');
    return {
        "errorPrefix": "modalPlaylistMoveTo",
        "requests": [{
            "method": "MYMPD_API_PLAYLIST_CONTENT_MOVE_TO_PLAYLIST",
            "params": {
                "srcPlist": getData(modal, 'srcPlist'),
                "dstPlist": elGetById('modalPlaylistMoveToDstPlistInput').value.trim(),
                "positions": getData(modal, 'positions'),
                "mode": Number(getRadioBoxValueId('modalPlaylistMoveToPos'))
            }
        }]
    };
}

/**
 * Adds the selected elements from the "move to playlist" modal to the playlist
 * @param {Element} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function moveToPlaylist(target) {
    const modal = elGetById('modalPlaylistMoveTo');
    cleanupModal(modal);
    const dstPlist = elGetById('modalPlaylistMoveToDstPlistInput').value.trim();
    const mode = getRadioBoxValueId('modalPlaylistMoveToPos');
    btnWaiting(target, true);
    sendAPI("MYMPD_API_PLAYLIST_CONTENT_MOVE_TO_PLAYLIST", {
        "srcPlist": getData(modal, 'srcPlist'),
        "dstPlist": dstPlist,
        "positions": getData(modal, 'positions'),
        "mode": Number(mode)
    }, modalClose, true);
}
