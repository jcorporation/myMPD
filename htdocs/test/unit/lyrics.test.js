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
    document: {
        createTextNode(text) {
            return { nodeType: 3, textContent: text };
        }
    },
    elCreateEmpty(tagName, attributes) {
        return createElement(tagName, attributes, '');
    },
    elCreateText(tagName, attributes, text) {
        return createElement(tagName, attributes, text);
    },
    fmtSongDuration(seconds) {
        return 'duration:' + seconds;
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/features/lyrics.js'), 'utf8');
vm.runInContext(source, context, { filename: 'lyrics.js' });
const parseUnsyncedLyrics = vm.runInContext('parseUnsyncedLyrics', context);
const parseSyncedLyrics = vm.runInContext('parseSyncedLyrics', context);

/**
 * Creates a minimal element that records appended children and attributes.
 * @param {string} tagName Element tag name.
 * @param {object} attributes Element attributes.
 * @param {string} text Element text content.
 * @returns {object} Minimal DOM element fixture.
 */
function createElement(tagName, attributes, text) {
    const element = {
        tagName: tagName,
        attributes: attributes,
        textContent: text,
        children: [],
        classes: [],
        appendChild(child) {
            this.children.push(child);
            return child;
        }
    };
    element.classList = {
        add(className) {
            element.classes.push(className);
        }
    };
    return element;
}

test('parseUnsyncedLyrics normalizes CRLF and preserves blank and trailing lines', () => {
    const parent = createElement('div', {}, '');

    parseUnsyncedLyrics(parent, 'First line\r\n\r\nLast line\r\n');

    assert.deepEqual(
        parent.children.map(child => child.nodeType === 3 ? child.textContent : child.tagName),
        ['First line', 'br', '', 'br', 'Last line', 'br', '', 'br']
    );
});

test('parseSyncedLyrics parses line and word timestamps and marks playback spans clickable', () => {
    const parent = createElement('div', {}, '');

    parseSyncedLyrics(parent, '[01:02.34]Hello <01:03.20>world\r\n[bad]ignored', true);

    assert.equal(parent.children.length, 1);
    const paragraph = parent.children[0];
    assert.equal(paragraph.tagName, 'p');
    assert.deepEqual(Array.from(paragraph.children, span => ({
        seconds: span.attributes['data-sec'],
        title: span.attributes.title,
        text: span.textContent,
        classes: span.classes
    })), [
        { seconds: 62, title: 'duration:62', text: 'Hello ', classes: ['myMPDclickable'] },
        { seconds: 63, title: 'duration:63', text: 'world', classes: ['myMPDclickable'] }
    ]);
});

test('parseSyncedLyrics keeps empty timestamped lines visible and omits playback click styling in details', () => {
    const parent = createElement('div', {}, '');

    parseSyncedLyrics(parent, '[00:04.00]\n[00:05.00]Next', false);

    assert.deepEqual(Array.from(parent.children, paragraph => paragraph.children[0].textContent), [' ', 'Next']);
    assert.deepEqual(Array.from(parent.children, paragraph => paragraph.children[0].classes), [[], []]);
});
