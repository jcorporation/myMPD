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
const apiCalls = [];
const errors = [];
const context = vm.createContext({
    sendAPI(method, params, callback, isCurrent) {
        apiCalls.push({
            method: method,
            params: JSON.parse(JSON.stringify(params)),
            callback: callback,
            isCurrent: isCurrent
        });
    },
    createBaseSearchExpression(tag, value) {
        return tag + " == '" + value + "'";
    },
    getRadioFavoriteUris(uris) {
        return uris.map((uri) => 'radio:' + uri);
    },
    logError(message) {
        errors.push(message);
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/features/queue.js'), 'utf8');
vm.runInContext(source, context, { filename: 'queue.js' });
const queue = vm.runInContext(`({
    appendQueue,
    appendPlayQueue,
    insertAfterCurrentQueue,
    insertPlayAfterCurrentQueue,
    replaceQueue,
    replacePlayQueue,
    resumeSong
})`, context);

test('append queue routes URI, album, and playlist entities with the correct play flag', () => {
    apiCalls.length = 0;
    const callback = function() {};

    queue.appendQueue('song', ['music/song.flac'], callback);
    queue.appendPlayQueue('album', ['album-1']);
    queue.appendQueue('smartpls', ['Favorites']);

    assert.deepEqual(apiCalls, [
        {
            method: 'MYMPD_API_QUEUE_APPEND_URIS',
            params: { uris: ['music/song.flac'], play: false },
            callback: callback,
            isCurrent: true
        },
        {
            method: 'MYMPD_API_QUEUE_APPEND_ALBUMS',
            params: { albumids: ['album-1'], play: true },
            callback: undefined,
            isCurrent: true
        },
        {
            method: 'MYMPD_API_QUEUE_APPEND_PLAYLISTS',
            params: { plists: ['Favorites'], play: false },
            callback: undefined,
            isCurrent: true
        }
    ]);
});

test('append queue adapts search, search-directory, album-tag, and radio requests', () => {
    apiCalls.length = 0;

    queue.appendQueue('search', ["Genre == 'Jazz'", 'Title', true]);
    queue.appendQueue('searchdir', ['Artist', 'Miles Davis', 'Album', false]);
    queue.appendQueue('work', ['album-2', 4]);
    queue.appendQueue('webradio', ['favorite-1']);

    assert.deepEqual(apiCalls, [
        {
            method: 'MYMPD_API_QUEUE_APPEND_SEARCH',
            params: { expression: "Genre == 'Jazz'", sort: 'Title', sortdesc: true, play: false },
            callback: undefined,
            isCurrent: true
        },
        {
            method: 'MYMPD_API_QUEUE_APPEND_SEARCH',
            params: { expression: "Artist == 'Miles Davis'", sort: 'Album', sortdesc: false, play: false },
            callback: undefined,
            isCurrent: true
        },
        {
            method: 'MYMPD_API_QUEUE_APPEND_ALBUM_TAG',
            params: { albumid: 'album-2', tag: 'work', value: '4', play: false },
            callback: undefined,
            isCurrent: true
        },
        {
            method: 'MYMPD_API_QUEUE_APPEND_PLAYLISTS',
            params: { plists: ['radio:favorite-1'], play: false },
            callback: undefined,
            isCurrent: true
        }
    ]);
});

test('insert and replace queue wrappers preserve position and play options', () => {
    apiCalls.length = 0;

    queue.insertAfterCurrentQueue('song', ['a.flac']);
    queue.insertPlayAfterCurrentQueue('disc', ['album-3', 2]);
    queue.replaceQueue('search', ['Title == "Blue"', 'Date', true]);
    queue.replacePlayQueue('dir', ['/music']);

    assert.deepEqual(apiCalls, [
        {
            method: 'MYMPD_API_QUEUE_INSERT_URIS',
            params: { uris: ['a.flac'], to: 0, whence: 1, play: false },
            callback: undefined,
            isCurrent: true
        },
        {
            method: 'MYMPD_API_QUEUE_INSERT_ALBUM_TAG',
            params: { albumid: 'album-3', tag: 'disc', value: '2', to: 0, whence: 1, play: true },
            callback: undefined,
            isCurrent: true
        },
        {
            method: 'MYMPD_API_QUEUE_REPLACE_SEARCH',
            params: { expression: 'Title == "Blue"', sort: 'Date', sortdesc: true, play: false },
            callback: undefined,
            isCurrent: true
        },
        {
            method: 'MYMPD_API_QUEUE_REPLACE_URIS',
            params: { uris: ['/music'], play: true },
            callback: undefined,
            isCurrent: true
        }
    ]);
});

test('resumeSong maps resume actions to append, insert, and replace APIs', () => {
    const cases = [
        ['append', 'MYMPD_API_QUEUE_APPEND_URI_RESUME', { uri: 'song.flac' }],
        ['appendPlay', 'MYMPD_API_QUEUE_APPEND_URI_RESUME', { uri: 'song.flac' }],
        ['insert', 'MYMPD_API_QUEUE_INSERT_URI_RESUME', { uri: 'song.flac', to: 0, whence: 0 }],
        ['insertAfterCurrent', 'MYMPD_API_QUEUE_INSERT_URI_RESUME', { uri: 'song.flac', to: 0, whence: 1 }],
        ['insertPlayAfterCurrent', 'MYMPD_API_QUEUE_INSERT_URI_RESUME', { uri: 'song.flac', to: 0, whence: 1 }],
        ['replace', 'MYMPD_API_QUEUE_REPLACE_URI_RESUME', { uri: 'song.flac' }],
        ['replacePlay', 'MYMPD_API_QUEUE_REPLACE_URI_RESUME', { uri: 'song.flac' }]
    ];

    for (const [action, method, params] of cases) {
        apiCalls.length = 0;
        queue.resumeSong('song.flac', action);
        assert.deepEqual(apiCalls, [{ method: method, params: params, callback: null, isCurrent: false }]);
    }
});

test('invalid queue entity types log an error and do not send an API request', () => {
    apiCalls.length = 0;
    errors.length = 0;

    queue.appendQueue('unknown', []);

    assert.deepEqual(apiCalls, []);
    assert.deepEqual(errors, ['Invalid type: unknown']);
});
