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
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/browse.js'), 'utf8');
vm.runInContext(source, context, { filename: 'browse.js' });
const createRadioBrowseParams = vm.runInContext('createRadioBrowseParams', context);

test('builds radio browse API parameters from current view state', () => {
    assert.deepEqual(
        { ...createRadioBrowseParams({
            offset: 40,
            limit: 20,
            search: "(Genre == 'Jazz')",
            sort: { tag: 'Name', desc: true }
        }) },
        {
            offset: 40,
            limit: 20,
            expression: "(Genre == 'Jazz')",
            sort: 'Name',
            sortdesc: true
        }
    );
});
