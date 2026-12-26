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
const context = vm.createContext({ subdir: '/mympd' });
for (const filename of ['utility.js', 'validate.js', 'images.js']) {
    const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js', filename), 'utf8');
    vm.runInContext(source, context, { filename: filename });
}
const imageHelpers = vm.runInContext('({ getImageUri, getCssImageUri })', context);

test('getImageUri selects proxy, absolute, and thumbnail paths', () => {
    assert.equal(
        imageHelpers.getImageUri('https://cdn.example/cover art.jpg?v=1'),
        '/mympd/proxy-covercache?uri=https%3A%2F%2Fcdn.example%2Fcover%20art.jpg%3Fv%3D1'
    );
    assert.equal(
        imageHelpers.getImageUri('/albumart?uri=music/album/song.flac'),
        '/mympd/albumart?uri=music/album/song.flac'
    );
    assert.equal(
        imageHelpers.getImageUri('covers/album art.jpg'),
        '/mympd/pics/thumbs/covers/album%20art.jpg'
    );
});

test('getCssImageUri wraps the resolved image path for a CSS background', () => {
    assert.equal(
        imageHelpers.getCssImageUri('covers/album art.jpg'),
        'url("/mympd/pics/thumbs/covers/album%20art.jpg")'
    );
});
