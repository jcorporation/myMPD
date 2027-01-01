"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const imageRequests = [];
let imageSelect;
const context = vm.createContext({
    subdir: '/mympd',
    sendAPI(...args) {
        imageRequests.push(args);
    },
    elClear(elements) {
        elements.length = 0;
    },
    elGetById(id) {
        return id === 'imageSelect' ? imageSelect : null;
    },
    elShow(element) {
        element.hidden = false;
    },
    elHide(element) {
        element.hidden = true;
    },
    imageExtensions: ['webp', 'png', 'jpg', 'jxl', 'jpeg', 'svg', 'avif'],
    settings: {
        imageNamesSm: 'front,folder.jpg',
        imageNamesMd: 'cover',
        imageNamesLg: 'front-large'
    }
});
for (const filename of ['app/data.js', 'views/forms/validation.js', 'views/media/images.js']) {
    loadScript(context, filename);
}
const imageHelpers = vm.runInContext('({ getImageUri, getCssImageUri, isCoverfile, isThumbnailfile, getImageList, filterImageSelect })', context);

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

test('getCssImageUri escapes quotes, backslashes and newlines in absolute paths', () => {
    assert.equal(
        imageHelpers.getCssImageUri('/albumart?uri=a"b\\c\nd'),
        'url("/mympd/albumart?uri=a%22b%5Cc%0Ad")'
    );
});

test('getCssImageUri wraps the resolved image path for a CSS background', () => {
    assert.equal(
        imageHelpers.getCssImageUri('covers/album art.jpg'),
        'url("/mympd/pics/thumbs/covers/album%20art.jpg")'
    );
});

test('cover and thumbnail recognition use their configured image-name sets', () => {
    assert.equal(imageHelpers.isCoverfile('album/front.jpg'), true);
    assert.equal(imageHelpers.isCoverfile('album/cover.png?size=large'), true);
    assert.equal(imageHelpers.isCoverfile('album/random.gif'), false);

    assert.equal(imageHelpers.isThumbnailfile('album/front.webp'), true);
    assert.equal(imageHelpers.isThumbnailfile('album/front-large.svg'), true);
    assert.equal(imageHelpers.isThumbnailfile('album/cover.png'), false);
    assert.equal(imageHelpers.isThumbnailfile('album/random.gif'), false);
});

test('filterImageSelect shows case-insensitive matches and hides other results', () => {
    const items = [
        { textContent: 'Front Cover.jpg', hidden: true },
        { textContent: 'Back.jpg', hidden: false },
        { textContent: 'cover-small.png', hidden: true }
    ];
    imageSelect = {
        filterResult: {
            querySelectorAll(selector) {
                assert.equal(selector, '.menu-item');
                return items;
            }
        }
    };

    imageHelpers.filterImageSelect('imageSelect', 'COVER');

    assert.deepEqual(items.map((item) => item.hidden), [false, true, false]);
});

test('getImageList requests thumbnails and adapts results into select options', () => {
    imageRequests.length = 0;
    const options = [{ text: 'stale', value: 'stale' }];
    const select = {
        clearFilterResults() {
            options.length = 0;
        },
        addFilterResult(text, value) {
            options.push({ text: text, value: value });
        }
    };
    const extraOptions = [{ text: 'Default', value: '' }];

    imageHelpers.getImageList(select, extraOptions, 'thumbs');

    assert.equal(imageRequests.length, 1);
    assert.equal(imageRequests[0][0], 'MYMPD_API_PICTURE_LIST');
    assert.deepEqual({ ...imageRequests[0][1] }, { type: 'thumbs', offset: 0, limit: 50 });
    assert.equal(imageRequests[0][3], false);
    imageRequests[0][2]({
        result: { returnedEntities: 2, data: ['cover.png', 'folder.jpg'] }
    });

    assert.deepEqual(options, [
        { text: 'Default', value: '' },
        { text: 'cover.png', value: 'cover.png' },
        { text: 'folder.jpg', value: 'folder.jpg' }
    ]);
});
