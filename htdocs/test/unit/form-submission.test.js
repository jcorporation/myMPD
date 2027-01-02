"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const requests = [];
const renderedErrors = [];
const clearedForms = [];
const waitingStates = [];
const cleanedModals = [];
const modalAlerts = [];
const notifications = [];
const hiddenModals = [];
const context = vm.createContext({
    tn(phrase) {
        return phrase;
    },
    showNotification(message, facility, severity) {
        notifications.push({ message, facility, severity });
    },
    sendAPI(method, params, callback, onerror) {
        requests.push({ method, params, callback, onerror });
    },
    sendAPIpartition(partition, method, params, callback, onerror) {
        requests.push({ partition, method, params, callback, onerror });
    },
    highlightInvalidInput(formId, response) {
        renderedErrors.push({ formId, response });
        return response.fieldHandled;
    }
});
loadScript(context, 'views/forms/validation.js');
loadScript(context, 'views/forms/forms.js');
loadScript(context, 'dialogs/modalPlaylistRename.js');
context.highlightInvalidInput = function(formId, response) {
    renderedErrors.push({ formId, response });
    return response.fieldHandled;
};
context.clearFormValidationErrors = function(form) {
    clearedForms.push(form);
};
context.cleanupModal = function(modal) {
    cleanedModals.push(modal);
};
context.btnWaiting = function(button, waiting) {
    waitingStates.push({ button, waiting });
};
context.showModalAlert = function(response) {
    modalAlerts.push(response);
};
context.uiElements = {};
loadScript(context, 'views/screens/settings.js');
const bindFormSubmit = vm.runInContext('bindFormSubmit', context);
const submitFormAPI = vm.runInContext('submitFormAPI', context);
const initModalPlaylistRename = vm.runInContext('initModalPlaylistRename', context);
const createViewProfileControls = vm.runInContext('createViewProfileControls', context);

/**
 * Creates a minimal form fixture.
 * @param {string} id Form id.
 * @returns {object} Form fixture.
 */
function createForm(id) {
    return {
        id: id,
        noValidate: false,
        dataset: {},
        dialog: null,
        listeners: {},
        closest(selector) {
            return selector === 'dialog' ? this.dialog : null;
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        }
    };
}

/**
 * Creates a minimal element fixture for the profile form builder.
 * @param {string} tagName Element tag name.
 * @param {object} attributes Element attributes.
 * @returns {object} Element fixture.
 */
function createUiElement(tagName, attributes = {}) {
    const element = {
        tagName: tagName,
        attributes: { ...attributes },
        dataset: {},
        children: [],
        listeners: {},
        style: { setProperty() {} },
        appendChild(child) {
            this.children.push(child);
            child.parentNode = this;
            return child;
        },
        append(...children) {
            for (const child of children) {
                this.appendChild(child);
            }
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        },
        closest() {
            return null;
        },
        getBoundingClientRect() {
            return { "left": 0, "width": 0, "top": 0 };
        }
    };
    for (const [name, value] of Object.entries(attributes)) {
        if (name !== 'class') {
            element[name] = value;
        }
    }
    return element;
}

test('bindFormSubmit disables native validation and clears state before the handler', () => {
    const form = createForm('profileForm');
    let submitted;
    bindFormSubmit(form, function(submittedForm, event) {
        submitted = { form: submittedForm, event: event };
    });
    let prevented = false;
    const event = { preventDefault() { prevented = true; } };

    form.listeners.submit(event);

    assert.equal(form.noValidate, true);
    assert.equal(prevented, true);
    assert.strictEqual(clearedForms.at(-1), form);
    assert.strictEqual(submitted.form, form);
    assert.strictEqual(submitted.event, event);
});

