"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const forms = new Map();
const warnings = [];
const context = vm.createContext({
    ucFirst(value) {
        return value.charAt(0).toUpperCase() + value.slice(1);
    },
    elGetById(id) {
        return forms.get(id) ?? null;
    },
    elCreateTextTn(tagName, attributes, text) {
        const element = createElement(tagName, attributes);
        element.textContent = text;
        return element;
    },
    tn(message) {
        return 'translated:' + message;
    },
    logWarn(message) {
        warnings.push(message);
    },
    hideModalAlert() {}
});
loadScript(context, 'views/forms/validation.js');
loadScript(context, 'dialogs/modal.js');
const highlightInvalidInput = vm.runInContext('highlightInvalidInput', context);
const cleanupModal = vm.runInContext('cleanupModal', context);

/**
 * Creates a minimal DOM node for field-error rendering tests.
 * @param {string} tagName Node name.
 * @param {object} attributes Node attributes.
 * @returns {object} DOM-like node.
 */
function createElement(tagName, attributes = {}) {
    const classes = new Set(attributes.class ?? []);
    const listeners = {};
    const element = {
        tagName: tagName.toUpperCase(),
        attributes: { ...attributes },
        classes: classes,
        children: [],
        listeners: listeners,
        textContent: '',
        classList: {
            add(name) { classes.add(name); },
            remove(name) { classes.delete(name); },
            contains(name) { return classes.has(name); }
        },
        get id() { return this.attributes.id; },
        get firstElementChild() { return this.children[0] ?? null; },
        getAttribute(name) { return this.attributes[name] ?? null; },
        setAttribute(name, value) { this.attributes[name] = value; },
        appendChild(child) {
            this.children.push(child);
            child.parentNode = this;
            child.parentElement = this;
            if (this.classes.has('sm:col-8')) {
                child.closestColumn = this;
            }
            else if (this.closestColumn !== undefined) {
                child.closestColumn = this.closestColumn;
            }
            return child;
        },
        remove() {
            if (this.parentNode !== undefined) {
                this.parentNode.children = this.parentNode.children.filter(child => child !== this);
            }
        },
        addEventListener(type, callback) {
            listeners[type] ??= [];
            listeners[type].push(callback);
        },
        dispatch(type) {
            for (const callback of listeners[type] ?? []) {
                callback({ "type": type, "target": this });
            }
        },
        closest(selector) {
            return selector === '.sm\\:col-8' ? this.closestColumn ?? null : null;
        },
        querySelectorAll(selector) {
            const matches = [];
            const visit = node => {
                for (const child of node.children) {
                    if (matchesSelector(child, selector)) {
                        matches.push(child);
                    }
                    visit(child);
                }
            };
            visit(this);
            return matches;
        },
        querySelector(selector) {
            return this.querySelectorAll(selector)[0] ?? null;
        }
    };
    return element;
}

/**
 * Checks whether a fixture node matches the small selector set used by production code.
 * @param {object} element Node to check.
 * @param {string} selector Selector string.
 * @returns {boolean} Whether the node matches.
 */
function matchesSelector(element, selector) {
    if (selector === 'input, select, textarea') {
        return ['INPUT', 'SELECT', 'TEXTAREA'].includes(element.tagName);
    }
    if (selector.startsWith('.')) {
        return element.classList.contains(selector.slice(1));
    }
    return false;
}

/**
 * Creates a modal containing a single form control and optional static feedback.
 * @param {object} options Control and feedback attributes.
 * @returns {{form: object, input: object, staticFeedback: object | null, column: object}} A modal fixture.
 */
function createModal(options = {}) {
    const form = createElement('dialog', { "id": 'modalTest' });
    const column = createElement('div', { "class": ['sm:col-8'] });
    const input = createElement(options.tagName ?? 'input', {
        "id": options.id ?? 'modalTestValueInput',
        ...(options.path === undefined ? {} : { "data-validation-path": options.path }),
        ...(options.name === undefined ? {} : { "name": options.name })
    });
    column.appendChild(input);
    let staticFeedback = null;
    if (options.staticMessage !== undefined) {
        staticFeedback = createElement('div', { "class": ['invalid-feedback'] });
        staticFeedback.textContent = options.staticMessage;
        column.appendChild(staticFeedback);
    }
    form.appendChild(column);
    forms.set('modalTest', form);
    return { form, input, staticFeedback, column };
}

