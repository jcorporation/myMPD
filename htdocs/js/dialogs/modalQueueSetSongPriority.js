"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalQueueSetSongPriority_js */

/**
 * Initializes the song priority form.
 * @returns {void}
 */
function initModalQueueSetSongPriority() {
    const form = /** @type {HTMLFormElement} */ (elGetById('modalQueueSetSongPriorityForm'));
    submitFormAPI(form, createSongPrioritySubmission);
}

/**
 * Shows the set song priority modal
 * @param {number} songId the mpd song id
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function showSetSongPriority(songId) {
    const modal = elGetById('modalQueueSetSongPriority');
    cleanupModal(modal);
    setData(modal, 'songId', songId);
    elGetById('modalQueueSetSongPriorityPriorityInput').value = '';
    uiElements.modalQueueSetSongPriority.show();
}

/**
 * Builds the song priority API submission.
 * @returns {object|null} API submission, or null for a blank priority.
 */
function createSongPrioritySubmission() {
    const modal = elGetById('modalQueueSetSongPriority');
    const inputEl = elGetById('modalQueueSetSongPriorityPriorityInput');
    if (inputEl.value.trim() === '') {
        inputEl.classList.add('is-invalid');
        return null;
    }
    return {
        "errorPrefix": 'modalQueueSetSongPriority',
        "requests": [{
            "method": "MYMPD_API_QUEUE_PRIO_SET",
            "params": {
                "songIds": [getData(modal, 'songId')],
                "priority": Number(inputEl.value)
            }
        }]
    };
}
