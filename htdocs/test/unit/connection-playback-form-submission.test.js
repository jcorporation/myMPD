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
 * Creates a VM context with the shared API form lifecycle available.
 * @param {object} editorOptions Editor-specific form values and serializers.
 * @returns {object} Test context and captured effects.
 */
function createEditorContext(editorOptions) {
    const requests = [];
    const invalidElements = [];
    const hiddenModals = [];
    const refreshedSettings = [];
    const modal = { id: editorOptions.modalId };
    const context = vm.createContext({
        settingsConnectionFields: {},
        settingsPlaybackFields: {},
        elGetById(id) {
            return editorOptions.elements[id] ?? null;
        },
        cleanupModal() {},
        clearFormValidationErrors() {},
        formToJson(prefix, params) {
            if (editorOptions.formValid === false) {
                return false;
            }
            Object.assign(params, editorOptions.serializedValues);
            return true;
        },
        getSelectValue(element) {
            return element.value;
        },
        getCheckboxValueId() {
            return editorOptions.useDifferentStickerHost === true;
        },
        getBtnGroupValueId(id) {
            return editorOptions.buttonGroupValues[id];
        },
        getDataId() {
            return editorOptions.presetName;
        },
        setIsInvalid(element) {
            invalidElements.push(element);
        },
        sendAPI(method, params, callback, onerror) {
            requests.push({ method, params, callback, onerror });
        },
        sendAPIpartition(partition, method, params, callback, onerror) {
            requests.push({ partition, method, params, callback, onerror });
        },
        btnWaiting(button, waiting) {
            button.waiting = waiting;
        },
        highlightInvalidInput() {
            return false;
        },
        showModalAlert() {},
        getSettings(callback) {
            refreshedSettings.push(callback);
        },
        parseSettings() {},
        uiElements: {
            [editorOptions.modalId]: {
                hide() {
                    hiddenModals.push(editorOptions.modalId);
                }
            }
        }
    });
    loadScript(context, 'views/forms/forms.js');
    loadScript(context, 'dialogs/modalConnection.js');
    loadScript(context, 'dialogs/modalPlayback.js');
    context.formToJson = function(prefix, params) {
        if (editorOptions.formValid === false) {
            return false;
        }
        Object.assign(params, editorOptions.serializedValues);
        return true;
    };
    return { context, requests, invalidElements, hiddenModals, refreshedSettings, modal };
}

/**
 * Creates a minimal form accepted by submitFormAPI.
 * @param {string} id Form element id.
 * @param {object} modal Dialog element.
 * @returns {object} Form fixture.
 */
