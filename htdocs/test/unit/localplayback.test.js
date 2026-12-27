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
const context = vm.createContext({});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/features/localplayback.js'), 'utf8');
vm.runInContext(source, context, { filename: 'localplayback.js' });
const calculateLocalPlaybackVolume = vm.runInContext('calculateLocalPlaybackVolume', context);

test('adjusts local playback volume by ten percent and clamps its boundaries', () => {
    const cases = [
        [0.5, 'up', 0.6],
        [0.5, 'down', 0.4],
        ['0.25', 'up', 0.35],
        [0.95, 'up', 1],
        [0.05, 'down', 0],
        [1, 'up', 1],
        [0, 'down', 0]
    ];

    for (const [volume, direction, expected] of cases) {
        assert.equal(calculateLocalPlaybackVolume(volume, direction), expected);
    }
});
