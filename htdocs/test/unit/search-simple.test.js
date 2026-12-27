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
const clearedTimers = [];
let nextTimerId = 0;
const context = vm.createContext({
    userAgentData: { isAndroid: false },
    searchTimer: null,
    searchTimerTimeout: 300,
    ignoreKeys(event) {
        return event.ignore === true;
    },
    clearTimeout(timerId) {
        clearedTimers.push(timerId);
    },
    setTimeout(callback, delay) {
        const timerId = ++nextTimerId;
        timers.push({ id: timerId, callback: callback, delay: delay });
        return timerId;
    }
});
for (const filename of ['views/searchExpression.js', 'views/searchSimple.js']) {
    const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js', filename), 'utf8');
    vm.runInContext(source, context, { filename: filename });
}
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

test('Enter submits a trimmed query immediately after clearing any timer', () => {
    context.searchTimer = null;
    timers.length = 0;
    clearedTimers.length = 0;
    const input = createInput();
    const submitted = [];
    initSearchSimpleInput(input, (value) => submitted.push(value));

    input.listeners.keydown({ key: 'Enter', target: { value: '  Bowie  ' } });

    assert.deepEqual(clearedTimers, []);
    assert.deepEqual(Array.from(submitted), ['Bowie']);
});

test('keyup ignores configured keys and only submits the latest trimmed query', () => {
    context.searchTimer = null;
    timers.length = 0;
    clearedTimers.length = 0;
    const input = createInput();
    const submitted = [];
    initSearchSimpleInput(input, (value) => submitted.push(value));

    input.listeners.keyup({ ignore: true, target: { value: 'ignored' } });
    assert.deepEqual(clearedTimers, []);
    assert.equal(timers.length, 0);

    input.listeners.keyup({ ignore: false, target: { value: '  Florence  ' } });
    input.listeners.keyup({ ignore: false, target: { value: '  Florence Welch  ' } });
    assert.deepEqual(clearedTimers, [timers[0].id]);
    assert.equal(timers.length, 2);
    assert.deepEqual(timers.map(timer => timer.delay), [300, 300]);
    assert.deepEqual(Array.from(submitted), []);

    for (const timer of timers) {
        if (clearedTimers.includes(timer.id) === false) {
            timer.callback();
        }
    }
    assert.deepEqual(Array.from(submitted), ['Florence Welch']);
});

test('Android omits the unsupported keyup search listener', () => {
    context.searchTimer = null;
    context.userAgentData.isAndroid = true;
    const input = createInput();

    initSearchSimpleInput(input, () => {});

    assert.equal(typeof input.listeners.keydown, 'function');
    assert.equal(input.listeners.keyup, undefined);
    context.userAgentData.isAndroid = false;
});
