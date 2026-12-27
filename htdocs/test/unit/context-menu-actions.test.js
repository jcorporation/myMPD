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
    app: { current: { view: 'Search' } },
    currentState: { currentSongId: 7 },
    features: { featPlaylists: true, featStickerAdv: true },
    getData(element, key) {
        return element.data[key];
    },
    setData(element, key, value) {
        element.data[key] = value;
    },
    elCreateTextTn(tagName, attributes, text) {
        return createMenuElement(tagName, attributes, text);
    },
    elCreateEmpty(tagName, attributes) {
        return createMenuElement(tagName, attributes, '');
    },
    tn(phrase) {
        return phrase;
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/ui/contextMenuActions.js'), 'utf8');
vm.runInContext(source, context, { filename: 'contextMenuActions.js' });
const addMenuItemsSongActions = vm.runInContext('addMenuItemsSongActions', context);

/**
 * Creates a menu element fixture used by the action builder.
 * @param {string} tagName Node tag name.
 * @param {object} attributes Node attributes.
 * @param {string} text Node text.
 * @returns {object} Menu node fixture.
 */
function createMenuElement(tagName, attributes, text) {
    return {
        nodeName: tagName.toUpperCase(),
        attributes: attributes,
        data: {},
        textContent: text
    };
}

/**
 * Creates a menu body that tracks appended nodes.
 * @returns {object} Menu body fixture.
 */
function createMenuBody() {
    return {
        children: [],
        appendChild(element) {
            this.children.push(element);
            return element;
        },
        get lastChild() {
            return this.children[this.children.length - 1] ?? null;
        }
    };
}

/**
 * Returns the action command names from rendered menu items.
 * @param {object} body Menu body fixture.
 * @returns {string[]} Menu action commands.
 */
function getCommands(body) {
    return body.children
        .filter(element => element.nodeName === 'A')
        .map(element => element.data.href.cmd);
}

test('song menu includes eligible playback, playlist, home, and song-detail actions', () => {
    context.app.current.view = 'Search';
    context.currentState.currentSongId = 7;
    context.features.featPlaylists = true;
    context.features.featStickerAdv = true;
    const body = createMenuBody();

    addMenuItemsSongActions({}, body, 'music/song.flac', 'song', 'Blue Train');

    assert.deepEqual(getCommands(body), [
        'appendQueue',
        'appendPlayQueue',
        'insertAfterCurrentQueue',
        'replaceQueue',
        'replacePlayQueue',
        'showAddToPlaylist',
        'addSongToHome',
        'songDetails',
        'showStickerModal',
        'setStickerPlayed',
        'resetStickerPlayed'
    ]);
    assert.equal(body.children.filter(element => element.attributes.class?.includes('menu-divider')).length, 2);
    assert.deepEqual(JSON.parse(JSON.stringify(body.children.find(element => element.data.href?.cmd === 'appendQueue').data.href)), {
        cmd: 'appendQueue',
        options: ['song', ['music/song.flac']]
    });
});

test('queue song menu omits queue mutations and offers favorite radio actions', () => {
    context.app.current.view = 'QueueCurrent';
    context.currentState.currentSongId = -1;
    context.features.featPlaylists = true;
    context.features.featStickerAdv = false;
    const dataNode = { data: { webradioType: 'favorite' } };
    const body = createMenuBody();

    addMenuItemsSongActions(dataNode, body, 'http://radio.example/stream', 'webradio', 'Example Radio');

    assert.deepEqual(getCommands(body), [
        'showAddToPlaylist',
        'addSongToHome',
        'showRadioFavoriteDetails',
        'editRadioFavorite'
    ]);
    assert.equal(body.children.some(element => element.data.href?.cmd === 'insertAfterCurrentQueue'), false);
    assert.equal(body.children.filter(element => element.attributes.class?.includes('menu-divider')).length, 1);
});
