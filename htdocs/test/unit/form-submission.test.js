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
const context = vm.createContext({
    sendAPI(method, params, callback, onerror) {
        requests.push({ method, params, callback, onerror });
    },
    highlightInvalidInput(formId, response) {
        renderedErrors.push({ formId, response });
        return response.fieldHandled;
    }
});
loadScript(context, 'views/forms/validation.js');
loadScript(context, 'views/forms/forms.js');
context.highlightInvalidInput = function(formId, response) {
    renderedErrors.push({ formId, response });
    return response.fieldHandled;
};
context.clearFormValidationErrors = function(form) {
    clearedForms.push(form);
};
loadScript(context, 'views/screens/settings.js');
const bindFormSubmit = vm.runInContext('bindFormSubmit', context);
const sendFormAPI = vm.runInContext('sendFormAPI', context);
const saveView = vm.runInContext('saveView', context);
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
        listeners: {},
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

test('sendFormAPI dispatches success once and opts into error callbacks', () => {
    requests.length = 0;
    renderedErrors.length = 0;
    const form = createForm('profileForm');
    let successes = 0;
    let errors = 0;

    sendFormAPI('MYMPD_API_VIEW_SAVE', { "name": 'Profile' }, form, function() {
        successes++;
    }, function() {
        errors++;
    });

    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_VIEW_SAVE');
    assert.deepEqual({ ...requests[0].params }, { "name": 'Profile' });
    assert.equal(requests[0].onerror, true);
    requests[0].callback({ "result": { "message": 'ok' } });

    assert.equal(successes, 1);
    assert.equal(errors, 0);
    assert.equal(renderedErrors.length, 0);
});

test('sendFormAPI routes field errors to the shared renderer and never calls success', () => {
    requests.length = 0;
    renderedErrors.length = 0;
    const form = createForm('profileForm');
    let successes = 0;
    let errorResult;
    const response = { "error": { "message": 'Invalid name' }, "fieldHandled": true };

    sendFormAPI('MYMPD_API_VIEW_SAVE', { "name": '' }, form, function() {
        successes++;
    }, function(obj, fieldHandled) {
        errorResult = { obj: obj, fieldHandled: fieldHandled };
    });
    requests[0].callback(response);

    assert.equal(successes, 0);
    assert.strictEqual(renderedErrors[0].formId, 'profileForm');
    assert.strictEqual(renderedErrors[0].response, response);
    assert.strictEqual(errorResult.obj, response);
    assert.equal(errorResult.fieldHandled, true);
});

test('profile Save As submits through JavaScript without native field constraints', () => {
    const created = new Map();
    const saveCalls = [];
    let menuHidden = 0;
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
    context.settings = { "viewProfiles": [] };
    context.app = { "current": { "profile": '' } };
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
        }
    };
    context.saveView = (...args) => saveCalls.push(args);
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
    assert.equal(saveCalls.length, 1);
    assert.equal(saveCalls[0][0], 'LibrarySearch');
    assert.equal(saveCalls[0][1], 'New profile');
    assert.strictEqual(saveCalls[0][2], form);
    assert.equal(menuHidden, 0);
    saveCalls[0][3]();
    assert.equal(menuHidden, 1);
});

test('saveView closes and applies the profile only after API success', () => {
    let pendingSuccess;
    let menuClosed = 0;
    let drawerClosed = 0;
    const routes = [];
    context.collectViewProfileSettings = () => ({ "viewLibrarySearch": {} });
    context.getSettings = callback => callback({});
    context.parseSettings = () => true;
    context.app = { "current": { "view": 'LibrarySearch', "profile": '' } };
    context.appGoto = route => routes.push(route);
    context.elGetById = id => ({ "id": id });
    context.MympdBootstrap = {
        "Drawer": {
            getOrCreateInstance() {
                return { hide() { drawerClosed++; } };
            }
        }
    };
    context.sendFormAPI = function(method, params, form, onSuccess) {
        assert.equal(method, 'MYMPD_API_VIEW_SAVE');
        assert.equal(params.name, 'My profile');
        assert.equal(form.id, 'profileForm');
        pendingSuccess = onSuccess;
    };

    saveView('LibrarySearch', 'My profile', createForm('profileForm'), function() {
        menuClosed++;
    });
    assert.equal(menuClosed, 0);
    assert.equal(routes.length, 0);

    pendingSuccess({ "result": { "message": 'ok' } });

    assert.equal(menuClosed, 1);
    assert.equal(drawerClosed, 1);
    assert.deepEqual(routes.map(route => ({ ...route })), [{ "view": 'LibrarySearch', "profile": 'My profile' }]);
});
