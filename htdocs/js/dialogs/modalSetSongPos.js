"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalSetSongPos_js */

/**
 * Initializes the song position form.
 * @returns {void}
 */
function initModalSetSongPos() {
    const form = /** @type {HTMLFormElement} */ (elGetById('modalSetSongPosForm'));
    submitFormAPI(form, createSongPositionSubmission);
}

/**
 * Shows the set song position modal
 * @param {string} plist the playlist name or the special value "queue"
 * @param {number} oldSongPos song pos in the playlist/queue to move
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function showSetSongPos(plist, oldSongPos) {
    const modal = elGetById('modalSetSongPos');
    cleanupModal(modal);
    setData(modal, 'songPosOld', oldSongPos);
    setData(modal, 'plist', plist);
    elGetById('modalSetSongPosToInput').value = '';
    uiElements.modalSetSongPos.show();
}

/**
 * Builds the queue or playlist position API submission.
 * @returns {object} API submission.
 */
function createSongPositionSubmission() {
    const modal = elGetById('modalSetSongPos');
    const plist = getData(modal, 'plist');
    // MPD is zero indexed, display is 1-indexed.
    const params = {
        "from": getData(modal, 'songPosOld'),
        "to": Number(elGetById('modalSetSongPosToInput').value) - 1
    };
    return {
        "errorPrefix": 'modalSetSongPos',
        "requests": [{
            "method": plist === 'queue'
                ? "MYMPD_API_QUEUE_MOVE_POSITION"
                : "MYMPD_API_PLAYLIST_CONTENT_MOVE_POSITION",
            "params": plist === 'queue'
                ? params
                : {"plist": plist, ...params}
        }]
    };
}
