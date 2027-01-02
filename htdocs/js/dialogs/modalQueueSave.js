"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalQueueSave_js */

/**
 * Initializes the modalQueueSave
 * @returns {void}
 */
function initModalQueueSave() {
    const form = /** @type {HTMLFormElement} */ (elGetById('modalQueueSaveForm'));
    submitFormAPI(form, createQueueSaveSubmission);
    setDataId('modalQueueSavePlistInput', 'cb-filter', 'filterPlaylistsSelect');
    setDataId('modalQueueSavePlistInput', 'cb-filter-options', [1, 'modalQueueSavePlistInput']);
}

/**
 * Creates the queue save API submission.
 * @returns {object} API submission
 */
function createQueueSaveSubmission() {
    return {
        "errorPrefix": "modalQueueSave",
        "requests": [{
            "method": "MYMPD_API_QUEUE_SAVE",
            "params": {
                "plist": getDataId('modalQueueSavePlistInput', 'value').trim(),
                "mode": getBtnGroupValueId('modalQueueSaveModeInput')
            }
        }]
    };
}

/**
 * Shows the save queue modal
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function showQueueSave() {
    toggleBtnGroupValueId('modalQueueSaveModeInput', 'create');
    toggleSaveQueueMode(elGetById('modalQueueSaveModeInput').firstElementChild);
    elGetById('modalQueueSavePlistInput').setValue('', '');
    setDataId('modalQueueSavePlistInput', 'value', '');
    elGetById('modalQueueSavePlistInput').filterInput.value = '';
    filterPlaylistsSelect(1, 'modalQueueSavePlistInput', '', '');
    cleanupModalId('modalQueueSave');
    uiElements.modalQueueSave.show();
}

/**
 * Toggles the queue save mode options
 * @param {EventTarget} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function toggleSaveQueueMode(target) {
    toggleBtnGroup(target);
    const value = getData(target, 'value');
    const input = elGetById('modalQueueSavePlistInput');
    input.setValue('', '');
    if (value === 'create') {
        input.removeAttribute('readonly');
        input.setAttribute('placeholder', tn('New playlist name'));
        elHide(input.nextElementSibling);
    }
    else {
        input.setAttribute('readonly', 'readonly');
        input.setAttribute('placeholder', tn('Choose a playlist'));
        elShow(input.nextElementSibling);
    }
}

/**
 * Saves the queue as a playlist
 * @param {Element} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function saveQueue(target) {
    cleanupModalId('modalQueueSave');
    const plist = getDataId('modalQueueSavePlistInput', 'value').trim();
    btnWaiting(target, true);
    sendAPI("MYMPD_API_QUEUE_SAVE", {
        "plist": plist,
        "mode": getBtnGroupValueId('modalQueueSaveModeInput')
    }, modalClose, true);
}
