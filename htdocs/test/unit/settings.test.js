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
    bgImageValues: [
        { value: '', text: 'None' },
        { value: '/assets/mympd-background-dark.svg', text: 'Default image dark' },
        { value: '/assets/mympd-background-light.svg', text: 'Default image light' }
    ],
    tn(value) {
        return `translated:${value}`;
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/modalSettings.js'), 'utf8');
vm.runInContext(source, context, { filename: 'modalSettings.js' });
const getBgImageText = vm.runInContext('getBgImageText', context);

test('getBgImageText translates the empty background selection', () => {
    assert.equal(getBgImageText(''), 'translated:None');
});

test('getBgImageText resolves configured backgrounds and preserves custom values', () => {
    assert.equal(getBgImageText('/assets/mympd-background-dark.svg'), 'Default image dark');
    assert.equal(getBgImageText('/assets/mympd-background-light.svg'), 'Default image light');
    assert.equal(getBgImageText('covers/custom-background.jpg'), 'covers/custom-background.jpg');
});
