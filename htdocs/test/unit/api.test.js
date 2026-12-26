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
const context = vm.createContext({});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/api.js'), 'utf8');
vm.runInContext(source, context, { filename: 'api.js' });
const createApiRequestOptions = vm.runInContext('createApiRequestOptions', context);
const getApiResponseKind = vm.runInContext('getApiResponseKind', context);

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
