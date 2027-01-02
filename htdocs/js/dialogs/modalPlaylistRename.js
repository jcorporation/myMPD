"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalPlaylistRename_js */

/**
 * Initializes the playlist rename form.
 * @returns {void}
 */
function initModalPlaylistRename() {
    const form = /** @type {HTMLFormElement} */ (elGetById('modalPlaylistRenameForm'));
    submitFormAPI(form, function() {
        const newNameInput = elGetById('modalPlaylistRenameNewNameInput');
        newNameInput.value = newNameInput.value.trim();
        return {
            "requests": [{
                "method": "MYMPD_API_PLAYLIST_RENAME",
                "params": {
                    "plist": elGetById('modalPlaylistRenamePlistInput').value,
                    "newName": newNameInput.value
                }
            }]
        };
    });
}

/**
 * Shows the rename playlist modal
 * @param {string} from original playlist name
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function showRenamePlaylist(from) {
    cleanupModalId('modalPlaylistRename');
    elGetById('modalPlaylistRenamePlistInput').value = from;
    elGetById('modalPlaylistRenameNewNameInput').value = '';
    uiElements.modalPlaylistRename.show();
}
