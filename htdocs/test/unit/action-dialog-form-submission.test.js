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
 * Creates a minimal browser-like context for the dialog scripts.
 * @returns {object} test context and captured state
 */
function createContext() {
    const requests = [];
    const waitingStates = [];
    const hiddenModals = [];
    const modalAlerts = [];
    const cleanedModals = [];
    const clearedForms = [];
    const actionState = {
        type: 'stream',
        entities: [],
        mode: 'appendPlay',
        addToPlaylist: false
    };
    const values = {
        modalPlaylistAddToUrisInput: { value: 'https://radio.example/stream' },
        modalPlaylistAddToPlistInput: { value: 'Favorites', filterInput: { value: '' } },
        modalPlaylistAddToPlaylistFrm: { classList: { contains: () => actionState.addToPlaylist === false } },
        modalQueueAddToModeInput: { value: '1', addEventListener() {} },
        modalQueueAddToPlaylistInput: { value: 'Database', filterInput: { value: '' } },
        modalQueueAddToQuantityInput: { value: '1001' },
        modalQueueSetSongPriorityPriorityInput: { value: '300', classList: { added: [], add(name) { this.added.push(name); } } },
        modalSetSongPosToInput: { value: '1.5' }
    };
    const modals = Object.fromEntries([
        'modalPlaylistAddTo',
        'modalQueueAddTo',
        'modalQueueSetSongPriority',
        'modalSetSongPos'
    ].map(id => [id, { id: id, values: { plist: 'queue', songPosOld: 8, songId: 8 } }]));
    const forms = Object.fromEntries([
        ['modalPlaylistAddToForm', 'modalPlaylistAddTo'],
        ['modalQueueAddToForm', 'modalQueueAddTo'],
        ['modalQueueSetSongPriorityForm', 'modalQueueSetSongPriority'],
        ['modalSetSongPosForm', 'modalSetSongPos']
    ].map(([formId, modalId]) => [formId, createForm(formId, modals[modalId])]));
    const elements = { ...values, ...modals, ...forms };
    const context = vm.createContext({
        elGetById(id) {
            return elements[id] ?? null;
        },
        getDataId(id, key) {
            if (id === 'modalPlaylistAddToUrisInput') {
                return key === 'type' ? actionState.type : actionState.entities;
            }
            if (id === 'modalQueueAddToPlaylistInput' && key === 'value') {
                return 'Database';
            }
            return undefined;
        },
        getRadioBoxValueId(id) {
            return id === 'modalPlaylistAddToPos' ? actionState.mode : undefined;
        },
        getSelectValueId() {
            return values.modalQueueAddToModeInput.value;
        },
        getData(element, key) {
            return element.values[key];
        },
        setDataId() {},
        sendAPI(method, params, callback, onerror) {
            requests.push({ method, params, callback, onerror });
        },
        cleanupModal(modal) {
            cleanedModals.push(modal.id);
        },
        cleanupModalId() {},
        clearFormValidationErrors(form) {
            clearedForms.push(form.id);
        },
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
            element.invalid = true;
        },
        logError() {},
        elDisableId() {},
        elEnableId() {},
        filterPlaylistsSelect() {},
        features: { featPlaylists: true },
        uiElements: Object.fromEntries(Object.keys(modals).map(id => [id, {
            hide() {
                hiddenModals.push(id);
            },
            show() {}
        }]))
    });
    loadScript(context, 'views/forms/forms.js');
    loadScript(context, 'app/actions/queue.js');
    loadScript(context, 'app/actions/playlists/actions.js');
    loadScript(context, 'dialogs/modalPlaylistAddTo.js');
    loadScript(context, 'dialogs/modalQueueAddTo.js');
    loadScript(context, 'dialogs/modalQueueSetSongPriority.js');
    loadScript(context, 'dialogs/modalSetSongPos.js');
    return { context, elements, forms, hiddenModals, requests, waitingStates, modalAlerts, cleanedModals, clearedForms, values, actionState };
}

/**
 * Creates a form stub that records event listeners and modal ownership.
 * @param {string} id form element id
 * @param {object} modal owning modal stub
 * @returns {object} form stub
 */