/**
 * Creates a JSON-RPC field error fixture.
 * @param {string} path API error path.
 * @param {string} message API error message.
 * @returns {object} JSON-RPC error response.
 */
function makeError(path, message) {
    return { "error": { "data": { "path": path }, "message": message } };
}

test('field path resolves through explicit metadata and preserves static feedback', () => {
    forms.clear();
    const fixture = createModal({ "path": 'volumeMin', "staticMessage": 'Must be a number' });

    assert.equal(highlightInvalidInput('modalTest', makeError('$.params.volumeMin', 'Number is out of valid range')), true);
    assert.equal(fixture.input.classList.contains('is-invalid'), true);
    assert.equal(fixture.staticFeedback.textContent, 'Must be a number');
    assert.equal(fixture.column.querySelector('.myMPDinvalidServer').textContent, 'translated:Number is out of valid range');
});

test('generic JSON token errors use configured field feedback', () => {
    forms.clear();
    const fixture = createModal({ "path": 'crossfade', "staticMessage": 'Must be a number between 0 and 100' });

    assert.equal(highlightInvalidInput('modalTest', makeError('$.params.crossfade', 'Invalid json value type: JSON_TOK_NULL')), true);

    assert.equal(fixture.input.classList.contains('is-invalid'), true);
    assert.equal(fixture.staticFeedback.textContent, 'Must be a number between 0 and 100');
    assert.equal(fixture.column.querySelector('.myMPDinvalidServer'), null);
});

test('generic JSON token errors remain visible when no field feedback is configured', () => {
    forms.clear();
    const fixture = createModal({ "path": 'value' });

    assert.equal(highlightInvalidInput('modalTest', makeError('$.params.value', 'Invalid json value type: JSON_TOK_INVALID')), true);

    assert.equal(fixture.column.querySelector('.myMPDinvalidServer').textContent, 'translated:Invalid json value type: JSON_TOK_INVALID');
});

test('server feedback is added when no static feedback exists', () => {
    forms.clear();
    const fixture = createModal({ "path": 'name' });

    assert.equal(highlightInvalidInput('modalTest', makeError('$.params.name', 'Invalid name')), true);

    assert.equal(fixture.input.classList.contains('is-invalid'), true);
    assert.equal(fixture.column.querySelector('.myMPDinvalidServer').textContent, 'translated:Invalid name');
});

test('server feedback updates in place and clears when the field changes', () => {
    forms.clear();
    const fixture = createModal({ "path": 'limit', "staticMessage": 'Enter a valid limit' });

    highlightInvalidInput('modalTest', makeError('$.params.limit', 'First error'));
    const serverFeedback = fixture.column.querySelector('.myMPDinvalidServer');
    highlightInvalidInput('modalTest', makeError('$.params.limit', 'Updated error'));
    assert.strictEqual(fixture.column.querySelector('.myMPDinvalidServer'), serverFeedback);
    assert.equal(serverFeedback.textContent, 'translated:Updated error');

    fixture.input.dispatch('input');
    assert.equal(fixture.input.classList.contains('is-invalid'), false);
    assert.equal(fixture.column.classList.contains('is-invalid'), false);
    assert.equal(fixture.column.querySelector('.myMPDinvalidServer'), null);
    assert.equal(fixture.staticFeedback.textContent, 'Enter a valid limit');
});

test('cleanup before retry removes server feedback and invalid styling', () => {
    forms.clear();
    const fixture = createModal({ "path": 'name', "staticMessage": 'Enter a name' });
    highlightInvalidInput('modalTest', makeError('$.params.name', 'Name already exists'));

    cleanupModal(fixture.form);

    assert.equal(fixture.input.classList.contains('is-invalid'), false);
    assert.equal(fixture.column.classList.contains('is-invalid'), false);
    assert.equal(fixture.column.querySelector('.myMPDinvalidServer'), null);
    assert.equal(fixture.staticFeedback.textContent, 'Enter a name');
});

