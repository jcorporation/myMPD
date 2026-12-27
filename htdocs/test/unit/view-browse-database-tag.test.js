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
const calls = [];
let sortClickHandler;
let listUpdateCallback;
let listFooterCallback;
const elements = {
    btnBrowseDatabaseTagListTag: { textContent: '' },
    BrowseDatabaseTagListTagDropdown: {},
    BrowseDatabaseTagListSortDesc: {
        addEventListener(type, handler) {
            if (type === 'click') sortClickHandler = handler;
        }
    },
    BrowseDatabaseTagList: {},
    BrowseDatabaseTagListTitle: { textContent: '' },
    SearchSearchStr: { value: 'query' },
    BrowseDatabaseTagSearchStr: { value: 'tag query' },
    BrowseDatabaseAlbumListSearchStr: { value: 'album query' }
};
const context = vm.createContext({
    app: {
        current: {
            offset: 20,
            limit: 10,
            search: 'Name == "Jazz"',
            tag: 'Genre',
            view: 'BrowseDatabaseTagList',
            sort: { desc: true }
        }
    },
    settings: {
        tagListAlbum: ['Album', 'Artist'],
        webuiSettings: { clickBrowseTag: 'album' },
        viewBrowseDatabaseTagList: { mode: 'list', fields: ['Value'] }
    },
    handleSearchSimple(view) {
        calls.push(['search', view]);
    },
    initSearchSimple(view) {
        calls.push(['initSearch', view]);
    },
    setView(view) {
        calls.push(['setView', view]);
    },
    appGoto(route) {
        calls.push(['goto', route]);
    },
    getData(target, key) {
        return target.data[key];
    },
    findData(target, key) {
        return target.data[key];
    },
    gotoSearch(tag, value) {
        calls.push(['gotoSearch', tag, value]);
    },
    gotoBrowse(event) {
        calls.push(['gotoBrowse', event]);
    },
    elGetById(id) {
        return elements[id];
    },
    tn(value) {
        return value;
    },
    selectTag(...args) {
        calls.push(['selectTag', ...args]);
    },
    mirrorBtnId(...args) {
        calls.push(['mirror', ...args]);
    },
    sendAPIview(method, params, callback, isCurrent) {
        calls.push(['api', method, { ...params }, callback, isCurrent]);
    },
    setData(element, key, value) {
        element.data ??= {};
        element.data[key] = value;
    },
    getImageUri(uri) {
        return '/proxy' + uri;
    },
    myEncodeURIComponent: encodeURIComponent,
    checkResult() { return true; },
    updateList(obj, view, updateCallback, unused, footerCallback) {
        listUpdateCallback = updateCallback;
        listFooterCallback = footerCallback;
        calls.push(['updateList', view]);
    },
    addActionLinks(...args) {
        calls.push(['actionLinks', ...args]);
    },
    elCreateEmpty(tag, attributes) { return { tag, attributes }; },
    elClear() { calls.push(['clearFooter']); },
    elCreateTextTnNr(tag, attributes, phrase, count) { return { tag, attributes, phrase, count }; },
    addTblFooter(footer, node) { calls.push(['tableFooter', footer, node]); }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/views/viewBrowseDatabaseTag.js'), 'utf8');
vm.runInContext(source, context, { filename: 'viewBrowseDatabaseTag.js' });
const handleBrowseDatabaseTagList = vm.runInContext('handleBrowseDatabaseTagList', context);
const initViewBrowseDatabaseTag = vm.runInContext('initViewBrowseDatabaseTag', context);
const viewBrowseDatabaseTagListListClickHandler = vm.runInContext('viewBrowseDatabaseTagListListClickHandler', context);
const parseDatabaseTagList = vm.runInContext('parseDatabaseTagList', context);
const parseDatabaseTagListUpdate = vm.runInContext('parseDatabaseTagListUpdate', context);

test('handleBrowseDatabaseTagList requests the current tag page and filters', () => {
    calls.length = 0;
    handleBrowseDatabaseTagList();

    assert.deepEqual(calls.slice(0, 3), [
        ['search', 'BrowseDatabaseTag'],
        ['selectTag', 'BrowseDatabaseTagListTagDropdown', 'btnBrowseDatabaseTagListTagDesc', 'Genre'],
        ['mirror', 'BrowseDatabaseTagListSortDesc', true]
    ]);
    assert.deepEqual(calls[3].slice(0, 3), [
        'api',
        'MYMPD_API_DATABASE_TAG_LIST',
        { offset: 20, limit: 10, searchstr: 'Name == "Jazz"', tag: 'Genre', sortdesc: true }
    ]);
    assert.equal(calls[3][4], true);
    assert.equal(elements.btnBrowseDatabaseTagListTag.textContent, 'Genre');
});

test('initViewBrowseDatabaseTag configures sorting and resets pagination on sort changes', () => {
    calls.length = 0;
    initViewBrowseDatabaseTag();
    let prevented = false;
    let stopped = false;
    sortClickHandler({
        preventDefault() { prevented = true; },
        stopPropagation() { stopped = true; }
    });

    assert.deepEqual(calls.slice(0, 2), [
        ['initSearch', 'BrowseDatabaseTag'],
        ['setView', 'BrowseDatabaseTagList']
    ]);
    assert.equal(context.app.current.sort.desc, false);
    assert.equal(calls[2][0], 'goto');
    assert.equal(calls[2][1].offset, 0);
    assert.equal(prevented, true);
    assert.equal(stopped, true);
});

test('tag-list clicks route album tags to browse and other tags to search', () => {
    const event = {
        target: { data: { name: 'Jazz' } },
        preventDefault() {},
        stopPropagation() {}
    };
    const target = { data: { tag: 'Album' } };

    calls.length = 0;
    context.settings.webuiSettings.clickBrowseTag = 'album';
    viewBrowseDatabaseTagListListClickHandler(event, target);
    assert.equal(elements.BrowseDatabaseTagSearchStr.value, '');
    assert.equal(elements.BrowseDatabaseAlbumListSearchStr.value, '');
    assert.equal(calls[0][0], 'gotoBrowse');

    calls.length = 0;
    context.settings.webuiSettings.clickBrowseTag = 'song';
    viewBrowseDatabaseTagListListClickHandler(event, { data: { tag: 'Genre' } });
    assert.equal(elements.SearchSearchStr.value, '');
    assert.deepEqual(calls[0], ['gotoSearch', 'Genre', 'Jazz']);
});

test('parseDatabaseTagList delegates list rendering and adds row actions', () => {
    calls.length = 0;
    parseDatabaseTagList({ result: { tag: 'Genre', totalEntities: 4 } });

    assert.equal(elements.BrowseDatabaseTagListTitle.textContent, 'Genre');
    assert.deepEqual(calls[0], ['updateList', 'BrowseDatabaseTagList']);
    assert.equal(typeof listUpdateCallback, 'function');
    assert.equal(typeof listFooterCallback, 'function');
    const card = { attributes: {}, classList: { add() {} }, setAttribute(name, value) { this.attributes[name] = value; } };
    listUpdateCallback(card, { Value: 'Jazz' }, { pics: false, tag: 'Genre' });
    listFooterCallback({}, {}, { tag: 'Genre' });
    assert.equal(card.attributes.title, 'Show songs');
    assert.equal(calls.some(call => call[0] === 'actionLinks'), true);
});

test('parseDatabaseTagListUpdate adds tag metadata, thumbnail, and album navigation title', () => {
    const card = {
        attributes: {},
        classList: { added: [], add(value) { this.added.push(value); } },
        setAttribute(name, value) { this.attributes[name] = value; }
    };
    const data = { Value: 'Jazz & Blues' };

    parseDatabaseTagListUpdate(card, data, { pics: true, tag: 'Album' });

    assert.equal(data.Thumbnail, '/proxy/tagart?tag=Album&value=Jazz%20%26%20Blues');
    assert.deepEqual(card.data, { tag: 'Album', name: 'Jazz & Blues' });
    assert.equal(card.attributes.title, 'Show albums');
    assert.deepEqual(card.classList.added, ['myMPDnoContextmenu']);
});

test('parseDatabaseTagListUpdate selects song navigation for non-album tags', () => {
    const card = {
        attributes: {},
        classList: { add() {} },
        setAttribute(name, value) { this.attributes[name] = value; }
    };

    parseDatabaseTagListUpdate(card, { Value: 'Jazz' }, { pics: false, tag: 'Genre' });

    assert.equal(card.attributes.title, 'Show songs');
});
