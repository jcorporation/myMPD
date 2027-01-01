"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

const context = vm.createContext({});
loadScript(context, 'views/forms/validation.js');
const validateUintEl = vm.runInContext('validateUintEl', context);
const validatePositiveUintEl = vm.runInContext('validatePositiveUintEl', context);
const validateFloatEl = vm.runInContext('validateFloatEl', context);

/**
 * Creates an input stand-in that records invalid styling.
 * @param {string} value Input value.
 * @returns {object} Input fixture.
 */
function createInput(value) {
    const classes = new Set();
    return {
        value: value,
        classes: classes,
        classList: {
            add(name) {
                classes.add(name);
            }
        },
        closest() {
            return null;
        }
    };
}

test('unsigned integer validation rejects empty, fractional, malformed, and unsafe values', () => {
    for (const value of ['0', '10', '0002']) {
        assert.equal(validateUintEl(createInput(value)), true, 'Unexpectedly rejected ' + value);
    }
    for (const value of ['', '-1', '1.5', '12px', '9007199254740992']) {
        const input = createInput(value);
        assert.equal(validateUintEl(input), false, 'Unexpectedly accepted ' + JSON.stringify(value));
        assert.equal(input.classes.has('is-invalid'), true);
    }
});

test('positive unsigned integer validation also rejects zero', () => {
    assert.equal(validatePositiveUintEl(createInput('1')), true);
    for (const value of ['', '0', '-1', '1.5', '12px']) {
        assert.equal(validatePositiveUintEl(createInput(value)), false, 'Unexpectedly accepted ' + JSON.stringify(value));
    }
});

test('positive decimal validation accepts finite numeric syntax and rejects malformed values', () => {
    for (const value of ['0.1', '1.25', '.5', '1e2']) {
        assert.equal(validateFloatEl(createInput(value)), true, 'Unexpectedly rejected ' + value);
    }
    for (const value of ['', '0', '-1', '1.2.3', '0x10', 'Infinity', '1e309']) {
        const input = createInput(value);
        assert.equal(validateFloatEl(input), false, 'Unexpectedly accepted ' + JSON.stringify(value));
        assert.equal(input.classes.has('is-invalid'), true);
    }
});
