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
const deletedCaches = [];
let cacheNames = [];
let keysCalls = 0;
const cacheStorage = {
    keys() {
        keysCalls++;
        return Promise.resolve(cacheNames);
    },
    delete(name) {
        deletedCaches.push(name);
        return Promise.resolve(true);
    }
};
const context = vm.createContext({
    subdir: '/my app',
    window: { caches: true },
    caches: cacheStorage
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/app/init.js'), 'utf8');
const startupMarker = source.lastIndexOf('\n//Start app');
assert.notEqual(startupMarker, -1, 'init.js startup marker must be present');
vm.runInContext(source.slice(0, startupMarker), context, { filename: 'init.js' });
const clearCache = vm.runInContext('clearCache', context);

test('clearCache deletes only caches for the encoded current subdirectory', async () => {
    cacheNames = [
        'myMPD-cache-%2Fmy%20app-v1',
        'myMPD-cache-%2Fmy%20app-v2',
        'myMPD-cache-root-v1',
        'myMPD-cache-%2Fother-v1',
        'unrelated-cache-v1'
    ];
    deletedCaches.length = 0;
    keysCalls = 0;

    await clearCache();

    assert.equal(keysCalls, 1);
    assert.deepEqual(deletedCaches, [
        'myMPD-cache-%2Fmy%20app-v1',
        'myMPD-cache-%2Fmy%20app-v2'
    ]);
});

test('clearCache uses a root namespace for an empty subdirectory', async () => {
    context.subdir = '';
    cacheNames = ['myMPD-cache-root-v1', 'myMPD-cache-%2Fmy%20app-v1'];
    deletedCaches.length = 0;

    await clearCache();

    assert.deepEqual(deletedCaches, ['myMPD-cache-root-v1']);
    context.subdir = '/my app';
});

test('clearCache resolves without Cache Storage support', async () => {
    context.window = {};
    keysCalls = 0;

    await clearCache();

    assert.equal(keysCalls, 0);
    context.window = { caches: true };
});
