"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const messages = [];
const modal = { open: false };
let timestamp = 100;
let messagesRefreshes = 0;
const context = vm.createContext({
    messages: messages,
    messagesMax: 3,
    getTimestamp() {
        return timestamp++;
    },
    elGetById(id) {
        return id === 'modalNotifications' ? modal : null;
    },
    showMessages() {
        messagesRefreshes++;
    }
});
loadScript(context, 'views/notifications.js');
const logNotification = vm.runInContext('logNotification', context);

test('logNotification coalesces adjacent duplicate messages and refreshes their timestamp', () => {
    messages.length = 0;
    timestamp = 100;
    modal.open = false;
    messagesRefreshes = 0;

    logNotification('Queue updated', 'queue', 6);
    logNotification('Queue updated', 'queue', 6);

    assert.equal(messages.length, 1);
    assert.deepEqual({ ...messages[0] }, {
        message: 'Queue updated',
        facility: 'queue',
        severity: 6,
        occurrence: 2,
        timestamp: 101
    });
});

test('logNotification only coalesces consecutive duplicate messages', () => {
    messages.length = 0;
    timestamp = 200;

    logNotification('same', 'general', 5);
    logNotification('different', 'general', 5);
    logNotification('same', 'general', 5);

    assert.deepEqual(messages.map((entry) => ({ ...entry })), [
        { message: 'same', facility: 'general', severity: 5, occurrence: 1, timestamp: 200 },
        { message: 'different', facility: 'general', severity: 5, occurrence: 1, timestamp: 201 },
        { message: 'same', facility: 'general', severity: 5, occurrence: 1, timestamp: 202 }
    ]);
});

test('logNotification keeps the message buffer at its configured maximum', () => {
    messages.length = 0;
    timestamp = 300;
    context.messagesMax = 3;

    for (const message of ['one', 'two', 'three', 'four']) {
        logNotification(message, 'general', 5);
    }

    assert.equal(messages.length, 3);
    assert.deepEqual(messages.map((entry) => entry.message), ['two', 'three', 'four']);
});

test('logNotification refreshes the open notification modal only while open', () => {
    messages.length = 0;
    messagesRefreshes = 0;
    modal.open = true;

    logNotification('First message', 'general', 5);
    assert.equal(messagesRefreshes, 1);

    modal.open = false;
    logNotification('Second message', 'general', 5);
    assert.equal(messagesRefreshes, 1);
});

test('showNotification disables web notifications after a constructor failure and still shows the page toast', () => {
    let pageToasts = 0;
    const warnings = [];
    const alertBox = {
        prepend() {
            pageToasts++;
        }
    };
    const notificationContext = vm.createContext({
        appInited: true,
        settings: {
            webuiSettings: {
                notifyWeb: true,
                notifyPage: true,
                notificationGeneral: true
            }
        },
        messages: [],
        messagesMax: 3,
        getTimestamp() {
            return 1;
        },
        severityNames: ['emerg', 'alert', 'crit', 'error', 'warn', 'notice', 'info', 'debug'],
        severities: {
            info: { severity: 6, delay: 1000, bgclass: 'theme-info', icon: 'info' }
        },
        Notification: class {
            constructor() {
                throw new Error('Notification permission denied');
            }
        },
        logNotification() {},
        logWarn(message, error) {
            warnings.push([message, error]);
        },
        elCreateNodes() {
            return { addEventListener() {} };
        },
        elCreateText() {
            return {};
        },
        elCreateIcon() {
            return {};
        },
        elGetById(id) {
            if (id === 'alertBox') {
                return alertBox;
            }
            return id === 'modalNotifications' ? { open: false } : null;
        },
        MympdBootstrap: {
            Toast: class {
                show() {}
            }
        },
        tn(phrase) {
            return phrase;
        }
    });
    loadScript(notificationContext, 'views/notifications.js');
    const showNotification = vm.runInContext('showNotification', notificationContext);

    showNotification('A message', 'general', 'info');

    assert.equal(notificationContext.settings.webuiSettings.notifyWeb, false);
    assert.equal(pageToasts, 1);
    assert.equal(warnings.length, 1);
});