test('submitFormAPI intercepts submit and runs sequential API requests before completing', () => {
    requests.length = 0;
    clearedForms.length = 0;
    cleanedModals.length = 0;
    waitingStates.length = 0;
    renderedErrors.length = 0;
    const form = createForm('modalSettingsForm');
    const dialog = { id: 'modalSettings' };
    form.dialog = dialog;
    let successes = 0;
    let prevented = false;
    const submitter = { dataset: { "submitSuccess": 'close' } };
    context.uiElements.modalSettings = { hide() { hiddenModals.push(dialog.id); } };

    submitFormAPI(form, function(submittedForm, event) {
        assert.strictEqual(submittedForm, form);
        assert.strictEqual(event.submitter, submitter);
        return {
            "requests": [
                { "method": 'MYMPD_API_SETTINGS_SET', "params": { "theme": 'dark' } },
                { "partition": 'default', "method": 'MYMPD_API_PARTITION_SAVE', "params": { "streamPort": 6600 } }
            ],
            "onSuccess"() { successes++; }
        };
    });
    form.listeners.submit({
        submitter,
        preventDefault() { prevented = true; }
    });

    assert.equal(form.noValidate, true);
    assert.equal(prevented, true);
    assert.strictEqual(cleanedModals.at(-1), dialog);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_SETTINGS_SET');
    assert.equal(requests[0].onerror, true);
    assert.equal(waitingStates[0].waiting, true);
    requests[0].callback({ "result": { "message": 'ok' } });

    assert.equal(requests.length, 2);
    assert.equal(requests[1].partition, 'default');
    assert.equal(requests[1].method, 'MYMPD_API_PARTITION_SAVE');
    assert.deepEqual(hiddenModals, []);
    requests[1].callback({ "result": { "message": 'ok' } });

    assert.equal(successes, 1);
    assert.deepEqual(hiddenModals, ['modalSettings']);
    assert.equal(waitingStates.at(-1).waiting, false);
});

test('submitFormAPI stops a request sequence on field error and leaves the dialog open', () => {
    requests.length = 0;
    renderedErrors.length = 0;
    waitingStates.length = 0;
    modalAlerts.length = 0;
    hiddenModals.length = 0;
    const form = createForm('modalProfileForm');
    const dialog = { id: 'modalProfile' };
    form.dialog = dialog;
    const submitter = { dataset: { "submitSuccess": 'close' } };
    let successes = 0;
    let failure;
    const response = { "error": { "message": 'Invalid name' }, "fieldHandled": true };

    submitFormAPI(form, function() {
        return {
            "requests": [
                { "method": 'MYMPD_API_VIEW_SAVE', "params": { "name": '' } },
                { "method": 'MYMPD_API_PARTITION_SAVE', "params": {} }
            ],
            "onSuccess"() { successes++; },
            "onError"(obj, fieldHandled, requestIndex) {
                failure = { obj, fieldHandled, requestIndex };
            }
        };
    });
    form.listeners.submit({ submitter, preventDefault() {} });
    requests[0].callback(response);

    assert.equal(requests.length, 1);
    assert.equal(successes, 0);
    assert.strictEqual(renderedErrors[0].formId, 'modalProfileForm');
    assert.equal(failure.fieldHandled, true);
    assert.equal(failure.requestIndex, 0);
    assert.strictEqual(failure.obj, response);
    assert.deepEqual(modalAlerts, []);
    assert.deepEqual(hiddenModals, []);
    assert.equal(waitingStates.at(-1).waiting, false);
});

test('submitFormAPI shows modal fallback for an unmapped error and supports keep-open submitters', () => {
    requests.length = 0;
    renderedErrors.length = 0;
    modalAlerts.length = 0;
    hiddenModals.length = 0;
    const form = createForm('modalTimerForm');
    const dialog = { id: 'modalTimer' };
    form.dialog = dialog;
    const submitter = { dataset: { "submitSuccess": 'keep-open' } };
    const response = { "error": { "message": 'Unable to save' }, "fieldHandled": false };

    submitFormAPI(form, function() {
        return { "requests": [{ "method": 'MYMPD_API_TIMER_SAVE', "params": {} }] };
    });
    form.listeners.submit({ submitter, preventDefault() {} });
    requests[0].callback(response);

    assert.strictEqual(modalAlerts[0], response);
    assert.deepEqual(notifications, []);
    assert.deepEqual(hiddenModals, []);
});

