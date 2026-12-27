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
    settings: { webuiSettings: { clickQuickPlay: 'append' } },
    getData(node, key) {
        return node.data[key];
    },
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
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/ui/clickActions.js'), 'utf8');
vm.runInContext(source, context, { filename: 'clickActions.js' });
const retryPlaybackAction = vm.runInContext('retryPlaybackAction', context);
const dispatchQueueAction = vm.runInContext('dispatchQueueAction', context);
const clickQuickPlay = vm.runInContext('clickQuickPlay', context);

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

test('clickQuickPlay maps album, disc, work, and ordinary entities to queue identifiers', () => {
    const cases = [
        ['album', { type: 'album', AlbumId: 'album-1' }, ['album-1'], false],
        ['disc', { type: 'disc', AlbumId: 'album-2', Disc: 3 }, ['album-2', 3], false],
        ['work', { type: 'work', AlbumId: 'album-3', Work: 'Concerto' }, ['album-3', 'Concerto'], true],
        ['song', { type: 'song', uri: 'music/song.flac' }, ['music/song.flac'], false]
    ];
    errors.length = 0;

    for (const [type, data, expectedUris, wrappedInRow] of cases) {
        queueCalls.length = 0;
        const dataNode = {
            data: data,
            classList: { contains() { return false; } }
        };
        const targetNode = wrappedInRow
            ? {
                classList: { contains(className) { return className === 'row'; } },
                parentNode: dataNode
            }
            : dataNode;
        const target = { parentNode: { parentNode: targetNode } };

        clickQuickPlay(target);

        assert.equal(queueCalls.length, 1);
        assert.equal(queueCalls[0].method, 'appendQueue');
        assert.equal(queueCalls[0].type, type);
        assert.deepEqual(Array.from(queueCalls[0].uris), expectedUris);
    }
    assert.deepEqual(errors, []);
});

test('clickQuickPlay reports an invalid configured queue action', () => {
    queueCalls.length = 0;
    errors.length = 0;
    context.settings.webuiSettings.clickQuickPlay = 'unsupported';
    const dataNode = {
        data: { type: 'song', uri: 'music/song.flac' },
        classList: { contains() { return false; } }
    };

    clickQuickPlay({ parentNode: { parentNode: dataNode } });

    assert.deepEqual(queueCalls, []);
    assert.deepEqual(errors, ['Invalid action: unsupported']);
    context.settings.webuiSettings.clickQuickPlay = 'append';
});

test('retries the action for recognized playback states in the current partition', () => {
    errors.length = 0;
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
    errors.length = 0;
    context.currentState.state = 'unchanged';
    let actionCalls = 0;
    retryPlaybackAction(() => actionCalls++);
    triggerStateCallback({ result: { partition: 'other', state: 'play' } });

    assert.equal(actionCalls, 0);
    assert.equal(context.currentState.state, 'unchanged');
    assert.deepEqual(errors, []);
});

test('logs an unknown refreshed playback state without retrying', () => {
    errors.length = 0;
    let actionCalls = 0;
    retryPlaybackAction(() => actionCalls++);
    triggerStateCallback({ result: { partition: 'main', state: 'unknown' } });

    assert.equal(actionCalls, 0);
    assert.equal(context.currentState.state, 'unknown');
    assert.deepEqual(errors, ['Unknown playstate: unknown']);
});
