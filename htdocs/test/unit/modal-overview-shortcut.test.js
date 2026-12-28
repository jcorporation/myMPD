"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

/**
 * Creates a minimal DOM element stub with select and checkbox behavior
 * @param {string} tag element tag
 * @param {object} attributes element attributes
 * @returns {object} element stub
 */
function createElement(tag, attributes = {}) {
    const el = {
        tag: tag,
        nodeName: tag.toUpperCase(),
        name: attributes.name ?? '',
        type: tag === 'select' ? 'select-one' : (attributes.type ?? 'text'),
        children: [],
        checked: false,
        selectedIndex: -1,
        data: {},
        _value: attributes.value ?? '',
        appendChild(child) {
            this.children.push(child);
            if (tag === 'select' && this.selectedIndex === -1) {
                this.selectedIndex = 0;
            }
        },
        get options() {
            return this.children;
        },
        get value() {
            if (tag === 'select') {
                return this.selectedIndex >= 0 ? this.children[this.selectedIndex]._value : '';
            }
            return el.type === 'checkbox' ? 'on' : el._value;
        },
        set value(value) {
            if (tag === 'select') {
                this.selectedIndex = this.children.findIndex(option => option._value === value);
            }
            else {
                el._value = value;
            }
        }
    };
    return el;
}

/**
 * Collects the input and select descendants of a node
 * @param {object} node DOM node stub
 * @returns {object[]} form fields
 */
function collectFields(node) {
    return node.children.flatMap(child => ['input', 'select'].includes(child.tag) ? [child] : collectFields(child));
}

const container = createElement('div');
container.querySelector = () => null;
let currentCmdOptions = [];
const context = vm.createContext({
    document: {
        querySelectorAll() {
            return collectFields(container);
        }
    },
    elGetById(id) {
        return id === 'modalOverviewShortcutCmdOptions' ? container : undefined;
    },
    getSelectedOptionDataId() {
        return { options: currentCmdOptions };
    },
    elClear(el) {
        el.children.length = 0;
    },
    elCreateEmpty: createElement,
    elCreateTextTn(tag, attributes) {
        return createElement(tag, attributes);
    },
    elCreateNodes(tag, attributes, children) {
        return { ...createElement(tag, attributes), children: children };
    },
    elCreateNode(tag, attributes, child) {
        return { ...createElement(tag, attributes), children: [child] };
    },
    elCreateCheckbox(checked, attributes = {}) {
        const checkbox = createElement('input', { ...attributes, type: 'checkbox' });
        checkbox.checked = checked;
        return checkbox;
    },
    getCheckboxValue(checkbox) {
        return checkbox.checked;
    },
    setData(el, key, value) {
        el.data[key] = value;
    },
    app: { views: {} },
    settings: { viewProfiles: [] }
});
loadScript(context, 'utils/utility.js');
loadScript(context, 'dialogs/modalOverviewShortcut.js');

const showOverviewShortcutCommandOptions = vm.runInContext('showOverviewShortcutCommandOptions', context);

/**
 * Renders the option fields for a command and returns the values of the rendered fields
 * @param {string[]} options option names of the command
 * @param {string[] | undefined} values values to set for the options
 * @returns {object} field name to value (checkbox fields as checked state)
 */
function renderCommand(options, values) {
    currentCmdOptions = options;
    showOverviewShortcutCommandOptions(values);
    const fields = {};
    for (const field of collectFields(container)) {
        fields[field.name] = field.type === 'checkbox'
            ? field.checked
            : field.value;
    }
    return fields;
}

test('changing the command does not copy values into fields with another name', () => {
    renderCommand(['Uri', 'newWindow'], ['https://example.org', 'true']);

    const fields = renderCommand(['Type', 'Uri'], undefined);

    assert.deepEqual(fields, { Type: '', Uri: 'https://example.org' });
});

test('changing the command to Modal selects a valid modal when the old command had no Modal', () => {
    renderCommand(['Type', 'Uri'], ['dir', '/music']);

    const fields = renderCommand(['Modal'], undefined);

    assert.equal(fields.Modal, 'modalConnection');
});

test('reselecting the command keeps the newWindow checkbox state', () => {
    renderCommand(['Uri', 'newWindow'], ['https://example.org', 'false']);
    assert.equal(renderCommand(['Uri', 'newWindow'], undefined).newWindow, false);

    renderCommand(['Uri', 'newWindow'], ['https://example.org', 'true']);
    assert.equal(renderCommand(['Uri', 'newWindow'], undefined).newWindow, true);
});
