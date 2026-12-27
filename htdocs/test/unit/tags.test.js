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
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/features/tags.js'), 'utf8');
vm.runInContext(source, context, { filename: 'tags.js' });
const tagHelpers = vm.runInContext('({ isEmptyTag, getDisplayTitle })', context);

test('isEmptyTag handles absent, empty, and populated tag values', () => {
    for (const value of [undefined, null, '', []]) {
        assert.equal(tagHelpers.isEmptyTag(value), true);
    }
    for (const value of ['0', 'value', ['value'], 0]) {
        assert.equal(tagHelpers.isEmptyTag(value), false);
    }
});

test('getDisplayTitle avoids duplicate titles and prefixes distinct names', () => {
    assert.equal(tagHelpers.getDisplayTitle('Title', 'Title'), 'Title');
    assert.equal(tagHelpers.getDisplayTitle('', 'Title'), 'Title');
    assert.equal(tagHelpers.getDisplayTitle('Artist', 'Title'), 'Artist: Title');
    assert.equal(tagHelpers.getDisplayTitle('', ''), '');
});
