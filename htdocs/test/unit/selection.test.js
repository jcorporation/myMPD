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
const selectedEntries = [];
const status = { textContent: '' };
const button = {
    attributes: Object.create(null),
    setAttribute(name, value) {
        this.attributes[name] = value;
    },
    removeAttribute(name) {
        delete this.attributes[name];
    }
};
const list = {
    querySelectorAll(selector) {
        assert.equal(selector, 'tbody > tr.myMPDselected');
        return selectedEntries;
    }
};
const dropdown = {
    querySelector(selector) {
        assert.equal(selector, 'small');
        return status;
    },
    querySelectorAll(selector) {
        assert.equal(selector, 'button');
        return [button];
    }
};
const context = vm.createContext({
    app: { current: { view: 'Home' } },
    settings: { viewHome: { mode: 'table' } },
    document: {
        querySelector() {
            return dropdown;
        }
    },
    elGetById() {
        return list;
    },
    getData(entry, name) {
        return entry[name];
    },
    tn(phrase) {
        return phrase;
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/ui/selection.js'), 'utf8');
vm.runInContext(source, context, { filename: 'selection.js' });
const showSelectionCount = vm.runInContext('showSelectionCount', context);

/**
 * Runs the production selection summary with a test selection.
 * @param {object[]} entries Selected entries with a type field.
 * @param {string} expectedText Expected summary label.
 * @param {boolean} isDisabled Whether selection actions should be disabled.
 * @returns {void}
 */
function assertSelectionSummary(entries, expectedText, isDisabled) {
    selectedEntries.splice(0, selectedEntries.length, ...entries);
    status.textContent = '';
    delete button.attributes.disabled;

    showSelectionCount();

    assert.equal(status.textContent, expectedText);
    assert.equal(button.attributes.disabled, isDisabled ? 'disabled' : undefined);
}

test('selection summary enables actions only for nonempty same-type selections', () => {
    assertSelectionSummary([], '0 selected', true);
    assertSelectionSummary([{ type: 'song' }], '1 selected', false);
    assertSelectionSummary([{ type: 'song' }, { type: 'song' }], '2 selected', false);
    assertSelectionSummary([{ type: 'song' }, { type: 'playlist' }], 'Invalid selection', true);
});
