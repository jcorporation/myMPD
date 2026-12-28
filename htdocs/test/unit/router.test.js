"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const defaultSort = { tag: 'Title', desc: false };
const context = vm.createContext({
    app: {
        current: { view: 'Home', profile: '' },
        views: {
            Home: {
                offset: 0,
                limit: 20,
                filter: 'all',
                tag: '',
                search: '',
                sort: defaultSort
            },
            LibraryFilesystem: {
                offset: 0,
                limit: 20,
                filter: 'dir',
                tag: '',
                search: '',
                sort: defaultSort
            },
            PlaybackNowPlaying: {
                offset: 0,
                limit: 20,
                filter: '',
                tag: '',
                search: '',
                sort: defaultSort
            }
        },
        defaultViews: {
            Home: { sort: defaultSort },
            LibraryFilesystem: { sort: defaultSort },
            PlaybackNowPlaying: { sort: defaultSort }
        }
    },
    settings: { viewProfiles: [] },
    isDefined(value) {
        return value !== null && value !== undefined;
    }
});
for (const filename of ['utils/utility.js', 'app/router.js']) {
    loadScript(context, filename);
}
const encodeRouteState = vm.runInContext('encodeRouteState', context);
const decodeRouteState = vm.runInContext('decodeRouteState', context);
const normalizeRoute = vm.runInContext('normalizeRoute', context);

test('encodes persistent route fields and omits transient navigation state', () => {
    const route = {
        view: 'LibraryDatabaseAlbumList',
        profile: 'Jazz Picks',
        offset: 25,
        limit: 50,
        filter: 'Artist',
        sort: { tag: 'Album', desc: true },
        tag: ['Album', 'Artist'],
        search: "A & B's",
        scrollPos: 144,
        append: true
    };
    const encoded = encodeRouteState(route);
    const decoded = decodeRouteState('#' + encoded);

    assert.deepEqual(JSON.parse(JSON.stringify(decoded)), {
        view: 'LibraryDatabaseAlbumList',
        profile: 'Jazz Picks',
        offset: 25,
        limit: 50,
        filter: 'Artist',
        sort: { tag: 'Album', desc: true },
        tag: ['Album', 'Artist'],
        search: "A & B's"
    });
});

test('decodes route hashes and leaves absent or malformed hashes to the adapter', () => {
    assert.equal(decodeRouteState(''), undefined);
    assert.throws(() => decodeRouteState('#{'), { name: 'SyntaxError' });
    assert.throws(() => decodeRouteState('#%E0%A4%A'), { name: 'URIError' });
});

test('normalizes route defaults and numeric paging fields', () => {
    const normalized = normalizeRoute({
        view: 'Home',
        offset: '25',
        limit: '40',
        tag: ['Album'],
        search: ['Bowie']
    });

    assert.deepEqual(JSON.parse(JSON.stringify(normalized)), {
        view: 'Home',
        offset: 25,
        limit: 40,
        filter: 'all',
        tag: ['Album'],
        search: ['Bowie'],
        profile: '',
        sort: defaultSort
    });
});

test('rejects view IDs that are no longer defined', () => {
    assert.equal(normalizeRoute({ view: 'BrowseFilesystem' }), undefined);
    assert.equal(normalizeRoute({ view: 'Playback' }), undefined);
});

test('normalizes invalid route fields and rejects unknown views', () => {
    const normalized = normalizeRoute({
        view: 'Home',
        offset: -1,
        limit: '2.5',
        tag: 42,
        search: { value: 'Bowie' },
        sort: null
    });

    assert.equal(normalized.offset, 0);
    assert.equal(normalized.limit, 20);
    assert.equal(normalized.tag, '');
    assert.equal(normalized.search, '');
    assert.deepEqual(JSON.parse(JSON.stringify(normalized.sort)), defaultSort);
    assert.equal(normalizeRoute({ view: 'Unknown' }), undefined);
    assert.equal(normalizeRoute(null), undefined);
});

test('uses a valid view profile sort and resets unknown profiles', () => {
    const profileSort = { tag: 'Artist', desc: true };
    context.settings.viewProfiles = [{
        view: 'viewHome',
        name: 'Favorites',
        settings: { viewHome: { sort: profileSort } }
    }];
    const valid = normalizeRoute({ view: 'Home', profile: 'Favorites' });
    const invalid = normalizeRoute({ view: 'Home', profile: 'Missing' });
    context.settings.viewProfiles = [];

    assert.equal(valid.profile, 'Favorites');
    assert.deepEqual(JSON.parse(JSON.stringify(valid.sort)), profileSort);
    assert.equal(invalid.profile, '');
    assert.deepEqual(JSON.parse(JSON.stringify(invalid.sort)), defaultSort);
});

test('skips an already-applied route but applies changed persistent state', () => {
    const previousCurrent = context.app.current;
    const previousGeneration = context.app.routeGeneration;
    const previousAppInited = context.appInited;
    const previousApplyRoute = context.appApplyRoute;
    const current = normalizeRoute({ view: 'Home' });
    const applied = [];

    context.app.current = current;
    context.app.routeGeneration = 1;
    context.appInited = true;
    context.appApplyRoute = route => applied.push(JSON.parse(JSON.stringify(route)));

    try {
        context.appRoute({ ...current });
        assert.equal(applied.length, 0);

        context.appRoute({ ...current, search: 'Bowie' });
        assert.equal(applied.length, 1);
        assert.equal(applied[0].search, 'Bowie');
    }
    finally {
        context.app.current = previousCurrent;
        context.app.routeGeneration = previousGeneration;
        context.appInited = previousAppInited;
        context.appApplyRoute = previousApplyRoute;
    }
});
