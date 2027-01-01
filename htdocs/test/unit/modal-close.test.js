"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

const alerts = [];
const context = vm.createContext({
    document: {
        querySelector() {
            return null;
        }
    },
    showModalAlert(obj) {
        alerts.push(obj);
    },
    highlightInvalidInput() {
        return false;
    },
    btnWaiting() {},
    uiElements: {}
});
loadScript(context, 'dialogs/modal.js');
const modalClose = vm.runInContext('modalClose', context);

test('modalClose does not throw when no modal is open and the response is successful', () => {
    alerts.length = 0;
    assert.equal(modalClose({ result: {} }), true);
    assert.equal(alerts.length, 0);
});

test('modalClose returns false without an in-dialog alert when no modal is open and the response is an error', () => {
    alerts.length = 0;
    assert.equal(modalClose({ error: { message: 'Failed', data: {} } }), false);
    assert.equal(alerts.length, 0);
});
