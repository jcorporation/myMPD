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
const timers = [];
let clearTimerCount = 0;
const context = vm.createContext({
    userAgentData: { isAndroid: false },
    searchTimer: null,
    searchTimerTimeout: 300,
    ignoreKeys(event) {
        return event.ignore === true;
    },
    clearSearchTimer() {
        clearTimerCount++;
    },
    setTimeout(callback, delay) {
        timers.push({ callback: callback, delay: delay });
        return timers.length;
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/searchSimple.js'), 'utf8');
vm.runInContext(source, context, { filename: 'searchSimple.js' });
const initSearchSimpleInput = vm.runInContext('initSearchSimpleInput', context);

/**
 * Creates an input stand-in that records listeners.
 * @returns {object} Input stand-in.
 */
function createInput() {
    const listeners = {};
    return {
        listeners: listeners,
        addEventListener(type, callback) {
            listeners[type] = callback;
        }
    };
}

test('Enter submits a trimmed query immediately after clearing the timer', () => {
    clearTimerCount = 0;
    const input = createInput();
    const submitted = [];
    initSearchSimpleInput(input, (value) => submitted.push(value));

    input.listeners.keydown({ key: 'Enter', target: { value: '  Bowie  ' } });

    assert.equal(clearTimerCount, 1);
    assert.deepEqual(Array.from(submitted), ['Bowie']);
});

test('keyup ignores configured keys and debounces trimmed queries', () => {
    clearTimerCount = 0;
    timers.length = 0;
    const input = createInput();
    const submitted = [];
    initSearchSimpleInput(input, (value) => submitted.push(value));

    input.listeners.keyup({ ignore: true, target: { value: 'ignored' } });
    assert.equal(clearTimerCount, 0);
    assert.equal(timers.length, 0);

    input.listeners.keyup({ ignore: false, target: { value: '  Florence  ' } });
    assert.equal(clearTimerCount, 1);
    assert.equal(timers.length, 1);
    assert.equal(timers[0].delay, 300);
    assert.deepEqual(Array.from(submitted), []);

    timers[0].callback();
    assert.deepEqual(Array.from(submitted), ['Florence']);
});

test('Android omits the unsupported keyup search listener', () => {
    context.userAgentData.isAndroid = true;
    const input = createInput();

    initSearchSimpleInput(input, () => {});

    assert.equal(typeof input.listeners.keydown, 'function');
    assert.equal(input.listeners.keyup, undefined);
    context.userAgentData.isAndroid = false;
});
