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
const apiCalls = [];
let stateCallback;
const context = vm.createContext({
    currentState: { state: 'unknown' },
    localSettings: { partition: 'main' },
    settings: { webuiSettings: { footerPlaybackControls: 'pause' } },
    sendAPI(...args) {
        apiCalls.push(args);
    },
    getState(callback) {
        stateCallback = callback;
    },
    parseState(response) {
        context.currentState.state = response.result.state;
    },
    logDebug() {},
    logError() {}
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/ui/clickActions.js'), 'utf8');
vm.runInContext(source, context, { filename: 'clickActions.js' });
const togglePlay = vm.runInContext('togglePlay', context);
const clickPlay = vm.runInContext('clickPlay', context);
const clickSeek = vm.runInContext('clickSeek', context);

test('togglePlay maps play, pause, and stop states to their API actions', () => {
    const cases = [
        ['play', 'pause', 'MYMPD_API_PLAYER_PAUSE'],
        ['play', 'stop', 'MYMPD_API_PLAYER_STOP'],
        ['pause', 'stop', 'MYMPD_API_PLAYER_RESUME'],
        ['stop', 'pause', 'MYMPD_API_PLAYER_PLAY']
    ];

    for (const [state, footerControl, expectedMethod] of cases) {
        apiCalls.length = 0;
        context.currentState.state = state;
        context.settings.webuiSettings.footerPlaybackControls = footerControl;
        togglePlay();
        assert.deepEqual(
            apiCalls.map((call) => [call[0], { ...call[1] }, call[2], call[3]]),
            [[expectedMethod, {}, null, false]]
        );
    }
});

test('clickPlay does nothing while playing and resumes or starts otherwise', () => {
    const cases = [
        ['play', undefined],
        ['pause', 'MYMPD_API_PLAYER_RESUME'],
        ['stop', 'MYMPD_API_PLAYER_PLAY']
    ];

    for (const [state, expectedMethod] of cases) {
        apiCalls.length = 0;
        context.currentState.state = state;
        clickPlay();
        const expected = expectedMethod === undefined
            ? []
            : [[expectedMethod, {}, null, false]];
        assert.deepEqual(
            apiCalls.map((call) => [call[0], { ...call[1] }, call[2], call[3]]),
            expected
        );
    }
});

test('clickPlay refreshes an unknown state before retrying', () => {
    apiCalls.length = 0;
    context.currentState.state = 'unknown';
    stateCallback = undefined;

    clickPlay();
    assert.equal(typeof stateCallback, 'function');
    stateCallback({ result: { partition: 'main', state: 'pause' } });

    assert.equal(context.currentState.state, 'pause');
    assert.deepEqual(
        apiCalls.map((call) => [call[0], { ...call[1] }, call[2], call[3]]),
        [['MYMPD_API_PLAYER_RESUME', {}, null, false]]
    );
});

test('clickSeek sends relative and absolute seeks without changing their values', () => {
    const cases = [[-15, true], [42, false]];

    for (const [seek, relative] of cases) {
        apiCalls.length = 0;
        clickSeek(seek, relative);
        assert.deepEqual(
            apiCalls.map((call) => [call[0], { ...call[1] }, call[2], call[3]]),
            [['MYMPD_API_PLAYER_SEEK_CURRENT', { seek: seek, relative: relative }, null, false]]
        );
    }
});

test('togglePlay refreshes an unknown state and retries the action', () => {
    apiCalls.length = 0;
    context.currentState.state = 'unknown';
    stateCallback = undefined;

    togglePlay();
    assert.equal(typeof stateCallback, 'function');
    assert.deepEqual(apiCalls, []);

    stateCallback({ result: { partition: 'main', state: 'play' } });

    assert.deepEqual(
        apiCalls.map((call) => [call[0], { ...call[1] }, call[2], call[3]]),
        [['MYMPD_API_PLAYER_PAUSE', {}, null, false]]
    );
});
