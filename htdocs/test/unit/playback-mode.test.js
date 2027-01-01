"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const apiCalls = [];
const notifications = [];
const errors = [];
const context = vm.createContext({
    settings: {
        partition: { random: false, repeat: false, consume: '0', single: '0' }
    },
    features: { featConsumeOneshot: false },
    sendAPI(method, params, callback, isCurrent) {
        apiCalls.push({
            method: method,
            params: JSON.parse(JSON.stringify(params)),
            callback: callback,
            isCurrent: isCurrent
        });
    },
    showNotification(...args) {
        notifications.push(args);
    },
    tn(phrase) {
        return 'translated:' + phrase;
    },
    logError(message) {
        errors.push(message);
    }
});
loadScript(context, 'dialogs/modalPlayback.js');
const togglePlaymode = vm.runInContext('togglePlaymode', context);

test('togglePlaymode toggles random and repeat boolean values', () => {
    const cases = [
        ['random', false, true, 'Enable random'],
        ['random', true, false, 'Disable random'],
        ['repeat', false, true, 'Enable repeat'],
        ['repeat', true, false, 'Disable repeat']
    ];

    for (const [option, current, next, title] of cases) {
        apiCalls.length = 0;
        notifications.length = 0;
        context.settings.partition[option] = current;

        togglePlaymode(option);

        assert.equal(apiCalls.length, 1);
        assert.equal(typeof apiCalls[0].callback, 'function');
        assert.deepEqual({ ...apiCalls[0], callback: null }, {
            method: 'MYMPD_API_PLAYER_OPTIONS_SET',
            params: { [option]: next },
            callback: null,
            isCurrent: false
        });
        assert.deepEqual(notifications, []);
        apiCalls[0].callback();
        assert.deepEqual(notifications, [['translated:' + title, 'queue', 'info']]);
    }
});

test('togglePlaymode follows consume and single mode transitions', () => {
    const cases = [
        ['consume', '0', true, 'oneshot', 'Enable consume oneshot'],
        ['consume', '0', false, '1', 'Enable consume mode'],
        ['consume', 'oneshot', false, '1', 'Enable consume mode'],
        ['consume', '1', false, '0', 'Disable consume mode'],
        ['single', '0', false, 'oneshot', 'Enable single oneshot'],
        ['single', 'oneshot', false, '1', 'Enable single mode'],
        ['single', '1', false, '0', 'Disable single mode']
    ];

    for (const [option, current, oneshotFeature, next, title] of cases) {
        apiCalls.length = 0;
        notifications.length = 0;
        context.settings.partition[option] = current;
        context.features.featConsumeOneshot = oneshotFeature;

        togglePlaymode(option);

        assert.equal(apiCalls.length, 1);
        assert.equal(typeof apiCalls[0].callback, 'function');
        assert.deepEqual({ ...apiCalls[0], callback: null }, {
            method: 'MYMPD_API_PLAYER_OPTIONS_SET',
            params: { [option]: next },
            callback: null,
            isCurrent: false
        });
        assert.deepEqual(notifications, []);
        apiCalls[0].callback();
        assert.deepEqual(notifications, [['translated:' + title, 'queue', 'info']]);
    }
    assert.deepEqual(errors, []);
});

test('togglePlaymode sends no request for an unexpected consume state', () => {
    apiCalls.length = 0;
    notifications.length = 0;
    context.settings.partition.consume = 'unknown';

    togglePlaymode('consume');

    assert.deepEqual(apiCalls, []);
    assert.deepEqual(notifications, []);
});
