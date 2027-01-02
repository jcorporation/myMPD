"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

/**
 * Creates a form fixture associated with a modal dialog.
 * @param {string} id Form id.
 * @param {object} modal Modal fixture.
 * @returns {object} Form fixture.
 */
function createForm(id, modal) {
    return {
        id,
        noValidate: false,
        dataset: { submitSuccess: 'close' },
        listeners: {},
        classList: { add() {}, remove() {} },
        closest(selector) {
            return selector === 'dialog' ? modal : null;
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        }
    };
}

/**
 * Submits a form fixture.
 * @param {object} form Form fixture.
 * @param {object} submitter Submit button fixture.
 * @returns {void}
 */
function submit(form, submitter) {
    let prevented = false;
    form.listeners.submit({
        submitter,
        preventDefault() {
            prevented = true;
        }
    });
    assert.equal(prevented, true);
}

/**
 * Copies a value from the VM context for strict assertions.
 * @param {object} value Value to copy.
 * @returns {object} Plain JSON value.
 */
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

/**
 * Creates a VM context with the shared API form lifecycle.
 * @param {object} additions Additional VM globals.
 * @returns {object} Test context and captured API/UI state.
 */
function createContext(additions) {
    const requests = [];
    const waitingStates = [];
    const hiddenModals = [];
    const modalAlerts = [];
    const invalidInputs = [];
    const context = vm.createContext(Object.assign({
        sendAPI(method, params, callback, onerror) {
            requests.push({ method, params, callback, onerror });
        },
        cleanupModal() {},
        cleanupModalId() {},
        btnWaiting(button, waiting) {
            waitingStates.push({ button, waiting });
        },
        clearFormValidationErrors() {},
        highlightInvalidInput(prefix, response) {
            invalidInputs.push({ prefix, response });
            return true;
        },
        showModalAlert(response) {
            modalAlerts.push(response);
        },
        uiElements: {
            modalOutputAttributes: { hide() { hiddenModals.push('modalOutputAttributes'); } },
            modalSticker: { hide() { hiddenModals.push('modalSticker'); } }
        }
    }, additions));
    loadScript(context, 'views/forms/forms.js');
    return { context, requests, waitingStates, hiddenModals, modalAlerts, invalidInputs };
}

test('output attributes form serializes dynamic inputs and closes only after API success', () => {
    const modal = { id: 'modalOutputAttributes', values: { outputId: 17 } };
    const form = createForm('modalOutputAttributesForm', modal);
    const inputs = [
        { name: 'format', value: '44100:16:2' },
        { name: 'device', value: 'hw:1,0' }
    ];
    const { context, requests, waitingStates, hiddenModals } = createContext({
        elGetById(id) {
            return id === 'modalOutputAttributesForm' ? form : modal;
        },
        cleanupModalId() {},
        getData(element, key) {
            return element.values[key];
        },
        document: {
            querySelectorAll(selector) {
                assert.equal(selector, '#modalOutputAttributesList input');
                return inputs;
            }
        }
    });
    loadScript(context, 'dialogs/modalOutputAttributes.js');

    context.showModalOutputAttributes('USB DAC');
    context.showModalOutputAttributes('USB DAC');
    const submitter = { dataset: {} };
    submit(form, submitter);

    assert.equal(form.noValidate, true);
    assert.equal(Object.keys(form.listeners).length, 1);
    assert.equal(requests.filter(request => request.method === 'MYMPD_API_PLAYER_OUTPUT_GET').length, 2);
    const saveRequest = requests.find(request => request.method === 'MYMPD_API_PLAYER_OUTPUT_ATTRIBUTES_SET');
    assert.equal(saveRequest.onerror, true);
    assert.deepEqual(plain(saveRequest.params), {
        outputId: 17,
        attributes: { format: '44100:16:2', device: 'hw:1,0' }
    });
    assert.deepEqual(waitingStates, [{ button: submitter, waiting: true }]);

    saveRequest.callback({ result: { message: 'saved' } });
    assert.deepEqual(hiddenModals, ['modalOutputAttributes']);
    assert.equal(waitingStates.at(-1).waiting, false);
});

