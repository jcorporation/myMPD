"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '../../..');
const elements = new Map();
const validators = new Map();
const loggedErrors = [];
const context = vm.createContext({
    ucFirst(value) {
        return value.charAt(0).toUpperCase() + value.slice(1);
    },
    elGetById(id) {
        return elements.get(id) ?? null;
    },
    getSelectValue(element) {
        return element.selectedValue;
    },
    getData(element, key) {
        return element.data[key];
    },
    getCheckboxValue(element) {
        return element.checked;
    },
    setCheckboxValue(element, value) {
        element.checked = value;
    },
    setData(element, key, value) {
        element.data[key] = value;
    },
    tn(value) {
        return 'translated:' + value;
    },
    getFunctionByName(name) {
        return validators.get(name);
    },
    logError(message) {
        loggedErrors.push(message);
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/utils/forms.js'), 'utf8');
vm.runInContext(source, context, { filename: 'forms.js' });
const formToJson = vm.runInContext('formToJson', context);
const jsonToForm = vm.runInContext('jsonToForm', context);

/**
 * Resets state shared by the form adapter tests.
 * @returns {void}
 */
function resetFormFixtures() {
    elements.clear();
    validators.clear();
    loggedErrors.length = 0;
}

test('jsonToForm populates supported controls and skips non-form fields', () => {
    resetFormFixtures();
    const searchableSelect = { value: '', filterInput: { value: 'filter' }, data: {} };
    elements.set('modalNameInput', { value: '' });
    elements.set('modalEnabledInput', { checked: false });
    elements.set('modalCoverInput', searchableSelect);

    jsonToForm({ name: 'Favorites', enabled: true, cover: 'cover.png' }, {
        name: { form: 'modal', inputType: 'text' },
        enabled: { form: 'modal', inputType: 'checkbox' },
        cover: { form: 'modal', inputType: 'mympd-select-search' },
        ignored: { inputType: 'text' },
        noInput: { form: 'modal', inputType: 'none' }
    }, 'modal');

    assert.equal(elements.get('modalNameInput').value, 'Favorites');
    assert.equal(elements.get('modalEnabledInput').checked, true);
    assert.deepEqual(searchableSelect.data, { value: 'cover.png' });
    assert.equal(searchableSelect.value, 'translated:cover.png');
    assert.equal(searchableSelect.filterInput.value, '');
    assert.deepEqual(Array.from(loggedErrors), []);
});

test('jsonToForm reports missing controls and unsupported input types', () => {
    resetFormFixtures();
    elements.set('modalUnknownInput', { value: '' });

    jsonToForm({ unknown: 'value', missing: 'value' }, {
        unknown: { form: 'modal', inputType: 'unsupported' },
        missing: { form: 'modal', inputType: 'text' }
    }, 'modal');

    assert.deepEqual(Array.from(loggedErrors), [
        'Unhandled field type unsupported for id modalUnknownInput not found.',
        'Form field with id modalMissingInputnot found.'
    ]);
});

test('formToJson converts supported control values and skips non-input fields', () => {
    resetFormFixtures();
    elements.set('modalNameInput', { value: 'Favorites' });
    elements.set('modalLimitInput', { value: '25' });
    elements.set('modalModeInput', { selectedValue: 'random' });
    elements.set('modalEnabledInput', { checked: true });
    elements.set('modalCoverInput', { data: { value: 'cover.png' } });
    const params = {};
    const fields = {
        name: { inputType: 'text' },
        limit: { inputType: 'number', contentType: 'number' },
        mode: { inputType: 'select' },
        enabled: { inputType: 'checkbox' },
        cover: { inputType: 'mympd-select-search' },
        ignored: { inputType: 'none' }
    };

    assert.equal(formToJson('modal', params, fields), true);
    assert.deepEqual({ ...params }, {
        name: 'Favorites',
        limit: 25,
        mode: 'random',
        enabled: true,
        cover: 'cover.png'
    });
    assert.deepEqual(Array.from(loggedErrors), []);
});

test('formToJson stops and reports the first missing input', () => {
    resetFormFixtures();
    elements.set('modalNameInput', { value: 'Favorites' });
    const params = {};

    assert.equal(formToJson('modal', params, {
        name: { inputType: 'text' },
        missing: { inputType: 'text' }
    }), false);
    assert.deepEqual({ ...params }, { name: 'Favorites' });
    assert.deepEqual(Array.from(loggedErrors), ['Element not found: modalMissingInput']);
});

test('formToJson commits values after successful validation', () => {
    resetFormFixtures();
    const element = { value: 'Favorites' };
    elements.set('modalNameInput', element);
    let validatedElement;
    validators.set('validateName', (input, required) => {
        validatedElement = input;
        return required === 'required';
    });
    const params = {};

    assert.equal(formToJson('modal', params, {
        name: {
            inputType: 'text',
            validate: { cmd: 'validateName', options: ['required'] }
        }
    }), true);
    assert.strictEqual(validatedElement, element);
    assert.deepEqual({ ...params }, { name: 'Favorites' });
    assert.deepEqual(Array.from(loggedErrors), []);
});

test('formToJson invokes validators and leaves invalid values uncommitted', () => {
    resetFormFixtures();
    const element = { value: '' };
    elements.set('modalNameInput', element);
    const validatedArgs = [];
    validators.set('validateName', (...args) => {
        validatedArgs.push(args);
        return false;
    });
    const params = {};

    assert.equal(formToJson('modal', params, {
        name: {
            inputType: 'text',
            validate: { cmd: 'validateName', options: ['required'] }
        }
    }), false);
    assert.strictEqual(validatedArgs[0][0], element);
    assert.equal(validatedArgs[0][1], 'required');
    assert.deepEqual({ ...params }, {});
    assert.deepEqual(Array.from(loggedErrors), ['Validation failed for name']);
});
