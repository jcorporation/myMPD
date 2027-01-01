"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

const context = vm.createContext({
    isDefined(value) {
        return value !== undefined && value !== null;
    }
});
loadScript(context, 'views/forms/validation.js');
const validateStreamEl = vm.runInContext('validateStreamEl', context);

/**
 * Creates an input fixture inside a sm:col-8 container.
 * @param {string} value input value.
 * @returns {object} input fixture with its classes.
 */
function createStreamInput(value) {
    const classes = new Set();
    const col = {
        classList: { add(name) { classes.add(name); } },
        firstElementChild: { classList: { add(name) { classes.add(name); } } }
    };
    return {
        value: value,
        classList: { add(name) { classes.add(name); } },
        closest() {
            return col;
        },
        classes: classes
    };
}

test('validateStreamEl rejects an empty stream uri and marks the input invalid', () => {
    const el = createStreamInput('');
    assert.equal(validateStreamEl(el), false);
    assert.equal(el.classes.has('is-invalid'), true);
});

test('validateStreamEl accepts a stream uri', () => {
    const el = createStreamInput('http://example.com/stream.mp3');
    assert.equal(validateStreamEl(el), true);
    assert.equal(el.classes.has('is-invalid'), false);
});
