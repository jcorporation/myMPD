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
 * @param {string} modalId Modal id.
 * @returns {object} Form fixture.
 */
function createForm(id, modalId) {
    return {
        id,
        noValidate: false,
        dataset: { submitSuccess: 'close' },
        listeners: {},
        dialog: { id: modalId },
        closest(selector) {
            return selector === 'dialog' ? this.dialog : null;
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
 * @returns {boolean} Whether default submission was prevented.
 */
function submit(form, submitter) {
    let prevented = false;
    form.listeners.submit({
        submitter,
        preventDefault() {
            prevented = true;
        }
    });
    return prevented;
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
 * Creates the shared API form lifecycle and observable test state.
 * @param {object} additions Additional VM context globals.
 * @returns {object} Configured context and captured state.
 */
function createAPIContext(additions) {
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
        clearFormValidationErrors() {},
        btnWaiting(button, waiting) {
            waitingStates.push({ button, waiting });
        },
        highlightInvalidInput() {
            return false;
        },
        showModalAlert(response) {
            modalAlerts.push(response);
        },
        setIsInvalid(element) {
            invalidInputs.push(element);
        },
        uiElements: {
            modalRadioFavoriteEdit: { hide() { hiddenModals.push('modalRadioFavoriteEdit'); } },
            modalSmartPlaylistEdit: { hide() { hiddenModals.push('modalSmartPlaylistEdit'); } }
        }
    }, additions));
    loadScript(context, 'views/forms/forms.js');
    return { context, requests, waitingStates, hiddenModals, modalAlerts, invalidInputs };
}

describe('Radio Favorite and Smart Playlist form submissions', { concurrency: false }, () => {
    test('modal Save actions are real form submits without the old data-href routes', () => {
        const modalDirectory = path.resolve(__dirname, '../../parts/modals');
        for (const [filename, formId, saveCommand] of [
            ['modalRadioFavoriteEdit.html.inc', 'modalRadioFavoriteEditForm', 'saveRadioFavorite'],
            ['modalSmartPlaylistEdit.html.inc', 'modalSmartPlaylistEditForm', 'saveSmartPlaylist']
        ]) {
            const html = fs.readFileSync(path.join(modalDirectory, filename), 'utf8');
            assert.match(html, new RegExp(`<form id="${formId}" novalidate="novalidate"`));
            assert.match(html, /<button type="submit" class="btn-solid theme-primary" data-phrase="Save"><\/button>/);
            assert.equal(html.includes(`"cmd": "${saveCommand}"`), false);
            assert.match(html, /<button[\s\S]*?type="button"/);
            if (filename === 'modalRadioFavoriteEdit.html.inc') {
                assert.match(html, /type="button"[\s\S]*?data-href=/);
            }
            assert.equal((html.match(/<form\b/g) || []).length, 1);
        }
    });

    test('Radio Favorite submits the preserved payload, protects blank bitrate, and reloads after closing', () => {
        const form = createForm('modalRadioFavoriteEditForm', 'modalRadioFavoriteEdit');
        const values = {
            modalRadioFavoriteEditNameInput: { value: 'Station' },
            modalRadioFavoriteEditBitrateInput: { value: '128' },
            modalRadioFavoriteEditStreamUriInput: { value: 'https://radio.example/stream' },
            modalRadioFavoriteEditGenresInput: { value: 'Jazz,News' },
            modalRadioFavoriteEditImageInput: { value: 'station.png' },
            modalRadioFavoriteEditHomepageInput: { value: 'https://radio.example' },
            modalRadioFavoriteEditCountryInput: { value: 'US' },
            modalRadioFavoriteEditRegionInput: { value: 'CA' },
            modalRadioFavoriteEditLanguagesInput: { value: 'en' },
            modalRadioFavoriteEditCodecInput: { value: 'mp3' },
            modalRadioFavoriteEditDescriptionInput: { value: 'Live radio' }
        };
        let reloads = 0;
        const { context, requests, waitingStates, hiddenModals, invalidInputs, modalAlerts } = createAPIContext({
            elGetById(id) {
                return id === 'modalRadioFavoriteEditForm' ? form : values[id];
            },
            setDataId() {},
            getDataId() {
                return 'Old station';
            },
            stringToArray(value) {
                return value === '' ? [] : value.split(',');
            },
            app: { current: { view: 'RadioFavorites' } },
            handleRadioFavorites() {
                reloads++;
            },
            uiElements: {
                modalRadioFavoriteEdit: { hide() { hiddenModals.push('modalRadioFavoriteEdit'); } }
            }
        });
        loadScript(context, 'dialogs/modalRadioFavoriteEdit.js');
        context.initModalRadioFavoriteEdit();

        const submitter = { dataset: {} };
        assert.equal(submit(form, submitter), true);
        assert.equal(requests.length, 1);
        assert.equal(requests[0].method, 'MYMPD_API_WEBRADIO_FAVORITE_SAVE');
        assert.equal(requests[0].onerror, true);
        assert.deepEqual(plain(requests[0].params), {
            name: 'Station',
            oldName: 'Old station',
            streamUri: 'https://radio.example/stream',
            genres: ['Jazz', 'News'],
            image: 'station.png',
            homepage: 'https://radio.example',
            country: 'US',
            region: 'CA',
            languages: ['en'],
            codec: 'mp3',
            bitrate: 128,
            description: 'Live radio'
        });
        requests[0].callback({ error: { message: 'Rejected' } });
        assert.deepEqual(hiddenModals, []);
        assert.equal(modalAlerts.length, 1);
        assert.equal(waitingStates.at(-1).waiting, false);

        assert.equal(submit(form, submitter), true);
        requests[1].callback({ result: { message: 'saved' } });
        assert.deepEqual(hiddenModals, ['modalRadioFavoriteEdit']);
        assert.equal(reloads, 1);

        requests.length = 0;
        values.modalRadioFavoriteEditBitrateInput.value = '';
        submit(form, submitter);
        assert.equal(requests.length, 0);
        assert.deepEqual(invalidInputs, [values.modalRadioFavoriteEditBitrateInput]);
    });

    test('Smart Playlist selects the type-specific request and keeps blank maxentries from becoming zero', () => {
        const form = createForm('modalSmartPlaylistEditForm', 'modalSmartPlaylistEdit');
        const values = {
            modalSmartPlaylistEditPlistInput: { value: 'Favorites' },
            modalSmartPlaylistEditTypeInput: { value: 'Search', classList: { add() {} } },
            modalSmartPlaylistEditSortInput: { value: 'Title' },
            modalSmartPlaylistEditSortdescInput: { checked: false },
            modalSmartPlaylistEditMaxentriesInput: { value: '50' },
            modalSmartPlaylistEditExpressionInput: { value: 'Artist == "Example"' },
            modalSmartPlaylistEditStickerInput: { value: 'rating' },
            modalSmartPlaylistEditValueInput: { value: '5' },
            modalSmartPlaylistEditOpInput: { value: '=' },
            modalSmartPlaylistEditTimerangeInput: { value: '14' }
        };
        const { context, requests, hiddenModals, invalidInputs } = createAPIContext({
            elGetById(id) {
                return id === 'modalSmartPlaylistEditForm' ? form : values[id];
            },
            getDataId() {
                return 'search';
            },
            getSelectValueId(id) {
                return values[id].value;
            },
            getCheckboxValueId() {
                return false;
            }
        });
        loadScript(context, 'dialogs/modalSmartPlaylistEdit.js');
        context.initModalSmartPlaylistEdit();
        context.initModalSmartPlaylistEdit();

        assert.equal(Object.keys(form.listeners).length, 1);
        assert.equal(submit(form, { dataset: {} }), true);
        assert.equal(requests.length, 1);
        assert.equal(requests[0].method, 'MYMPD_API_SMARTPLS_SEARCH_SAVE');
        assert.equal(requests[0].onerror, true);
        assert.deepEqual(plain(requests[0].params), {
            plist: 'Favorites',
            expression: 'Artist == "Example"',
            sort: 'Title',
            sortdesc: false,
            maxentries: 50
        });
        requests[0].callback({ result: { message: 'saved' } });
        assert.deepEqual(hiddenModals, ['modalSmartPlaylistEdit']);

        requests.length = 0;
        values.modalSmartPlaylistEditMaxentriesInput.value = '';
        submit(form, { dataset: {} });
        assert.equal(requests.length, 0);
        assert.deepEqual(invalidInputs, [values.modalSmartPlaylistEditMaxentriesInput]);
    });
});
