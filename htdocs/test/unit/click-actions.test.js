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
let stateCallback;
const errors = [];
const queueCalls = [];
const context = vm.createContext({
    currentState: { state: 'unknown' },
    localSettings: { partition: 'main' },
    getState(callback) {
        stateCallback = callback;
    },
    parseState(response) {
        context.currentState.state = response.result.state;
    },
    logError(message) {
        errors.push(message);
    },
    appendQueue(type, uris) {
        queueCalls.push({ method: 'appendQueue', type: type, uris: uris });
    },
    appendPlayQueue(type, uris) {
        queueCalls.push({ method: 'appendPlayQueue', type: type, uris: uris });
    },
    insertAfterCurrentQueue(type, uris) {
        queueCalls.push({ method: 'insertAfterCurrentQueue', type: type, uris: uris });
    },
    insertPlayAfterCurrentQueue(type, uris) {
        queueCalls.push({ method: 'insertPlayAfterCurrentQueue', type: type, uris: uris });
    },
    replaceQueue(type, uris) {
        queueCalls.push({ method: 'replaceQueue', type: type, uris: uris });
    },
    replacePlayQueue(type, uris) {
        queueCalls.push({ method: 'replacePlayQueue', type: type, uris: uris });
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/clickActions.js'), 'utf8');
vm.runInContext(source, context, { filename: 'clickActions.js' });
const retryPlaybackAction = vm.runInContext('retryPlaybackAction', context);
const dispatchQueueAction = vm.runInContext('dispatchQueueAction', context);

/**
 * Sends a refreshed state to the captured playback callback.
 * @param {object} response Refreshed state response.
 * @returns {void}
 */
function triggerStateCallback(response) {
    assert.equal(typeof stateCallback, 'function');
    stateCallback(response);
}

test('dispatchQueueAction maps configured actions to queue operations', () => {
    const cases = [
        ['append', 'appendQueue'],
        ['appendPlay', 'appendPlayQueue'],
        ['insertAfterCurrent', 'insertAfterCurrentQueue'],
        ['insertPlayAfterCurrent', 'insertPlayAfterCurrentQueue'],
        ['replace', 'replaceQueue'],
        ['replacePlay', 'replacePlayQueue']
    ];
    const uris = ['album-1', 'disc-2'];

    for (const [action, method] of cases) {
        queueCalls.length = 0;
        assert.equal(dispatchQueueAction(action, 'album', uris), true);
        assert.deepEqual(queueCalls, [{ method: method, type: 'album', uris: uris }]);
    }
});

test('dispatchQueueAction rejects unknown actions without dispatching', () => {
    queueCalls.length = 0;

    assert.equal(dispatchQueueAction('unsupported', 'song', ['song.flac']), false);
    assert.deepEqual(queueCalls, []);
});

test('retries the action for recognized playback states in the current partition', () => {
    for (const state of ['play', 'pause', 'stop']) {
        let actionCalls = 0;
        retryPlaybackAction(() => actionCalls++);
        triggerStateCallback({ result: { partition: 'main', state: state } });
        assert.equal(actionCalls, 1);
        assert.equal(context.currentState.state, state);
    }
    assert.deepEqual(errors, []);
});

test('does not retry when the refreshed state belongs to another partition', () => {
    let actionCalls = 0;
    retryPlaybackAction(() => actionCalls++);
    triggerStateCallback({ result: { partition: 'other', state: 'play' } });

    assert.equal(actionCalls, 0);
    assert.equal(context.currentState.state, 'stop');
    assert.deepEqual(errors, []);
});

test('logs an unknown refreshed playback state without retrying', () => {
    let actionCalls = 0;
    retryPlaybackAction(() => actionCalls++);
    triggerStateCallback({ result: { partition: 'main', state: 'unknown' } });

    assert.equal(actionCalls, 0);
    assert.equal(context.currentState.state, 'unknown');
    assert.deepEqual(errors, ['Unknown playstate: unknown']);
});