test('sticker form submits empty names for backend validation and maps errors to the sticker modal', () => {
    const modal = { id: 'modalSticker', values: { uri: 'file:///music/song.flac', type: 'song' } };
    const form = createForm('modalStickerEditForm', modal);
    const values = {
        modalStickerEditForm: form,
        modalStickerNameInput: { value: '' },
        modalStickerValueInput: { value: 'favorite' },
        modalStickerList: { addEventListener() {} },
        modalStickerListTab: { classList: { add() {}, remove() {} } }
    };
    const { context, requests, waitingStates, modalAlerts, invalidInputs } = createContext({
        elGetById(id) {
            return values[id] ?? modal;
        },
        getDataId(id, key) {
            return modal.values[key];
        },
        setDataId() {},
        elShowId() {},
        elHideId() {},
        getStickerList() {
            requests.push({ method: 'MYMPD_API_STICKER_GET_ALL' });
        }
    });
    loadScript(context, 'dialogs/modalSticker.js');

    context.initModalSticker();
    const submitter = { dataset: {} };
    submit(form, submitter);

    assert.equal(form.noValidate, true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_STICKER_SET');
    assert.equal(requests[0].onerror, true);
    assert.deepEqual(plain(requests[0].params), {
        uri: 'file:///music/song.flac',
        type: 'song',
        name: '',
        value: 'favorite'
    });
    requests[0].callback({ error: { message: 'Sticker name is required', data: { path: 'name' } } });

    assert.equal(invalidInputs.length, 1);
    assert.equal(invalidInputs[0].prefix, 'modalSticker');
    assert.equal(modalAlerts.length, 0);
    assert.deepEqual(waitingStates.map(state => state.waiting), [true, false]);
});

test('successful sticker saves preserve type and URI and refresh the sticker list', () => {
    const modal = { id: 'modalSticker', values: { uri: 'playlist://Favorites', type: 'playlist' } };
    const form = createForm('modalStickerEditForm', modal);
    const values = {
        modalStickerEditForm: form,
        modalStickerNameInput: { value: 'mood' },
        modalStickerValueInput: { value: 'calm' },
        modalStickerList: { addEventListener() {} },
        modalStickerListTab: { classList: { add() {}, remove() {} } }
    };
    const { context, requests, hiddenModals } = createContext({
        elGetById(id) {
            return values[id] ?? modal;
        },
        getDataId(id, key) {
            return modal.values[key];
        },
        setDataId() {},
        elShowId() {},
        elHideId() {},
        getStickerList() {
            requests.push({ method: 'MYMPD_API_STICKER_GET_ALL' });
        }
    });
    loadScript(context, 'dialogs/modalSticker.js');
    context.initModalSticker();
    submit(form, { dataset: {} });

    requests[0].callback({ result: { message: 'saved' } });
    assert.equal(requests[0].method, 'MYMPD_API_STICKER_SET');
    assert.deepEqual(plain(requests[0].params), {
        uri: 'playlist://Favorites',
        type: 'playlist',
        name: 'mood',
        value: 'calm'
    });
    assert.equal(requests[1].method, 'MYMPD_API_STICKER_GET_ALL');
    assert.deepEqual(plain(requests[1].params), {
        uri: 'playlist://Favorites',
        type: 'playlist'
    });
    assert.deepEqual(hiddenModals, []);
});

test('save buttons submit novalidate forms and old Save data-href routes are removed', () => {
    const modalDirectory = path.join(__dirname, '../../parts/modals');
    const outputHtml = fs.readFileSync(path.join(modalDirectory, 'modalOutputAttributes.html.inc'), 'utf8');
    const stickerHtml = fs.readFileSync(path.join(modalDirectory, 'modalSticker.html.inc'), 'utf8');

    assert.match(outputHtml, /<form id="modalOutputAttributesForm" novalidate="novalidate"/);
    assert.match(outputHtml, /<button[\s\S]*?form="modalOutputAttributesForm"[\s\S]*?type="submit"/);
    assert.doesNotMatch(outputHtml, /"cmd"\s*:\s*"saveOutputAttributes"/);
    assert.match(outputHtml, /<button type="button"[^>]*data-phrase="Cancel"/);

    assert.match(stickerHtml, /<form id="modalStickerEditForm"[^>]*novalidate="novalidate"/);
    assert.match(stickerHtml, /<button form="modalStickerEditForm" type="submit"[^>]*data-phrase="Save"/);
    assert.doesNotMatch(stickerHtml, /"cmd"\s*:\s*"saveSticker"/);
    assert.match(stickerHtml, /<button data-href='\{"cmd":"showListSticker"[^>]*type="button"/);
    assert.match(stickerHtml, /<button type="button"[^>]*data-phrase="Close"/);
});
