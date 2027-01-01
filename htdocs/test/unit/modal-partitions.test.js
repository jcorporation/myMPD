"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

/**
 * Creates a VM context with the globals needed by switchPartition().
 * @param {(key: string, value: string) => void} setItem localStorage.setItem replacement.
 * @returns {object} VM context with recorded calls.
 */
function createContext(setItem) {
    const calls = { alerts: [], connects: 0 };
    const context = vm.createContext({
        localSettings: { partition: 'default' },
        localStorage: { setItem: setItem },
        tn(value) {
            return value;
        },
        setTimeout(fn) {
            fn();
        },
        showModalAlert(obj) {
            calls.alerts.push(obj);
        },
        webSocketClose() {},
        webSocketConnect() {
            calls.connects++;
        },
        getSettings() {},
        parseSettings() {},
        showNotification() {},
        uiElements: { modalPartitions: { hide() {} } }
    });
    loadScript(context, 'dialogs/modalPartitions.js');
    context.calls = calls;
    return context;
}

test('switchPartition keeps the active partition when localStorage fails', () => {
    const context = createContext(() => {
        throw new Error('quota exceeded');
    });

    vm.runInContext("switchPartition('music2')", context);

    assert.equal(context.localSettings.partition, 'default');
    assert.equal(context.calls.alerts.length, 1);
    assert.equal(context.calls.connects, 0);
});

test('switchPartition sets the active partition after saving it', () => {
    const saved = [];
    const context = createContext((key, value) => {
        saved.push([key, value]);
    });

    vm.runInContext("switchPartition('music2')", context);

    assert.deepEqual(saved, [['partition', 'music2']]);
    assert.equal(context.localSettings.partition, 'music2');
    assert.equal(context.calls.alerts.length, 0);
    assert.equal(context.calls.connects, 1);
});
