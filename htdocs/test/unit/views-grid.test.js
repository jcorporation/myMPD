"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

const cards = [{id: 'old-card'}];
const grid = {
    children: cards,
    cleared: false
};
const calls = [];
const context = vm.createContext({
    elGetById(id) {
        assert.equal(id, 'LibrarySearchList');
        return grid;
    },
    elClear(element) {
        element.children.length = 0;
        element.cleared = true;
    },
    unsetUpdateView(element) {
        calls.push(['unsetUpdateView', element]);
    },
    setPagination(total, returned) {
        calls.push(['setPagination', total, returned]);
    },
    setScrollViewHeight(element) {
        calls.push(['setScrollViewHeight', element]);
    }
});
loadScript(context, 'views/viewsGrid.js');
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
