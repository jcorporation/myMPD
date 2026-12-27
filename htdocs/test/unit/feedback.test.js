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
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/ui/feedback.js'), 'utf8');
vm.runInContext(source, context, { filename: 'feedback.js' });
const getRatingStarStates = vm.runInContext('getRatingStarStates', context);

test('rating values fill stars at each two-point threshold', () => {
    const cases = [
        [0, [false, false, false, false, false]],
        [1.99, [false, false, false, false, false]],
        [2, [true, false, false, false, false]],
        [3.99, [true, false, false, false, false]],
        [4, [true, true, false, false, false]],
        [8, [true, true, true, true, false]],
        [10, [true, true, true, true, true]]
    ];

    for (const [rating, expected] of cases) {
        assert.deepEqual(Array.from(getRatingStarStates(rating)), expected);
    }
});
