"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { describe, test } = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

/**
 * Creates a form fixture associated with a modal dialog.
 * @param {string} id Form id.
 * @param {object} modal Dialog fixture.
 * @returns {object} Form fixture.
 */
function createForm(id, modal) {
    return {
        id,
        noValidate: false,
        dataset: {},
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
 * Submits a form with its Save button as the submitter.
 * @param {object} form Form fixture.
 * @param {object} [submitter] Submit button fixture.
 * @returns {void}
 */
function submit(form, submitter = { dataset: {} }) {
    form.listeners.submit({
        submitter,
        preventDefault() {}
    });
}

/**
 * Copies an object out of the VM context for strict comparison.
 * @param {object} value Value to copy.
 * @returns {object} Plain JSON value.
 */
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

/**
 * Creates the shared state and form/API helpers for a dialog.
 * @param {object} modal Dialog fixture.
 * @param {object} elements Dialog elements indexed by id.
 * @param {object} additions Dialog-specific globals.
 * @returns {object} Context and observable calls.
 */
function createContext(modal, elements, additions) {
    const requests = [];
    const waitingStates = [];
    const highlightedErrors = [];
    const modalAlerts = [];
    const cleanedModals = [];
    const modalTabs = [];
    const context = vm.createContext(Object.assign({
        elGetById(id) {
            return elements[id];
        },
        sendAPI(method, params, callback, onerror) {
            requests.push({ method, params, callback, onerror });
        },
        cleanupModal(value) {
            cleanedModals.push(value);
        },
        cleanupModalId() {},
        clearFormValidationErrors() {},
        btnWaiting(button, waiting) {
            waitingStates.push({ button, waiting });
        },
        highlightInvalidInput(prefix, response) {
            highlightedErrors.push({ prefix, response });
            return true;
        },
        showModalAlert(response) {
            modalAlerts.push(response);
        },
        showModalTab(tabId, footerId) {
            modalTabs.push({ tabId, footerId });
        },
        uiElements: {
            [modal.id]: { hide() { throw new Error('Save should not close the dialog'); } }
        }
    }, additions));
    loadScript(context, 'views/forms/forms.js');
    return { context, requests, waitingStates, highlightedErrors, modalAlerts, cleanedModals, modalTabs };
}

describe('Mounts and Partitions form submissions', { concurrency: false }, () => {
    test('Save controls submit forms and all other dialog buttons remain buttons', () => {
        const modalDirectory = path.resolve(__dirname, '../../parts/modals');
        for (const [filename, formId, oldCommand] of [
            ['modalMounts.html.inc', 'modalMountsEditTab', 'mountMount'],
            ['modalPartitions.html.inc', 'modalPartitionsNewTab', 'savePartition']
        ]) {
            const html = fs.readFileSync(path.join(modalDirectory, filename), 'utf8');
            assert.match(html, new RegExp(`<form id="${formId}" class="tab-pane" novalidate="novalidate">`));
            assert.match(html, new RegExp(`<button form="${formId}" type="submit"[^>]*data-phrase="Save"`));
            assert.equal(html.includes(`"cmd":"${oldCommand}"`), false);
            assert.equal((html.match(/<form\b/g) || []).length, 1);

            const buttons = Array.from(html.matchAll(/<button\b[^>]*>/g), match => match[0]);
            assert.equal(buttons.filter(button => /type="submit"/.test(button)).length, 1);
            assert.equal(buttons.every(button => /type="(?:button|submit)"/.test(button)), true);
        }
    });

    test('Mounts submits its custom payload once, reports modal-prefixed field errors, then refreshes the list', () => {
        const modal = { id: 'modalMounts' };
        const form = createForm('modalMountsEditTab', modal);
        const refreshes = [];
        const elements = {
            modalMountsEditTab: form,
            modalMountsList: { addEventListener() {} },
            modalMountsNeighborsBtn: { parentNode: { addEventListener() {} } },
            modalMountsNeighborsList: { addEventListener() {} },
            modalMounts: { addEventListener() {} },
            modalMountsMountUrlInput: { value: 'nfs://music.example/share' },
            modalMountsMountPointInput: { value: 'library' }
        };
        const state = createContext(modal, elements, {
            features: { featNeighbors: false },
            showModalTab(tabId, footerId) {
                refreshes.push({ tabId, footerId });
            }
        });
        loadScript(state.context, 'dialogs/modalMounts.js');
        state.context.initModalMounts();

        const submitter = { dataset: {} };
        submit(form, submitter);
        submit(form, submitter);

        assert.equal(form.noValidate, true);
        assert.equal(state.requests.length, 1);
        assert.strictEqual(state.cleanedModals[0], modal);
        assert.equal(state.requests[0].method, 'MYMPD_API_MOUNT_MOUNT');
        assert.equal(state.requests[0].onerror, true);
        assert.deepEqual(plain(state.requests[0].params), {
            mountUrl: 'nfs://music.example/share',
            mountPoint: 'library'
        });
        assert.equal(state.waitingStates[0].waiting, true);

        const fieldError = { error: { message: 'Invalid mount point', data: { path: '$.params.mountPoint' } } };
        state.requests[0].callback(fieldError);
        assert.equal(state.highlightedErrors[0].prefix, 'modalMounts');
        assert.strictEqual(state.highlightedErrors[0].response, fieldError);
        assert.equal(state.modalAlerts.length, 0);
        assert.equal(state.requests.length, 1);

        submit(form, submitter);
        state.requests[1].callback({ result: { message: 'mounted' } });
        assert.deepEqual(refreshes, [{ tabId: 'modalMountsListTab', footerId: 'modalMountsListFooter' }]);
        assert.equal(state.requests[2].method, 'MYMPD_API_MOUNT_LIST');
        assert.deepEqual(plain(state.requests[2].params), { offset: 0, limit: 50 });
        assert.equal(state.waitingStates.at(-1).waiting, false);
    });

    test('Partitions submits the create payload once and refreshes the list without closing', () => {
        const modal = { id: 'modalPartitions' };
        const form = createForm('modalPartitionsNewTab', modal);
        const modalClasses = () => ({ add() {}, remove() {} });
        const elements = {
            modalPartitionsNewTab: form,
            modalPartitionsNameInput: { value: 'Archive' },
            modalPartitionsPartitionsList: { addEventListener() {} },
            modalPartitions: { addEventListener() {} },
            modalPartitionsListTab: { classList: modalClasses() },
            modalPartitionsListFooter: {},
            modalPartitionsNewFooter: {}
        };
        const refreshes = [];
        const state = createContext(modal, elements, {
            elShowId(id) { refreshes.push(['show', id]); },
            elHideId(id) { refreshes.push(['hide', id]); }
        });
        loadScript(state.context, 'dialogs/modalPartitions.js');
        state.context.initModalPartitions();

        const submitter = { dataset: {} };
        submit(form, submitter);
        submit(form, submitter);

        assert.equal(form.noValidate, true);
        assert.equal(state.requests.length, 1);
        assert.strictEqual(state.cleanedModals[0], modal);
        assert.equal(state.requests[0].method, 'MYMPD_API_PARTITION_NEW');
        assert.equal(state.requests[0].onerror, true);
        assert.deepEqual(plain(state.requests[0].params), { name: 'Archive' });
        assert.equal(state.waitingStates[0].waiting, true);

        const fieldError = { error: { message: 'Invalid partition name', data: { path: '$.params.name' } } };
        state.requests[0].callback(fieldError);
        assert.equal(state.highlightedErrors[0].prefix, 'modalPartitions');
        assert.strictEqual(state.highlightedErrors[0].response, fieldError);
        assert.equal(state.modalAlerts.length, 0);
        assert.equal(state.requests.length, 1);

        submit(form, submitter);
        state.requests[1].callback({ result: { message: 'created' } });
        assert.deepEqual(refreshes, [['show', 'modalPartitionsListFooter'], ['hide', 'modalPartitionsNewFooter']]);
        assert.equal(state.requests[2].method, 'MYMPD_API_PARTITION_LIST');
        assert.deepEqual(plain(state.requests[2].params), { offset: 0, limit: 100 });
        assert.equal(state.waitingStates.at(-1).waiting, false);
    });
});