test('unmapped responses without a path use form-level error fallback', () => {
    forms.clear();
    const fixture = createModal({ "path": 'name' });
    const response = { "error": { "data": {}, "message": 'Invalid request' } };
    const alerts = [];
    context.getOpenModal = () => fixture.form;
    context.showModalAlert = obj => alerts.push(obj);

    assert.equal(highlightInvalidInput('modalTest', response), false);
    assert.equal(context.modalClose(response), false);
    assert.equal(fixture.input.classList.contains('is-invalid'), false);
    assert.deepEqual(alerts, [response]);
});

test('static feedback remains when the backend response has no message', () => {
    forms.clear();
    const fixture = createModal({ "path": 'name', "staticMessage": 'Enter a name' });

    assert.equal(highlightInvalidInput('modalTest', { "error": { "data": { "path": '$.params.name' } } }), true);

    assert.equal(fixture.staticFeedback.textContent, 'Enter a name');
    assert.equal(fixture.column.querySelector('.myMPDinvalidServer'), null);
});

test('matching static and server messages do not produce duplicate feedback', () => {
    forms.clear();
    const fixture = createModal({ "path": 'name', "staticMessage": 'translated:Name is required' });

    highlightInvalidInput('modalTest', makeError('$.params.name', 'Name is required'));

    assert.equal(fixture.input.classList.contains('is-invalid'), true);
    assert.equal(fixture.column.querySelector('.myMPDinvalidServer'), null);
});

test('nested error paths resolve only the explicitly matching field', () => {
    forms.clear();
    const fixture = createModal({ "id": 'filterLimitInput', "path": '$.params.filters.limit' });
    const otherColumn = createElement('div', { "class": ['sm:col-8'] });
    const otherInput = createElement('input', {
        "id": 'otherLimitInput',
        "data-validation-path": '$.params.other.limit'
    });
    otherColumn.appendChild(otherInput);
    fixture.form.appendChild(otherColumn);

    assert.equal(highlightInvalidInput('modalTest', makeError('$.params.filters.limit', 'Invalid limit')), true);

    assert.equal(fixture.input.classList.contains('is-invalid'), true);
    assert.equal(otherInput.classList.contains('is-invalid'), false);
});

test('duplicate field names without explicit paths remain unmapped', () => {
    forms.clear();
    const fixture = createModal({ "name": 'value' });
    const secondInput = createElement('input', { "id": 'modalTestOtherInput', "name": 'value' });
    fixture.column.appendChild(secondInput);

    assert.equal(highlightInvalidInput('modalTest', makeError('$.params.nested.value', 'Invalid value')), false);
    assert.equal(fixture.input.classList.contains('is-invalid'), false);
    assert.equal(secondInput.classList.contains('is-invalid'), false);
});

test('ambiguous explicit field mappings are not guessed from the final path segment', () => {
    forms.clear();
    const fixture = createModal({ "path": 'value' });
    const secondInput = createElement('input', {
        "id": 'modalTestOtherInput',
        "data-validation-path": 'value'
    });
    fixture.column.appendChild(secondInput);

    assert.equal(highlightInvalidInput('modalTest', makeError('$.params.nested.value', 'Invalid value')), false);
    assert.equal(fixture.input.classList.contains('is-invalid'), false);
    assert.equal(warnings.at(-1), 'Element not found for API error path: $.params.nested.value');
});

test('field names and legacy id convention remain supported as fallbacks', () => {
    forms.clear();
    const byName = createModal({ "name": 'title', "id": 'unrelatedInput' });
    assert.equal(highlightInvalidInput('modalTest', makeError('$.params.title', 'Invalid title')), true);
    assert.equal(byName.input.classList.contains('is-invalid'), true);

    forms.clear();
    const byId = createModal({ "id": 'modalTestCountInput' });
    assert.equal(highlightInvalidInput('modalTest', makeError('$.params.count', 'Invalid count')), true);
    assert.equal(byId.input.classList.contains('is-invalid'), true);
});
