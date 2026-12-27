"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const navigationCalls = [];
const errors = [];
const searchInput = { value: 'previous search' };
const context = vm.createContext({
    elGetById(id) {
        return id === 'LibrarySearchSearchStr' ? searchInput : null;
    },
    gotoFilesystem(uri, type) {
        navigationCalls.push({ type: 'filesystem', uri: uri, browseType: type });
    },
    gotoAlbum(albumId) {
        navigationCalls.push({ type: 'album', albumId: albumId });
    },
    gotoPlaylist(uri) {
        navigationCalls.push({ type: 'playlist', uri: uri });
    },
    appGoto(route) {
        navigationCalls.push({ ...route, sort: { ...route.sort } });
    },
    logError(message) {
        errors.push(message);
    }
});
loadScript(context, 'features/home.js');
const homeIconGoto = vm.runInContext('homeIconGoto', context);

test('home icon routes dispatch directories, albums, and playlists', () => {
    navigationCalls.length = 0;

    homeIconGoto('dir', ['/music/Jazz']);
    homeIconGoto('album', ['album-42']);
    homeIconGoto('plist', ['Favorites']);
    homeIconGoto('smartpls', ['Recently played']);

    assert.deepEqual(navigationCalls, [
        { type: 'filesystem', uri: '/music/Jazz', browseType: 'dir' },
        { type: 'album', albumId: 'album-42' },
        { type: 'playlist', uri: 'Favorites' },
        { type: 'playlist', uri: 'Recently played' }
    ]);
});

test('home search shortcut clears the form and restores query and sort state', () => {
    navigationCalls.length = 0;
    searchInput.value = 'previous search';

    homeIconGoto('search', ['artist:"The Example"', 'Artist', true]);

    assert.equal(searchInput.value, '');
    assert.deepEqual(navigationCalls, [{
        view: 'LibrarySearch',
        offset: 0,
        filter: 'any',
        sort: { tag: 'Artist', desc: true },
        tag: '',
        search: 'artist:"The Example"'
    }]);
});

test('home icon route reports unsupported shortcut types', () => {
    errors.length = 0;

    homeIconGoto('unknown', []);

    assert.deepEqual(errors, ['Invalid type: unknown']);
});
