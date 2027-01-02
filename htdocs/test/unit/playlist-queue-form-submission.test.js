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
 * Creates a minimal form fixture for the shared form handler.
 * @param {string} id Form id.
 * @param {object} modal Dialog associated with the form.
 * @returns {object} Form fixture.
 */
function createForm(id, modal) {
    return {
        id: id,
        noValidate: false,
        dataset: { submitSuccess: 'close' },
        listeners: {},
        closest(selector) {
            return selector === 'dialog' ? modal : null;
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        }
    };
}

/**
 * Creates a VM context with the shared API form dependencies.
 * @returns {object} Test context and captured effects.
 */
function createContext() {
    const requests = [];
    const waitingStates = [];
    const hiddenModals = [];
    const controls = {};
    const context = vm.createContext({
        sendAPI(method, params, callback, onerror) {
            requests.push({ method, params, callback, onerror });
        },
        cleanupModal() {},
        cleanupModalId() {},
        btnWaiting(button, waiting) {
            waitingStates.push({ button, waiting });
        },
        clearFormValidationErrors() {},
        highlightInvalidInput() {
            return true;
        },
        setData(element, key, value) {
            element.values[key] = value;
        },
        getData(element, key) {
            return element.values[key];
        },
        getDataId(id) {
            return controls[id].dataValue;
        },
        setDataId(id, key, value) {
            controls[id][key] = value;
        },
        getRadioBoxValueId(id) {
            return id === 'modalPlaylistCopyMode' ? '2' : '1';
        },
        getBtnGroupValueId() {
            return 'append';
        },
        filterPlaylistsSelect() {},
        populateEntities() {},
        uiElements: {
            modalPlaylistCopy: { show() {}, hide() { hiddenModals.push('modalPlaylistCopy'); } },
            modalPlaylistMoveTo: { show() {}, hide() { hiddenModals.push('modalPlaylistMoveTo'); } },
            modalQueueSave: { hide() { hiddenModals.push('modalQueueSave'); } }
        }
    });
    loadScript(context, 'views/forms/forms.js');
    return { context, controls, hiddenModals, requests, waitingStates };
}

/**
 * Dispatches a submit event to a form fixture.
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
 * Converts a VM value into a plain Node.js object for assertions.
 * @param {object} value Value to convert.
 * @returns {object} Plain value.
 */
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

test('playlist copy form submits the existing payload through the shared lifecycle', () => {
    const { context, hiddenModals, requests, waitingStates } = createContext();
    const modal = { id: 'modalPlaylistCopy', values: {} };
    const form = createForm('modalPlaylistCopyForm', modal);
    const dstPlistInput = { value: '  Destination  ' };
    context.elGetById = id => ({
        modalPlaylistCopy: modal,
        modalPlaylistCopyForm: form,
        modalPlaylistCopyDstPlistInput: dstPlistInput
    })[id];
    loadScript(context, 'dialogs/modalPlaylistCopy.js');

    context.showCopyPlaylist(['Source']);
    context.showCopyPlaylist(['Updated source']);
    const submitter = { dataset: {} };
    submit(form, submitter);

    assert.equal(form.noValidate, true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_PLAYLIST_COPY');
    assert.deepEqual(plain(requests[0].params), {
        srcPlists: ['Updated source'],
        dstPlist: 'Destination',
        mode: 2
    });
    assert.equal(requests[0].onerror, true);
    assert.deepEqual(waitingStates, [{ button: submitter, waiting: true }]);
    requests[0].callback({ result: { message: 'ok' } });
    assert.deepEqual(hiddenModals, ['modalPlaylistCopy']);
    assert.equal(waitingStates.at(-1).waiting, false);
});

test('playlist move form submits source positions and the trimmed destination', () => {
    const { context, hiddenModals, requests } = createContext();
    const modal = { id: 'modalPlaylistMoveTo', values: {} };
    const form = createForm('modalPlaylistMoveToForm', modal);
    const dstPlistInput = { value: '  Destination  ' };
    context.elGetById = id => ({
        modalPlaylistMoveTo: modal,
        modalPlaylistMoveToForm: form,
        modalPlaylistMoveToDstPlistInput: dstPlistInput
    })[id];
    loadScript(context, 'dialogs/modalPlaylistMoveTo.js');

    context.showMoveToPlaylist('Source', [0, 4]);
    submit(form, { dataset: {} });

    assert.equal(form.noValidate, true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_PLAYLIST_CONTENT_MOVE_TO_PLAYLIST');
    assert.deepEqual(plain(requests[0].params), {
        srcPlist: 'Source',
        dstPlist: 'Destination',
        positions: [0, 4],
        mode: 1
    });
    requests[0].callback({ result: { message: 'ok' } });
    assert.deepEqual(hiddenModals, ['modalPlaylistMoveTo']);
});

test('queue save form submits the selected queue mode and trimmed playlist name', () => {
    const { context, controls, hiddenModals, requests } = createContext();
    const modal = { id: 'modalQueueSave' };
    const form = createForm('modalQueueSaveForm', modal);
    controls.modalQueueSavePlistInput = { dataValue: '  Queue  ' };
    controls.modalQueueSaveModeInput = {};
    context.elGetById = id => ({ modalQueueSaveForm: form })[id] ?? controls[id];
    loadScript(context, 'dialogs/modalQueueSave.js');

    context.initModalQueueSave();
    submit(form, { dataset: {} });

    assert.equal(form.noValidate, true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_QUEUE_SAVE');
    assert.deepEqual(plain(requests[0].params), { plist: 'Queue', mode: 'append' });
    requests[0].callback({ result: { message: 'ok' } });
    assert.deepEqual(hiddenModals, ['modalQueueSave']);
});

test('save buttons are associated with novalidate forms and no longer invoke duplicate saves', () => {
    const modalDir = path.join(__dirname, '../../parts/modals');
    const cases = [
        ['modalPlaylistCopy.html.inc', 'modalPlaylistCopyForm', 'copyPlaylist'],
        ['modalPlaylistMoveTo.html.inc', 'modalPlaylistMoveToForm', 'moveToPlaylist'],
        ['modalQueueSave.html.inc', 'modalQueueSaveForm', 'saveQueue']
    ];
    for (const [filename, formId, oldSave] of cases) {
        const html = fs.readFileSync(path.join(modalDir, filename), 'utf8');
        assert.match(html, new RegExp(`<form id="${formId}" novalidate="novalidate"`));
        assert.match(html, new RegExp(`<button type="submit" form="${formId}"`));
        assert.doesNotMatch(html, new RegExp(`"cmd": "${oldSave}"`));
        assert.match(html, /<button type="button"[^>]*data-phrase="Cancel"/);
    }
});
