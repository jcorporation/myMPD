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
const context = vm.createContext({
    ucFirst(value) {
        return value.charAt(0).toUpperCase() + value.slice(1);
    },
    elGetById(id) {
        return elements.get(id) ?? null;
    },
    elClear(element) {
        element.children.length = 0;
    },
    elCreateEmpty(tagName, attributes) {
        return createElement(tagName, attributes);
    },
    elCreateTextTn(tagName, attributes, text) {
        const element = createElement(tagName, attributes);
        element.textContent = text;
        return element;
    },
    elCreateNode(tagName, attributes, child) {
        const element = createElement(tagName, attributes);
        element.appendChild(child);
        return element;
    },
    elCreateNodes(tagName, attributes, children) {
        const element = createElement(tagName, attributes);
        for (const child of children) {
            element.appendChild(child);
        }
        return element;
    },
    concatArrays(first, second) {
        return first.concat(second ?? []);
    },
    setData(element, key, value) {
        element.data[key] = value;
    },
    tn(phrase) {
        return phrase;
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/utils/forms.js'), 'utf8');
vm.runInContext(source, context, { filename: 'forms.js' });
const createForm = vm.runInContext('createForm', context);

/**
 * Creates a minimal form node with the properties used by createForm.
 * @param {string} tagName Node tag name.
 * @param {object} attributes Node attributes.
 * @returns {object} Form node fixture.
 */
function createElement(tagName, attributes) {
    const element = {
        tagName: tagName,
        attributes: { ...attributes },
        children: [],
        data: {},
        classes: Array.isArray(attributes.class) ? [...attributes.class] : [],
        listeners: {},
        textContent: '',
        classList: {
            add(...names) {
                element.classes.push(...names);
            }
        },
        appendChild(child) {
            this.children.push(child);
            child.parentNode = this;
            return child;
        },
        setAttribute(name, value) {
            this.attributes[name] = value;
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        }
    };
    for (const [name, value] of Object.entries(attributes)) {
        if (name !== 'class') {
            element[name] = value;
        }
    }
    return element;
}

/**
 * Finds a descendant node by its id.
 * @param {object} node Root node to search.
 * @param {string} id Id to find.
 * @returns {object | undefined} Matching descendant.
 */
function findById(node, id) {
    if (node.id === id) {
        return node;
    }
    for (const child of node.children) {
        const match = findById(child, id);
        if (match !== undefined) {
            return match;
        }
    }
    return undefined;
}

test('createForm orders fields, builds select options, and skips non-form controls', () => {
    elements.clear();
    const container = createElement('div', {});
    container.appendChild(createElement('p', {}));
    elements.set('general', container);
    const forms = {};

    createForm({
        mode: {
            form: 'general',
            inputType: 'select',
            sort: 2,
            title: 'Playback mode',
            validValues: ['normal', 'random'],
            class: ['custom-select']
        },
        name: {
            form: 'general',
            inputType: 'text',
            sort: 1,
            title: 'Name',
            defaultValue: 'Enter a name',
            help: 'Name shown to users'
        },
        quality: {
            form: 'general',
            inputType: 'select',
            sort: 3,
            title: 'Quality',
            validValues: { lossless: 'Lossless', lossy: 'Lossy' }
        },
        ignored: {
            form: 'general',
            inputType: 'none',
            sort: 4,
            title: 'Ignored'
        },
        unbound: {
            inputType: 'text',
            sort: 5,
            title: 'Not rendered'
        }
    }, 'test', forms);

    assert.strictEqual(forms.general, container);
    assert.equal(container.children.length, 3);
    const select = findById(container, 'testModeInput');
    assert.equal(select.tagName, 'select');
    assert.deepEqual(select.children.map(option => [option.value, option.textContent]), [
        ['normal', 'normal'],
        ['random', 'random']
    ]);
    assert.equal(findById(container, 'testNameInput').tagName, 'input');
    assert.equal(findById(container, 'testNameInput').placeholder, 'Enter a name');
    assert.deepEqual(findById(container, 'testQualityInput').children.map(option => [option.value, option.textContent]), [
        ['lossless', 'Lossless'],
        ['lossy', 'Lossy']
    ]);
    assert.equal(findById(container, 'testIgnoredInput'), undefined);
    assert.deepEqual(container.children.map(row => row.children[0].textContent), [
        'Name',
        'Playback mode',
        'Quality'
    ]);
});
