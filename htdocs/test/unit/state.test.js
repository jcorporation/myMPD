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
const positionStates = [];
const createdMetadata = [];
const stateRequests = [];
const parsedStates = [];
const mediaSession = {
    playbackState: 'none',
    setPositionState(state) {
        positionStates.push(state);
    }
};
const context = vm.createContext({
    features: { featMediaSession: true, featMediaSessionSetPositionState: true },
    currentState: { state: 'play' },
    navigator: { mediaSession: mediaSession },
    window: { location: { protocol: 'https:', hostname: 'test.local', port: '' } },
    sendAPI(...args) {
        stateRequests.push(args);
    },
    subdir: '/mympd',
    MediaMetadata: function(options) {
        createdMetadata.push(options);
        this.options = options;
    },
    logDebug() {}
});
for (const filename of ['utils/utility.js', 'app/state.js']) {
    const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js', filename), 'utf8');
    vm.runInContext(source, context, { filename: filename });
}
context.parseState = (response) => parsedStates.push(response);
const mediaSessionSetState = vm.runInContext('mediaSessionSetState', context);
const mediaSessionSetMetadata = vm.runInContext('mediaSessionSetMetadata', context);
const getState = vm.runInContext('getState', context);

test('media session state updates playback and valid track position', () => {
    positionStates.length = 0;
    context.currentState.state = 'play';

    mediaSessionSetState(240, 60);

    assert.equal(mediaSession.playbackState, 'playing');
    assert.deepEqual(Array.from(positionStates, (state) => ({ ...state })), [
        { duration: 240, position: 60 }
    ]);
});

test('media session clears position when elapsed reaches stream duration', () => {
    positionStates.length = 0;
    context.currentState.state = 'pause';

    mediaSessionSetState(120, 120);

    assert.equal(mediaSession.playbackState, 'paused');
    assert.deepEqual(Array.from(positionStates, (state) => ({ ...state })), [{}]);
});

test('media session skips position updates when unsupported and exits when disabled', () => {
    positionStates.length = 0;
    context.features.featMediaSessionSetPositionState = false;
    context.currentState.state = 'stop';
    mediaSessionSetState(100, 10);
    assert.equal(mediaSession.playbackState, 'paused');
    assert.equal(positionStates.length, 0);

    context.features.featMediaSession = false;
    mediaSession.playbackState = 'unchanged';
    mediaSessionSetState(100, 10);
    assert.equal(mediaSession.playbackState, 'unchanged');
    assert.equal(positionStates.length, 0);
});

test('media session metadata joins artists and builds the artwork URI', () => {
    createdMetadata.length = 0;
    context.features.featMediaSession = true;

    mediaSessionSetMetadata('Song', ['Artist A', 'Artist B'], 'Album', 'music/album track.flac');

    assert.deepEqual(JSON.parse(JSON.stringify(createdMetadata[0])), {
        title: 'Song',
        artist: 'Artist A, Artist B',
        album: 'Album',
        artwork: [{
            src: 'https://test.local/mympd/albumart-thumb?offset=0&uri=music%2Falbum%20track.flac'
        }]
    });
    assert.deepEqual(
        JSON.parse(JSON.stringify(mediaSession.metadata.options)),
        JSON.parse(JSON.stringify(createdMetadata[0]))
    );
});

test('media session metadata is not created when the feature is disabled', () => {
    createdMetadata.length = 0;
    context.features.featMediaSession = false;

    mediaSessionSetMetadata('Song', ['Artist'], 'Album', 'music/song.flac');

    assert.equal(createdMetadata.length, 0);
});

test('getState parses only the latest response when no callback is supplied', () => {
    stateRequests.length = 0;
    parsedStates.length = 0;
    const staleResponse = { result: { state: 'stale' } };
    const currentResponse = { result: { state: 'current' } };

    getState();
    getState();
    stateRequests[0][2](staleResponse);
    assert.equal(parsedStates.length, 0);
    stateRequests[1][2](currentResponse);

    assert.deepEqual(Array.from(parsedStates), [currentResponse]);
});

test('stale getState callbacks receive current state after a revision change', () => {
    stateRequests.length = 0;
    context.currentState = { state: 'playing', queueVersion: 12 };
    const oldCallbackResponses = [];
    const currentCallbackResponses = [];
    const oldResponse = { result: { state: 'old' } };
    const currentResponse = { result: { state: 'latest' } };

    getState((response) => oldCallbackResponses.push(response));
    getState((response) => currentCallbackResponses.push(response));
    vm.runInContext('playerStateRevision++', context);
    stateRequests[0][2](oldResponse);
    stateRequests[1][2](currentResponse);

    assert.deepEqual(JSON.parse(JSON.stringify(oldCallbackResponses[0])), {
        result: { state: 'playing', queueVersion: 12 }
    });
    assert.strictEqual(currentCallbackResponses[0], currentResponse);
});
