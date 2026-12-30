"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

const calls = [];
const grid = {
    children: [],
    cleared: false,
    append(element) {
        this.children.push(element);
    },
    getAttribute() {
        return 'list';
    },
    querySelectorAll() {
        return this.children;
    }
};
/**
 * Creates a minimal DOM element stub for grid rendering tests.
 * @param {string} tag element tag name
 * @param {object} attributes element attributes
 * @param {...object} children child nodes
 * @returns {object} element stub
 */
function createElement(tag, attributes, ...children) {
    return {
        tag: tag,
        attributes: attributes,
        children: children.filter(child => child !== undefined),
        appendChild(child) {
            this.children.push(child);
        },
        cloneNode() {
            return createElement(tag, attributes);
        }
    };
}
const context = vm.createContext({
    app: {current: {view: 'PlaybackQueueCurrent', scrollPos: 0}},
    features: {featPagination: true},
    settings: {
        viewLibrarySearch: {fields: ['Thumbnail']},
        viewPlaybackQueueCurrent: {fields: []},
        webuiSettings: {gridSize: 100}
    },
    elGetById(id) {
        assert.equal(id, 'LibrarySearchList');
        return grid;
    },
    elClear(element) {
        element.children.length = 0;
        element.cleared = true;
    },
    elCreateEmpty: createElement,
    elCreateNode: createElement,
    isFunction(value) {
        return typeof value === 'function';
    },
    setEntryData() {},
    addActionLinks() {},
    unsetUpdateView(element) {
        calls.push(['unsetUpdateView', element]);
    },
    setPagination(total, returned) {
        calls.push(['setPagination', total, returned]);
    },
    setScrollViewHeight(element) {
        calls.push(['setScrollViewHeight', element]);
    },
    restoreScrollPos() {}
});
loadScript(context, 'views/rendering/grid.js');
const updateGrid = vm.runInContext('updateGrid', context);

test('empty grid responses clear stale cards and reset view state', () => {
    grid.children.splice(0, grid.children.length, {id: 'old-card'});
    grid.cleared = false;
    calls.length = 0;

    updateGrid({result: {returnedEntities: 0, totalEntities: 0}}, 'LibrarySearch');

    assert.deepEqual(grid.children, []);
    assert.equal(grid.cleared, true);
    assert.deepEqual(calls.map(call => call[0]), [
        'unsetUpdateView',
        'setPagination',
        'setScrollViewHeight'
    ]);
    assert.deepEqual(calls[1].slice(1), [0, 0]);
});

test('grid thumbnails use the requested list settings, not the active view', () => {
    grid.children.length = 0;

    updateGrid({
        result: {
            returnedEntities: 1,
            totalEntities: 1,
            offset: 0,
            data: [{Thumbnail: '/cover.png'}]
        }
    }, 'LibrarySearch', undefined, body => body.appendChild({tag: 'body-content'}), () => {});

    const card = grid.children[0].children[0];
    assert.equal(card.children[0].tag, 'div');
    assert.equal(card.children[0].children[0].tag, 'img');
    assert.equal(card.children[0].children[0].attributes.src, '/cover.png');
});
