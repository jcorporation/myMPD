"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

/**
 * Creates a fake title element that records textContent writes.
 * @returns {object} fake element
 */
function createTitleElement() {
    const attributes = {"data-phrase": "Last added albums"};
    const element = {
        writes: 0,
        _text: '',
        getAttribute(name) {
            return attributes[name] ?? null;
        },
        set textContent(value) {
            this.writes++;
            this._text = value;
        },
        get textContent() {
            return this._text;
        }
    };
    return element;
}

/**
 * Creates a VM context with a fake widget card and the library overview definitions loaded.
 * @param {object} features feature flags
 * @returns {object} VM context
 */
function createLibraryAlbumsContext(features) {
    const title = createTitleElement();
    const card = {
        isConnected: true,
        querySelector(selector) {
            return selector === '[data-href]' ? title : null;
        }
    };
    const sortRequests = [];
    const context = vm.createContext({
        features,
        settings: {},
        tagAlbumArtist: 'AlbumArtist',
        tn(phrase) {
            return phrase;
        },
        sendAPI(_method, params) {
            sortRequests.push(params.sort);
        },
        registerOverviewWidgetType() {},
        overviewPages: new Map([
            ['LibraryOverview', {defaults: []}],
            ['PlaybackOverview', {defaults: []}]
        ]),
        createOverviewWidgetItem() {
            return {};
        }
    });
    loadScript(context, 'views/screens/overview/widgetDefinitions.js');
    context.card = card;
    context.title = title;
    context.sortRequests = sortRequests;
    return context;
}

test('library recent albums widget keeps its phrase-bound title on mount and refresh', () => {
    const subscriptions = {
        subscribed: [],
        subscribe(event, callback) {
            this.subscribed.push([event, callback]);
        }
    };
    const context = createLibraryAlbumsContext({featAdvAlbum: true, featDbAdded: false});
    context.item = {type: 'builtin.library.recent-albums'};
    context.subscriptions = subscriptions;

    vm.runInContext('mountLibraryOverviewWidget(card, item, subscriptions)', context);
    vm.runInContext('refreshLibraryOverviewWidget(card, item)', context);
    vm.runInContext('refreshLibraryOverviewAlbums(card)', context);

    assert.equal(context.title.writes, 0);
    assert.equal(context.title.getAttribute('data-phrase'), 'Last added albums');
    assert.deepEqual(context.sortRequests, ['Last-Modified', 'Last-Modified', 'Last-Modified']);
});

test('library recent albums widget does not change its title for the added sort', () => {
    const context = createLibraryAlbumsContext({featAdvAlbum: true, featDbAdded: true});

    vm.runInContext('refreshLibraryOverviewAlbums(card)', context);

    assert.equal(context.title.writes, 0);
    assert.deepEqual(context.sortRequests, ['Added']);
});