function createForm(id, modal) {
    return {
        id,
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
 * Dispatches a submit event and asserts the handler prevents native submission.
 * @param {object} form form stub
 * @param {object} [submitter] submit button stub
 * @returns {object} submit button stub
 */
function submit(form, submitter = { dataset: {} }) {
    let prevented = false;
    form.listeners.submit({
        submitter,
        preventDefault() {
            prevented = true;
        }
    });
    assert.equal(prevented, true);
    return submitter;
}

/**
 * Converts vm-created objects into objects with the host realm's prototypes.
 * @param {object} value value to convert
 * @returns {object} converted value
 */
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

test('Playlist Add To submits the selected queue action once and closes on success', () => {
    const editor = createContext();
    editor.context.initModalPlaylistAddTo();
    editor.context.initModalQueueAddTo();
    editor.context.initModalQueueSetSongPriority();
    editor.context.initModalSetSongPos();

    const submitter = submit(editor.forms.modalPlaylistAddToForm);

    assert.equal(editor.forms.modalPlaylistAddToForm.noValidate, true);
    assert.equal(editor.requests.length, 1);
    assert.equal(editor.requests[0].method, 'MYMPD_API_QUEUE_APPEND_URIS');
    assert.deepEqual(plain(editor.requests[0].params), {
        uris: ['https://radio.example/stream'],
        play: true
    });
    assert.deepEqual(editor.actionState.entities, []);
    assert.deepEqual(editor.waitingStates.map(state => state.waiting), [true]);

    editor.requests[0].callback({ result: { message: 'ok' } });
    assert.deepEqual(editor.hiddenModals, ['modalPlaylistAddTo']);
    assert.deepEqual(editor.waitingStates.map(state => state.waiting), [true, false]);
    assert.equal(submitter.dataset.submitSuccess, undefined);
});

test('Playlist Add To retains playlist and queue request mappings for every mode', () => {
    const editor = createContext();
    editor.actionState.type = 'song';
    editor.actionState.entities = ['song.flac'];
    const queueModes = [
        ['append', 'MYMPD_API_QUEUE_APPEND_URIS', { uris: ['song.flac'], play: false }],
        ['appendPlay', 'MYMPD_API_QUEUE_APPEND_URIS', { uris: ['song.flac'], play: true }],
        ['insertAfterCurrent', 'MYMPD_API_QUEUE_INSERT_URIS', { uris: ['song.flac'], to: 0, whence: 1, play: false }],
        ['insertPlayAfterCurrent', 'MYMPD_API_QUEUE_INSERT_URIS', { uris: ['song.flac'], to: 0, whence: 1, play: true }],
        ['replace', 'MYMPD_API_QUEUE_REPLACE_URIS', { uris: ['song.flac'], play: false }],
        ['replacePlay', 'MYMPD_API_QUEUE_REPLACE_URIS', { uris: ['song.flac'], play: true }]
    ];
    for (const [mode, method, params] of queueModes) {
        editor.actionState.addToPlaylist = false;
        editor.actionState.mode = mode;
        const request = editor.context.createPlaylistAddToSubmission().requests[0];
        assert.equal(request.method, method);
        assert.deepEqual(plain(request.params), params);
    }

    editor.actionState.type = 'album';
    editor.actionState.entities = ['album-1'];
    editor.actionState.addToPlaylist = true;
    const playlistModes = [
        ['append', 'MYMPD_API_PLAYLIST_CONTENT_APPEND_ALBUMS', { albumids: ['album-1'], plist: 'Favorites' }],
        ['insertFirst', 'MYMPD_API_PLAYLIST_CONTENT_INSERT_ALBUMS', { albumids: ['album-1'], plist: 'Favorites', to: 0 }],
        ['replace', 'MYMPD_API_PLAYLIST_CONTENT_REPLACE_ALBUMS', { albumids: ['album-1'], plist: 'Favorites' }]
    ];
    for (const [mode, method, params] of playlistModes) {
        editor.actionState.mode = mode;
        const request = editor.context.createPlaylistAddToSubmission().requests[0];
        assert.equal(request.method, method);
        assert.deepEqual(plain(request.params), params);
    }
});

test('Queue Add Random submits its existing payload, including out-of-range quantity for backend validation', () => {
    const editor = createContext();
    editor.context.initModalQueueAddTo();

    submit(editor.forms.modalQueueAddToForm);

    assert.equal(editor.forms.modalQueueAddToForm.noValidate, true);
    assert.equal(editor.requests.length, 1);
    assert.equal(editor.requests[0].method, 'MYMPD_API_QUEUE_ADD_RANDOM');
    assert.deepEqual(plain(editor.requests[0].params), {
        mode: 1,
        plist: 'Database',
        quantity: 1001,
        play: false
    });
});

test('Priority submit keeps the blank guard, maps API failure, and permits retry', () => {
    const editor = createContext();
    editor.context.initModalQueueSetSongPriority();
    const input = editor.elements.modalQueueSetSongPriorityPriorityInput;
    input.value = '';
    submit(editor.forms.modalQueueSetSongPriorityForm);

    assert.deepEqual(input.classList.added, ['is-invalid']);
    assert.equal(editor.requests.length, 0);
    assert.deepEqual(editor.waitingStates, []);

    input.value = '300';
    submit(editor.forms.modalQueueSetSongPriorityForm);
    assert.equal(editor.requests.length, 1);
    assert.equal(editor.requests[0].method, 'MYMPD_API_QUEUE_PRIO_SET');
    assert.deepEqual(plain(editor.requests[0].params), { songIds: [8], priority: 300 });

    editor.requests[0].callback({ error: { message: 'Invalid priority' } });
    assert.deepEqual(editor.hiddenModals, []);
    assert.deepEqual(editor.modalAlerts, [{ error: { message: 'Invalid priority' } }]);
    assert.equal(editor.waitingStates.at(-1).waiting, false);
    assert.ok(editor.cleanedModals.includes('modalQueueSetSongPriority'));
});

test('Move Position submits the displayed position converted to the API index', () => {
    const editor = createContext();
    editor.context.initModalSetSongPos();

    submit(editor.forms.modalSetSongPosForm);

    assert.equal(editor.forms.modalSetSongPosForm.noValidate, true);
    assert.equal(editor.requests.length, 1);
    assert.equal(editor.requests[0].method, 'MYMPD_API_QUEUE_MOVE_POSITION');
    assert.deepEqual(plain(editor.requests[0].params), { from: 8, to: 0.5 });
});

test('migrated action dialogs use submit buttons and keep Cancel and mode controls inert', () => {
    const directory = path.join(__dirname, '../../parts/modals');
    const cases = [
        ['modalPlaylistAddTo.html.inc', 'modalPlaylistAddToForm'],
        ['modalQueueAddTo.html.inc', 'modalQueueAddToForm'],
        ['modalQueueSetSongPriority.html.inc', 'modalQueueSetSongPriorityForm'],
        ['modalSetSongPos.html.inc', 'modalSetSongPosForm']
    ];
    for (const [filename, formId] of cases) {
        const html = fs.readFileSync(path.join(directory, filename), 'utf8');
        assert.match(html, new RegExp(`<form id="${formId}" novalidate="novalidate"`));
        assert.match(html, /<button type="submit"/);
        assert.match(html, /<button type="button"[^>]*data-phrase="Cancel"/);
        assert.doesNotMatch(html, /data-href=.*(addToPlaylist|addRandomToQueue|setSongPriority|setSongPos)/);
    }
    const queueAddToHtml = fs.readFileSync(path.join(directory, 'modalQueueAddTo.html.inc'), 'utf8');
    assert.match(queueAddToHtml, /id="modalQueueAddToQuantityInput"[^>]*data-validation-path="quantity"/);
    const addToHtml = fs.readFileSync(path.join(directory, 'modalPlaylistAddTo.html.inc'), 'utf8');
    assert.match(addToHtml, /id="modalPlaylistAddToQueueBtn"[\s\S]*?type="button"/);
    assert.match(addToHtml, /id="modalPlaylistAddToPlaylistBtn"[\s\S]*?type="button"/);
});