function createForm(id, modal) {
    return {
        id,
        dataset: {},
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
 * Dispatches a submit event on a form fixture.
 * @param {object} form Form fixture.
 * @param {object} submitter Submit button fixture.
 * @returns {void}
 */
function submit(form, submitter) {
    form.listeners.submit({
        submitter,
        preventDefault() {}
    });
}

/**
 * Copies values out of a VM context for strict assertions.
 * @param {object} value Value to copy.
 * @returns {object} Plain JSON value.
 */
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

/**
 * Creates the connection editor's field fixture and serialized form values.
 * @returns {object} Connection test fixture.
 */
function createConnectionFixture() {
    const elements = {
        modalConnectionMpdHostInput: { value: 'localhost' },
        modalConnectionMpdPortInput: { value: '6600' },
        modalConnectionMpdPassInput: { value: 'main-pass' },
        modalConnectionMpdTimeoutInput: { value: '5' },
        modalConnectionMpdKeepaliveInput: { value: true },
        modalConnectionMpdBinarylimitInput: { value: '8' },
        modalConnectionMusicDirectorySelect: { value: 'custom' },
        modalConnectionMusicDirectoryInput: { value: '/music' },
        modalConnectionPlaylistDirectorySelect: { value: 'none' },
        modalConnectionPlaylistDirectoryInput: { value: '' },
        modalConnectionStickerdbMpdHostInput: { value: 'sticker-host' },
        modalConnectionStickerdbMpdPortInput: { value: '6601' },
        modalConnectionStickerdbMpdPassInput: { value: 'sticker-pass' },
        modalConnectionStickerdbMpdTimeoutInput: { value: '7' },
        modalConnectionStickerdbMpdKeepaliveInput: { value: false },
        modalConnectionStickerdbToggleBtn: { checked: false }
    };
    const serializedValues = {
        mpdHost: 'localhost',
        mpdPort: 6600,
        mpdPass: 'main-pass',
        mpdTimeout: 5,
        mpdKeepalive: true,
        mpdBinarylimit: 8,
        stickerdbMpdHost: 'localhost',
        stickerdbMpdPort: 6600,
        stickerdbMpdPass: 'main-pass',
        stickerdbMpdTimeout: 5,
        stickerdbMpdKeepalive: true
    };
    return { elements, serializedValues };
}

describe('Connection and Playback shared form submission', { concurrency: false }, () => {
    test('Connection save submits the converted payload, closes, then refreshes settings', () => {
        const fixture = createConnectionFixture();
        const editor = createEditorContext({
            ...fixture,
            modalId: 'modalConnection',
            useDifferentStickerHost: false,
            formValid: true
        });
        const form = createForm('modalConnectionForm', editor.modal);
        editor.context.submitFormAPI(form, editor.context.createConnectionSubmission);
        const submitter = { dataset: { submitSuccess: 'close' } };

        submit(form, submitter);

        assert.equal(form.noValidate, true);
        assert.equal(editor.requests.length, 1);
        assert.equal(editor.requests[0].partition, 'default');
        assert.equal(editor.requests[0].method, 'MYMPD_API_CONNECTION_SAVE');
        assert.equal(editor.requests[0].onerror, true);
        assert.deepEqual(plain(editor.requests[0].params), {
            ...fixture.serializedValues,
            mpdTimeout: 5000,
            mpdBinarylimit: 8192,
            stickerdbMpdTimeout: 5000,
            musicDirectory: '/music',
            playlistDirectory: 'none'
        });
        editor.requests[0].callback({ result: { message: 'saved' } });
        assert.deepEqual(editor.hiddenModals, ['modalConnection']);
        assert.equal(editor.refreshedSettings.length, 1);
        assert.equal(submitter.waiting, false);
    });

    test('Connection unit conversions preserve empty numeric values for backend validation', () => {
        const fixture = createConnectionFixture();
        fixture.serializedValues.mpdTimeout = null;
        fixture.serializedValues.mpdBinarylimit = null;
        fixture.serializedValues.stickerdbMpdTimeout = null;
        const editor = createEditorContext({
            ...fixture,
            modalId: 'modalConnection',
            useDifferentStickerHost: true,
            formValid: true
        });
        const form = createForm('modalConnectionForm', editor.modal);
        editor.context.submitFormAPI(form, editor.context.createConnectionSubmission);

        submit(form, { dataset: { submitSuccess: 'close' } });

        assert.equal(editor.requests.length, 1);
        assert.equal(editor.requests[0].params.mpdTimeout, null);
        assert.equal(editor.requests[0].params.mpdBinarylimit, null);
        assert.equal(editor.requests[0].params.stickerdbMpdTimeout, null);
    });

    test('Connection local host/directory checks still block invalid submissions', () => {
        const fixture = createConnectionFixture();
        fixture.elements.modalConnectionMusicDirectorySelect.value = 'auto';
        const editor = createEditorContext({
            ...fixture,
            modalId: 'modalConnection',
            useDifferentStickerHost: true,
            formValid: true
        });
        const form = createForm('modalConnectionForm', editor.modal);
        editor.context.submitFormAPI(form, editor.context.createConnectionSubmission);

        submit(form, { dataset: { submitSuccess: 'close' } });

        assert.deepEqual(editor.requests, []);
        assert.deepEqual(editor.invalidElements, [fixture.elements.modalConnectionMusicDirectorySelect]);

        fixture.elements.modalConnectionMusicDirectorySelect.value = 'custom';
        fixture.elements.modalConnectionPlaylistDirectorySelect.value = 'auto';
        submit(form, { dataset: { submitSuccess: 'close' } });
        assert.deepEqual(editor.requests, []);
        assert.deepEqual(editor.invalidElements, [
            fixture.elements.modalConnectionMusicDirectorySelect,
            fixture.elements.modalConnectionPlaylistDirectorySelect
        ]);
    });

    test('Playback save keeps form fields, button-group values, and optional preset name', () => {
        const editor = createEditorContext({
            elements: {},
            serializedValues: { random: true, repeat: false, crossfade: 3 },
            modalId: 'modalPlayback',
            buttonGroupValues: {
                modalPlaybackJukeboxModeGroup: 'song',
                modalPlaybackConsumeGroup: '1',
                modalPlaybackSingleGroup: '0',
                modalPlaybackReplaygainGroup: 'album'
            },
            presetName: 'Evening'
        });
        const form = createForm('modalPlaybackForm', editor.modal);
        editor.context.submitFormAPI(form, editor.context.createPlaybackSubmission);
        const submitter = { dataset: { submitSuccess: 'close' } };

        submit(form, submitter);

        assert.equal(form.noValidate, true);
        assert.equal(editor.requests.length, 1);
        assert.equal(editor.requests[0].method, 'MYMPD_API_PLAYER_OPTIONS_SET');
        assert.equal(editor.requests[0].onerror, true);
        assert.deepEqual(plain(editor.requests[0].params), {
            random: true,
            repeat: false,
            crossfade: 3,
            jukeboxMode: 'song',
            consume: '1',
            single: '0',
            replaygain: 'album',
            name: 'Evening'
        });
        editor.requests[0].callback({ result: { message: 'saved' } });
        assert.deepEqual(editor.hiddenModals, ['modalPlayback']);
        assert.equal(submitter.waiting, false);
    });

    test('Both editor templates use real forms and have no old Save routes', () => {
        const connection = fs.readFileSync(path.resolve(__dirname, '../../parts/modals/modalConnection.html.inc'), 'utf8');
        const playback = fs.readFileSync(path.resolve(__dirname, '../../parts/modals/modalPlayback.html.inc'), 'utf8');

        assert.match(connection, /<form id="modalConnectionForm" novalidate="novalidate" data-submit-success="close">[\s\S]*<div class="dialog-body">[\s\S]*<div class="dialog-footer[\s\S]*<button type="submit"[^>]*data-submit-success="close"/);
        assert.match(playback, /<form id="modalPlaybackForm" novalidate="novalidate" data-submit-success="close">[\s\S]*<div class="dialog-body">[\s\S]*<div class="dialog-footer[\s\S]*<button type="submit"[^>]*data-submit-success="close"/);
        assert.match(connection, /<button type="button"[^>]*data-phrase="Cancel"/);
        assert.match(playback, /<button type="button"[^>]*data-phrase="Cancel"/);
        assert.doesNotMatch(connection, /data-href='\{"cmd": "saveConnection"/);
        assert.doesNotMatch(playback, /data-href='\{"cmd": "saveSettingsPlayback"/);
    });
});