test('submitFormAPI shows notification fallback for an unmapped non-modal error', () => {
    requests.length = 0;
    notifications.length = 0;
    const form = createForm('viewProfileApplyForm');
    const response = {
        "error": { "message": 'Unable to save', "facility": 'general', "severity": 'error' },
        "fieldHandled": false
    };

    submitFormAPI(form, function() {
        return { "requests": [{ "method": 'MYMPD_API_VIEW_SAVE', "params": {} }] };
    });
    form.listeners.submit({ preventDefault() {} });
    requests[0].callback(response);

    assert.deepEqual(notifications, [{ "message": 'Unable to save', "facility": 'general', "severity": 'error' }]);
});

test('submitFormAPI keeps the dialog open after a keep-open success', () => {
    requests.length = 0;
    hiddenModals.length = 0;
    const form = createForm('modalTimerForm');
    const dialog = { id: 'modalTimer' };
    form.dialog = dialog;
    const submitter = { dataset: { "submitSuccess": 'keep-open' } };
    let successes = 0;

    submitFormAPI(form, function() {
        return {
            "requests": [{ "method": 'MYMPD_API_TIMER_SAVE', "params": {} }],
            "onSuccess"() { successes++; }
        };
    });
    form.listeners.submit({ submitter, preventDefault() {} });
    requests[0].callback({ "result": { "message": 'ok' } });

    assert.equal(successes, 1);
    assert.deepEqual(hiddenModals, []);
});

test('submitFormAPI honors form-level close mode when submit has no submitter', () => {
    requests.length = 0;
    hiddenModals.length = 0;
    const form = createForm('modalPlaylistForm');
    const dialog = { id: 'modalPlaylist' };
    form.dialog = dialog;
    form.dataset.submitSuccess = 'close';
    context.uiElements.modalPlaylist = { hide() { hiddenModals.push(dialog.id); } };

    submitFormAPI(form, function() {
        return { "requests": [{ "method": 'MYMPD_API_PLAYLIST_RENAME', "params": {} }] };
    });
    form.listeners.submit({ preventDefault() {} });
    requests[0].callback({ "result": { "message": 'ok' } });

    assert.deepEqual(hiddenModals, ['modalPlaylist']);
});

test('submitFormAPI lets client checks cancel before dispatch', () => {
    requests.length = 0;
    clearedForms.length = 0;
    const form = createForm('profileForm');

    submitFormAPI(form, function() {
        return null;
    });
    form.listeners.submit({ preventDefault() {} });

    assert.equal(form.noValidate, true);
    assert.strictEqual(clearedForms.at(-1), form);
    assert.equal(requests.length, 0);
});

