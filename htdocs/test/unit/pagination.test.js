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
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/views/pagination.js'), 'utf8');
vm.runInContext(source, context, { filename: 'pagination.js' });
const calculatePagination = vm.runInContext('calculatePagination', context);

test('calculates page counts for empty, partial, exact, and unknown totals', () => {
    const cases = [
        [0, 0, 0, 20, { totalPages: 1, currentPage: 1 }],
        [15, 15, 0, 20, { totalPages: 1, currentPage: 1 }],
        [100, 20, 80, 20, { totalPages: 5, currentPage: 5 }],
        [100, 7, 40, 20, { totalPages: 3, currentPage: 3 }],
        [-1, 20, 40, 20, { totalPages: -1, currentPage: 3 }]
    ];

    for (const [total, returned, offset, limit, expected] of cases) {
        assert.deepEqual(
            { ...calculatePagination(total, returned, offset, limit) },
            expected,
            'Unexpected pagination for ' + JSON.stringify({ total, returned, offset, limit })
        );
    }
});
