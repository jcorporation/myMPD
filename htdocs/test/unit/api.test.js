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
const viewRequests = [];
const apiEffects = {
    notifications: [],
    severityLogs: [],
    errors: [],
    toggleCount: 0
};
const context = vm.createContext({
    app: { routeGeneration: 1 },
    jsonrpcClientId: 123456,
    jsonrpcRequestId: 0,
    settings: { loglevel: 0 },
    jsonRpcError: { id: 0, error: { method: '', message: '' } },
    openRPCschema: {
        methods: [
            { name: 'MYMPD_API_QUEUE_CLEAR', summary: 'Clear the queue' },
            { name: 'MYMPD_API_STATUS', summary: 'Get status' }
        ]
    },
    myMPDready: false,
    tn(phrase) {
        return phrase;
    },
    showNotification(...args) {
        apiEffects.notifications.push(args);
    },
    logSeverity(...args) {
        apiEffects.severityLogs.push(args);
    },
    logError(...args) {
        apiEffects.errors.push(args);
    },
    logDebug() {},
    toggleUI() {
        apiEffects.toggleCount++;
    },
    isFunction(fn) {
        return typeof fn === 'function';
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/api/api.js'), 'utf8');
vm.runInContext(source, context, { filename: 'api.js' });
context.sendAPI = (...args) => viewRequests.push(args);
const createApiRequestOptions = vm.runInContext('createApiRequestOptions', context);
const getApiResponseKind = vm.runInContext('getApiResponseKind', context);
const sendAPIview = vm.runInContext('sendAPIview', context);
const checkAPIresponse = vm.runInContext('checkAPIresponse', context);
const generateJsonrpcId = vm.runInContext('generateJsonrpcId', context);
const getMethod = vm.runInContext('getMethod', context);
const setJsonRpcError = vm.runInContext('setJsonRpcError', context);

test('creates same-origin POST options and a JSON-RPC request body', () => {
    const params = { uri: 'music/album/song.flac', options: [1, 2] };
    const options = createApiRequestOptions('', 12034, 'MYMPD_API_QUEUE_APPEND_URI', params);

    assert.equal(options.method, 'POST');
    assert.equal(options.mode, 'same-origin');
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.cache, 'no-store');
    assert.equal(options.redirect, 'follow');
    assert.deepEqual({ ...options.headers }, { 'Content-Type': 'application/json' });
    assert.deepEqual(JSON.parse(options.body), {
        jsonrpc: '2.0',
        id: 12034,
        method: 'MYMPD_API_QUEUE_APPEND_URI',
        params: params
    });
});

test('adds the session header only when a token is present', () => {
    const options = createApiRequestOptions('session-token', 7, 'MYMPD_API_SESSION_VALIDATE', {});

    assert.deepEqual({ ...options.headers }, {
        'Content-Type': 'application/json',
        'X-myMPD-Session': 'session-token'
    });
    assert.deepEqual(JSON.parse(options.body), {
        jsonrpc: '2.0',
        id: 7,
        method: 'MYMPD_API_SESSION_VALIDATE',
        params: {}
    });
});

test('classifies API responses by the first recognized response field', () => {
    const cases = [
        [{ error: { message: 'failed' }, result: { message: 'ok' } }, 'error'],
        [{ result: { message: 'done', method: 'MYMPD_API_DONE' } }, 'message'],
        [{ result: { method: 'MYMPD_API_DONE' } }, 'result'],
        [{ error: { message: 42 }, result: { method: 'MYMPD_API_DONE' } }, 'result'],
        [{ error: { message: 42 } }, 'invalid'],
        [{}, 'invalid']
    ];

    for (const [response, expectedKind] of cases) {
        assert.equal(getApiResponseKind(response), expectedKind);
    }
});

test('newer same-method view requests invalidate older responses', () => {
    viewRequests.length = 0;
    context.app.routeGeneration = 10;
    const callback = () => {};
    const params = { offset: 0 };

    sendAPIview('MYMPD_TEST_VIEW_LIST', params, callback, false);
    sendAPIview('MYMPD_TEST_VIEW_LIST', { offset: 25 }, callback, true);

    assert.equal(viewRequests.length, 2);
    assert.equal(viewRequests[0][0], 'MYMPD_TEST_VIEW_LIST');
    assert.strictEqual(viewRequests[0][1], params);
    assert.strictEqual(viewRequests[0][2], callback);
    assert.equal(viewRequests[0][3], false);
    assert.equal(viewRequests[0][4](), false);
    assert.equal(viewRequests[1][4](), true);
});

test('route changes invalidate view requests while other methods stay independent', () => {
    viewRequests.length = 0;
    context.app.routeGeneration = 20;

    sendAPIview('MYMPD_TEST_VIEW_A', {}, null, false);
    sendAPIview('MYMPD_TEST_VIEW_B', {}, null, false);

    assert.equal(viewRequests[0][4](), true);
    assert.equal(viewRequests[1][4](), true);
    context.app.routeGeneration++;
    assert.equal(viewRequests[0][4](), false);
    assert.equal(viewRequests[1][4](), false);
});

test('API response adapter preserves message, error, and callback effects', () => {
    apiEffects.notifications.length = 0;
    apiEffects.severityLogs.length = 0;
    apiEffects.errors.length = 0;
    apiEffects.toggleCount = 0;
    context.myMPDready = false;
    const callbackResponses = [];
    const callback = (response) => callbackResponses.push(response);

    const ignoredMessage = { result: { message: 'ok' } };
    const visibleMessage = {
        result: { message: 'Tracks added', facility: 'queue', severity: 'info' }
    };
    checkAPIresponse(ignoredMessage, callback, false);
    checkAPIresponse(visibleMessage, callback, false);

    assert.equal(apiEffects.notifications.length, 1);
    assert.equal(apiEffects.notifications[0][0], 'Tracks added');
    assert.equal(callbackResponses.length, 2);
    assert.equal(context.myMPDready, true);

    const notReady = {
        error: { method: 'GENERAL_API_NOT_READY', message: 'Not ready' }
    };
    checkAPIresponse(notReady, callback, true);
    assert.equal(context.myMPDready, false);
    assert.equal(apiEffects.toggleCount, 1);
    assert.strictEqual(callbackResponses[2], notReady);
    assert.equal(apiEffects.severityLogs.length, 0);
});

test('invalid API response becomes the generic error only when passed to the callback', () => {
    apiEffects.errors.length = 0;
    const callbackResponses = [];

    checkAPIresponse({ unexpected: true }, (response) => callbackResponses.push(response), true);

    assert.equal(apiEffects.errors.length, 1);
    assert.equal(callbackResponses.length, 1);
    assert.strictEqual(callbackResponses[0], context.jsonRpcError);
    assert.equal(callbackResponses[0].error.method, 'MYMPD_API_UNKNOWN');
    assert.equal(callbackResponses[0].error.message, 'Invalid response');
});

test('stale API responses do not update ready state or call callbacks', () => {
    context.myMPDready = false;
    let callbackCalled = false;

    checkAPIresponse({ result: { method: 'MYMPD_API_DONE' } }, () => {
        callbackCalled = true;
    }, false, () => false);

    assert.equal(context.myMPDready, false);
    assert.equal(callbackCalled, false);
});

test('JSON-RPC request IDs retain the client ID and wrap at 999', () => {
    context.jsonrpcClientId = 123456;
    context.jsonrpcRequestId = 998;

    assert.equal(generateJsonrpcId(), 123456999);
    assert.equal(context.jsonrpcRequestId, 999);
    assert.equal(generateJsonrpcId(), 123456000);
    assert.equal(context.jsonrpcRequestId, 0);
    assert.equal(generateJsonrpcId(), 123456001);
});

test('getMethod returns the exact schema method or null when it is missing', () => {
    const expected = context.openRPCschema.methods[0];

    assert.strictEqual(getMethod('MYMPD_API_QUEUE_CLEAR'), expected);
    assert.equal(getMethod('MYMPD_API_UNKNOWN'), null);
});

test('setJsonRpcError updates the shared error object in place', () => {
    const error = context.jsonRpcError;

    setJsonRpcError(73, 'MYMPD_API_TEST', 'Test failure');

    assert.strictEqual(context.jsonRpcError, error);
    assert.equal(error.id, 73);
    assert.equal(error.error.method, 'MYMPD_API_TEST');
    assert.equal(error.error.message, 'Test failure');
});
