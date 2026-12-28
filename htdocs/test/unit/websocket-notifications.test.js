"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

/**
 * Creates a test context containing the production websocket dispatcher.
 * @returns {object} dispatcher functions and captured logs
 */
function createDispatcher() {
    const debugLogs = [];
    const errors = [];
    const context = vm.createContext({
        logDebug(message) {
            debugLogs.push(message);
        },
        logError(...args) {
            errors.push(args);
        }
    });
    loadScript(context, 'api/websocket.js');
    return {
        debugLogs: debugLogs,
        errors: errors,
        register: vm.runInContext('registerWebsocketNotification', context),
        getMethods: vm.runInContext('getWebsocketNotificationMethods', context),
        dispatch: vm.runInContext('dispatchWebsocketNotification', context)
    };
}

test('player state handlers route queue notifications and parse state notifications', () => {
    const calls = [];
    const context = vm.createContext({
        app: { current: { view: 'PlaybackQueueCurrent' } },
        currentState: { currentSongId: 1, songPos: 0, queueVersion: 4 },
        logDebug() {},
        logError() {},
        handlePlaybackQueueCurrent() {
            calls.push('refresh-current-queue');
        },
        refreshPlaybackOverviewQueue() {
            calls.push('refresh-overview-queue');
        }
    });
    loadScript(context, 'api/websocket.js');
    loadScript(context, 'app/state.js');
    context.parseState = function(obj) {
        calls.push(['parse', obj.result]);
        context.currentState = obj.result;
    };
    vm.runInContext('initStateWebsocketNotifications()', context);

    const queueNotification = {
        method: 'update_queue',
        params: { currentSongId: 2, songPos: 1, queueVersion: 5 }
    };
    const queueParams = queueNotification.params;
    vm.runInContext('dispatchWebsocketNotification', context)(queueNotification);
    assert.deepEqual(calls, [
        'refresh-current-queue',
        ['parse', queueParams]
    ]);
    assert.equal(queueNotification.params, undefined);
    assert.deepEqual({ ...context.currentState }, { currentSongId: 2, songPos: 1, queueVersion: 5 });

    context.app.current.view = 'PlaybackOverview';
    calls.length = 0;
    vm.runInContext('dispatchWebsocketNotification', context)({
        method: 'update_state',
        params: { currentSongId: 3, songPos: 2, queueVersion: 5 }
    });
    assert.deepEqual(calls, [
        ['parse', { currentSongId: 3, songPos: 2, queueVersion: 5 }]
    ]);
    assert.deepEqual({ ...context.currentState }, { currentSongId: 3, songPos: 2, queueVersion: 5 });
});

test('dispatches a notification to every subscriber for its method', () => {
    const dispatcher = createDispatcher();
    const received = [];
    const notification = { method: 'update_state', params: { state: 'play' } };
    dispatcher.register('update_state', obj => received.push(['first', obj]));
    dispatcher.register('update_state', obj => received.push(['second', obj]));
    dispatcher.register('update_queue', obj => received.push(['other', obj]));

    dispatcher.dispatch(notification);

    assert.equal(received.length, 2);
    assert.deepEqual(received.map(item => item[0]), ['first', 'second']);
    assert.strictEqual(received[0][1], notification);
    assert.strictEqual(received[1][1], notification);
    assert.deepEqual(dispatcher.debugLogs, []);
});

test('lists registered notification methods in stable order', () => {
    const dispatcher = createDispatcher();
    dispatcher.register('update_queue', () => {});
    dispatcher.register('update_state', () => {});

    assert.deepEqual([...dispatcher.getMethods()], ['update_queue', 'update_state']);
});

test('unsubscribe is idempotent and cannot remove a later registration', () => {
    const dispatcher = createDispatcher();
    const received = [];
    const unsubscribe = dispatcher.register('update_home', () => received.push('removed'));

    unsubscribe();
    dispatcher.register('update_home', () => received.push('kept'));
    unsubscribe();
    dispatcher.dispatch({ method: 'update_home' });

    assert.deepEqual(received, ['kept']);
});

test('logs unknown notifications when no module has subscribed', () => {
    const dispatcher = createDispatcher();

    dispatcher.dispatch({ method: 'update_unhandled' });

    assert.deepEqual(dispatcher.debugLogs, ['Unknown websocket notification: update_unhandled']);
});

test('logs a failing handler and continues dispatching to other subscribers', () => {
    const dispatcher = createDispatcher();
    const received = [];
    const error = new Error('handler failed');
    dispatcher.register('update_state', () => {
        throw error;
    });
    dispatcher.register('update_state', () => received.push('continued'));

    dispatcher.dispatch({ method: 'update_state' });

    assert.deepEqual(received, ['continued']);
    assert.equal(dispatcher.errors.length, 1);
    assert.equal(dispatcher.errors[0][0], 'Error handling websocket notification: update_state');
    assert.strictEqual(dispatcher.errors[0][1], error);
});
