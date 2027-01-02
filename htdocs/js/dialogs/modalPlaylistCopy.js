"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalPlaylistCopy_js */

/**
 * Shows the copy playlist modal
 * @param {Array} srcPlists playlist to remove the entries
 * @returns {void}
 */
function showCopyPlaylist(srcPlists) {
    const modal = elGetById('modalPlaylistCopy');
    const form = elGetById('modalPlaylistCopyForm');
    if (form.dataset.apiSubmissionInitialized !== 'true') {
        submitFormAPI(form, createPlaylistCopySubmission);
        form.dataset.apiSubmissionInitialized = 'true';
    }
    cleanupModal(modal);
    setData(modal, 'srcPlists', srcPlists);
    filterPlaylistsSelect(1, 'modalPlaylistCopyDstPlistInput', '', '');
    populateEntities('modalPlaylistCopySrcPlists', srcPlists);
    uiElements.modalPlaylistCopy.show();
}

/**
 * Creates the playlist copy API submission.
 * @returns {object} API submission
 */
function createPlaylistCopySubmission() {
    const modal = elGetById('modalPlaylistCopy');
    return {
        "errorPrefix": "modalPlaylistCopy",
        "requests": [{
            "method": "MYMPD_API_PLAYLIST_COPY",
            "params": {
                "srcPlists": getData(modal, 'srcPlists'),
                "dstPlist": elGetById('modalPlaylistCopyDstPlistInput').value.trim(),
                "mode": Number(getRadioBoxValueId('modalPlaylistCopyMode'))
            }
        }]
    };
}

/**
 * Copies the playlist to another playlist
 * @param {Element} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function copyPlaylist(target) {
    const modal = elGetById('modalPlaylistCopy');
    cleanupModal(modal);
    const dstPlist = elGetById('modalPlaylistCopyDstPlistInput').value.trim();
    const mode = getRadioBoxValueId('modalPlaylistCopyMode');
    btnWaiting(target, true);
    sendAPI("MYMPD_API_PLAYLIST_COPY", {
        "srcPlists": getData(modal, 'srcPlists'),
        "dstPlist": dstPlist,
        "mode": Number(mode)
    }, modalClose, true);
}
