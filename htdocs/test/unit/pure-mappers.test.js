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
    localSettings: {},
    localStorage: {
        getItem() {
            return null;
        }
    },
    navigator: { userAgent: '' },
    document: {
        querySelector() {
            return {};
        },
        querySelectorAll() {
            return [];
        }
    },
    elGetById() {
        return { parentElement: {} };
    },
    MympdBootstrap: {
        Range: { getOrCreateInstance: () => ({}) },
        Menu: { getOrCreateInstance: () => ({}) }
    },
    smallSpace: ' ',
    nDash: '–',
    tn(phrase) {
        return phrase;
    }
});
for (const filename of ['app/globalesState.js', 'utils/utility.js', 'utils/validate.js', 'features/playlists.js']) {
    const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js', filename), 'utf8');
    vm.runInContext(source, context, { filename: filename });
}
const helpers = vm.runInContext(`({
    parseString,
    filetype,
    cuesheetUri,
    cuesheetTrack,
    convertType,
    isMPDplaylist
})`, context);

test('parseString restores booleans, numbers, and strings from local storage', () => {
    const cases = [
        ['true', true],
        ['false', false],
        ['0', 0],
        ['-12.5', -12.5],
        ['not a number', 'not a number']
    ];

    for (const [input, expected] of cases) {
        assert.equal(helpers.parseString(input), expected);
    }
});

test('filetype returns stream, short extension, and translated long description', () => {
    assert.equal(helpers.filetype(undefined, true), '');
    assert.equal(helpers.filetype('https://radio.example/stream', true), 'Stream');
    assert.equal(helpers.filetype('music/track.flac', false), 'FLAC');
    assert.equal(helpers.filetype('music/track.flac', true), 'FLAC – Free Lossless Audio Codec');
    assert.equal(helpers.filetype('music/track.unknown', true), 'UNKNOWN');
});

test('cuesheet helpers separate the cue URI and track identifier only for cue tracks', () => {
    assert.equal(helpers.cuesheetUri('album/disc.cue/track003'), 'album/disc.cue');
    assert.equal(helpers.cuesheetTrack('album/disc.cue/track003'), 'track003');
    assert.equal(helpers.cuesheetUri('music/song.flac'), 'music/song.flac');
    assert.equal(helpers.cuesheetTrack('music/song.flac'), '');
});

test('convertType parses booleans and valid numbers while retaining other strings', () => {
    const cases = [
        ['true', true],
        ['false', false],
        ['42', 42],
        ['-1.25', -1.25],
        ['.5', 0.5],
        ['ordinary text', 'ordinary text'],
        ['1.2.3', '1.2.3'],
        ['.', '.']
    ];

    for (const [input, expected] of cases) {
        assert.equal(helpers.convertType(input), expected);
    }
});

test('isMPDplaylist distinguishes stored playlist names from file paths and playlist files', () => {
    assert.equal(helpers.isMPDplaylist('Favorites'), true);
    assert.equal(helpers.isMPDplaylist('x/playlist.m3u'), false);
    assert.equal(helpers.isMPDplaylist('x/playlist.pls'), false);
    assert.equal(helpers.isMPDplaylist('x/playlist.asx'), false);
    assert.equal(helpers.isMPDplaylist('x/playlist.xspf'), false);
});
