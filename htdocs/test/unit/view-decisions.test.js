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
const context = vm.createContext({
    app: { current: { view: 'Songs' } },
    settings: { viewSongs: { fields: [] } },
    tn(phrase) {
        return phrase;
    },
    getComputedStyle(target) {
        return { direction: target.direction ?? 'ltr' };
    }
});
for (const filename of ['views/viewsTables.js', 'views/viewsList.js', 'views/viewsGrid.js']) {
    const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js', filename), 'utf8');
    vm.runInContext(source, context, { filename: filename });
}
const decisions = vm.runInContext(`({
    getHeaderName,
    getBadgeText,
    sequenceDropAfter,
    getTypeTitle,
    getGridDropSide
})`, context);

/**
 * Creates a bounding rectangle fixture for drop-position decisions.
 * @param {number} left Left coordinate.
 * @param {number} top Top coordinate.
 * @param {number} width Rectangle width.
 * @param {number} height Rectangle height.
 * @param {string} [direction] Text direction for horizontal grid layout.
 * @returns {object} Element fixture with a bounding rectangle.
 */
function createRectElement(left, top, width, height, direction) {
    return {
        direction: direction,
        getBoundingClientRect() {
            return { left: left, top: top, width: width, height: height };
        }
    };
}

test('table and grid labels map known fields and retain unknown values', () => {
    assert.equal(decisions.getHeaderName('Track'), '#');
    assert.equal(decisions.getHeaderName('Pos'), '#');
    assert.equal(decisions.getHeaderName('Thumbnail'), '');
    assert.equal(decisions.getHeaderName('Artist'), 'Artist');

    assert.equal(decisions.getTypeTitle('queue_music'), 'Smart playlist');
    assert.equal(decisions.getTypeTitle('list'), 'Playlist');
    assert.equal(decisions.getTypeTitle('folder_open'), 'Folder');
    assert.equal(decisions.getTypeTitle('music_note'), 'Song');
    assert.equal(decisions.getTypeTitle('custom-type'), 'custom-type');
});

test('getBadgeText requires a thumbnail and prefers position over track', () => {
    context.settings.viewSongs.fields = ['Thumbnail', 'Pos', 'Track'];
    assert.deepEqual(Array.from(decisions.getBadgeText({ Thumbnail: 'cover.jpg', Pos: 0, Track: 12 })), [1, 'Pos']);
    assert.deepEqual(Array.from(decisions.getBadgeText({ Pos: 0, Track: 12 })), [null, null]);

    context.settings.viewSongs.fields = ['Thumbnail', 'Track'];
    assert.deepEqual(Array.from(decisions.getBadgeText({ Thumbnail: 'cover.jpg', Track: 12 })), [12, 'Track']);

    context.settings.viewSongs.fields = ['Thumbnail'];
    assert.deepEqual(Array.from(decisions.getBadgeText({ Thumbnail: 'cover.jpg' })), [null, null]);
});

test('sequenceDropAfter uses the item midpoint and treats the midpoint as after', () => {
    const target = createRectElement(0, 10, 100, 20);

    assert.equal(decisions.sequenceDropAfter(target, { clientY: 19 }), false);
    assert.equal(decisions.sequenceDropAfter(target, { clientY: 20 }), true);
    assert.equal(decisions.sequenceDropAfter(target, { clientY: 21 }), true);
});

test('getGridDropSide uses vertical layout for wide cards', () => {
    const target = createRectElement(0, 10, 80, 40);
    const grid = createRectElement(0, 0, 100, 200);

    assert.deepEqual({ ...decisions.getGridDropSide(target, grid, { clientY: 29, clientX: 10 }) }, {
        after: false,
        vertical: true
    });
    assert.deepEqual({ ...decisions.getGridDropSide(target, grid, { clientY: 30, clientX: 10 }) }, {
        after: true,
        vertical: true
    });
});

test('getGridDropSide respects horizontal direction and the midpoint boundary', () => {
    const grid = createRectElement(0, 0, 100, 200);
    const ltrTarget = createRectElement(10, 10, 50, 40, 'ltr');
    const rtlTarget = createRectElement(10, 10, 50, 40, 'rtl');

    assert.deepEqual({ ...decisions.getGridDropSide(ltrTarget, grid, { clientX: 34, clientY: 0 }) }, {
        after: false,
        vertical: false
    });
    assert.deepEqual({ ...decisions.getGridDropSide(ltrTarget, grid, { clientX: 35, clientY: 0 }) }, {
        after: true,
        vertical: false
    });
    assert.deepEqual({ ...decisions.getGridDropSide(rtlTarget, grid, { clientX: 34, clientY: 0 }) }, {
        after: true,
        vertical: false
    });
    assert.deepEqual({ ...decisions.getGridDropSide(rtlTarget, grid, { clientX: 35, clientY: 0 }) }, {
        after: false,
        vertical: false
    });
});