test('playlist rename uses the shared form lifecycle, maps errors, and retries before closing', () => {
    requests.length = 0;
    renderedErrors.length = 0;
    waitingStates.length = 0;
    cleanedModals.length = 0;
    modalAlerts.length = 0;
    hiddenModals.length = 0;
    const form = createForm('modalPlaylistRenameForm');
    const dialog = { id: 'modalPlaylistRename' };
    const sourceName = { value: 'Original' };
    const newName = { value: '   ' };
    form.dialog = dialog;
    form.dataset.submitSuccess = 'close';
    context.elGetById = function(id) {
        return {
            modalPlaylistRenameForm: form,
            modalPlaylistRenamePlistInput: sourceName,
            modalPlaylistRenameNewNameInput: newName
        }[id];
    };
    context.uiElements.modalPlaylistRename = { hide() { hiddenModals.push(dialog.id); } };
    initModalPlaylistRename();

    const submitter = { dataset: {} };
    let prevented = false;
    form.listeners.submit({
        submitter,
        preventDefault() { prevented = true; }
    });

    assert.equal(form.noValidate, true);
    assert.equal(prevented, true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_PLAYLIST_RENAME');
    assert.equal(requests[0].params.plist, 'Original');
    assert.equal(requests[0].params.newName, '');
    assert.equal(requests[0].onerror, true);
    assert.deepEqual(hiddenModals, []);
    requests[0].callback({
        "error": { "message": 'Invalid name', "data": { "path": '$.params.newName' } },
        "fieldHandled": true
    });

    assert.equal(renderedErrors[0].formId, 'modalPlaylistRenameForm');
    assert.deepEqual(modalAlerts, []);
    assert.deepEqual(hiddenModals, []);
    assert.equal(waitingStates.at(-1).waiting, false);

    newName.value = '  Renamed playlist  ';
    form.listeners.submit({ submitter: null, preventDefault() {} });
    assert.equal(requests.length, 2);
    assert.equal(requests[1].params.newName, 'Renamed playlist');
    requests[1].callback({ "result": { "message": 'ok' } });

    assert.deepEqual(hiddenModals, ['modalPlaylistRename']);
    assert.equal(cleanedModals.length, 2);
});

test('profile Save As uses the shared API form lifecycle without native constraints', () => {
    requests.length = 0;
    waitingStates.length = 0;
    const created = new Map();
    const routes = [];
    let menuHidden = 0;
    let drawerHidden = 0;
    const createElement = (tagName, attributes, text) => {
        const element = createUiElement(tagName, attributes);
        if (text !== undefined) {
            element.textContent = text;
        }
        if (attributes.id !== undefined) {
            created.set(attributes.id, element);
        }
        return element;
    };
    context.settings = { "viewProfiles": [], "tagList": [] };
    context.features = { "featDbAdded": false };
    context.isMusicBrainzTag = () => false;
    context.setFields = target => target === 'LibrarySearch' ? ['Title', 'Artist', 'Album', 'Duration'] : [];
    context.app = { "current": { "view": 'LibrarySearch', "profile": '' } };
    context.tn = phrase => phrase;
    context.elCreateEmpty = createElement;
    context.elCreateText = createElement;
    context.elCreateTextTn = createElement;
    context.elCreateNodes = function(tagName, attributes, children) {
        const element = createElement(tagName, attributes);
        for (const child of children) {
            element.appendChild(child);
        }
        return element;
    };
    context.elCreateIcon = createElement;
    context.MympdBootstrap = {
        "Menu": {
            getOrCreateInstance() {
                return { hide() { menuHidden++; } };
            }
        },
        "Drawer": {
            getOrCreateInstance() {
                return { hide() { drawerHidden++; } };
            }
        }
    };
    context.collectViewProfileSettings = () => ({
        "viewLibrarySearch": { "mode": 'table', "fields": ['Title'] }
    });
    context.getSettings = callback => callback({});
    context.parseSettings = () => true;
    context.appGoto = route => routes.push(route);
    context.elGetById = id => ({ id });
    context.collectViewProfileSettings = () => ({
        "viewLibrarySearch": { "mode": 'invalid', "fields": ['NotAField'] }
    });
    assert.equal(vm.runInContext('createViewProfileSaveSubmission("LibrarySearch", "Invalid")', context), null);
    assert.deepEqual(notifications.at(-1), {
        message: 'Invalid value',
        facility: 'general',
        severity: 'error'
    });
    context.collectViewProfileSettings = () => ({
        "viewLibrarySearch": { "mode": 'table', "fields": ['Title'] }
    });
    const body = createUiElement('div');
    const footer = createUiElement('div');

    createViewProfileControls(body, footer, 'LibrarySearch');

    const form = created.get('viewProfileSaveAsForm');
    const name = created.get('viewProfileSaveAsName');
    assert.equal(form.noValidate, true);
    assert.equal(name.attributes.required, undefined);
    assert.equal(name.attributes.maxlength, undefined);
    name.value = '  New profile  ';
    let prevented = false;
    form.listeners.submit({ preventDefault() { prevented = true; } });

    assert.equal(prevented, true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_VIEW_SAVE');
    assert.equal(requests[0].params.name, 'New profile');
    assert.equal(requests[0].onerror, true);
    assert.equal(menuHidden, 0);
    requests[0].callback({ "result": { "message": 'ok' } });
    assert.equal(menuHidden, 1);
    assert.equal(drawerHidden, 1);
    assert.deepEqual(routes.map(route => ({ ...route })), [{ "view": 'LibrarySearch', "profile": 'New profile' }]);

    const applyForm = created.get('viewProfileApplyForm');
    const applyButton = created.get('viewProfileApplyButton');
    const profileSelect = created.get('viewProfileSelect');
    assert.equal(applyForm.noValidate, true);
    assert.equal(applyButton.type, 'submit');
    assert.equal(applyButton.form, 'viewProfileApplyForm');
    profileSelect.value = 'Default';
    let applyPrevented = false;
    applyForm.listeners.submit({
        submitter: applyButton,
        preventDefault() { applyPrevented = true; }
    });

    assert.equal(applyPrevented, true);
    assert.equal(requests.length, 2);
    assert.equal(requests[1].method, 'MYMPD_API_VIEW_SAVE');
    assert.equal(requests[1].params.name, 'Default');
    assert.equal(requests[1].onerror, true);
    requests[1].callback({ "result": { "message": 'ok' } });
    assert.equal(drawerHidden, 2);
    assert.deepEqual(routes.map(route => ({ ...route })), [
        { "view": 'LibrarySearch', "profile": 'New profile' },
        { "view": 'LibrarySearch', "profile": '' }
    ]);
});

test('view profile drafts discard unsupported stored values and outgoing settings are validated', () => {
    context.settings = {
        "viewProfiles": [{
            "view": 'viewLibrarySearch',
            "name": 'Saved',
            "settings": {
                "viewLibrarySearch": {
                    "mode": 'unsupported',
                    "fields": ['Title', 'Unknown', 'Title'],
                    "unexpected": true
                }
            }
        }],
        "viewDefaults": {
            "viewLibrarySearch": { "mode": 'table', "fields": ['Title', 'Artist'] }
        },
        "tagList": []
    };
    const draft = vm.runInContext('createViewProfileDraft("LibrarySearch", "Saved")', context);
    assert.deepEqual(JSON.parse(JSON.stringify(draft)), {
        "viewLibrarySearch": { "mode": 'table', "fields": ['Title'] }
    });
    const validateViewProfileSettings = vm.runInContext('validateViewProfileSettings', context);
    assert.equal(validateViewProfileSettings('LibrarySearch', draft), true);
    assert.equal(validateViewProfileSettings('LibrarySearch', {
        "viewLibrarySearch": { "mode": 'grid', "fields": ['Unknown'] }
    }), false);
    assert.equal(validateViewProfileSettings('LibrarySearch', {
        "viewLibrarySearch": { "mode": 'grid', "fields": ['Title', 'Title'] }
    }), false);

    context.settings.tagList = ['Title', 'Artist'];
    context.features.featDbAdded = true;
    context.setFields = () => ['Title', 'Artist'];
    const albumDetailSettings = {
        "viewLibraryDatabaseAlbumDetailInfo": { "mode": 'table', "fields": ['Artist'] },
        "viewLibraryDatabaseAlbumDetail": {
            "mode": 'table',
            "fields": ['Title'],
            "sort": { "tag": 'Title', "desc": false }
        }
    };
    assert.equal(validateViewProfileSettings('LibraryDatabaseAlbumDetail', albumDetailSettings), true);
    assert.equal(validateViewProfileSettings('LibraryDatabaseAlbumDetail', {
        ...albumDetailSettings,
        "viewLibraryDatabaseAlbumDetail": {
            ...albumDetailSettings.viewLibraryDatabaseAlbumDetail,
            "sort": { "tag": 'Unknown', "desc": false }
        }
    }), false);
});
