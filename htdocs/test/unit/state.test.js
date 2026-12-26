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
    logDebug() {}
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/state.js'), 'utf8');
vm.runInContext(source, context, { filename: 'state.js' });
const mediaSessionSetState = vm.runInContext('mediaSessionSetState', context);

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
