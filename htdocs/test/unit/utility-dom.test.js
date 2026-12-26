"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

/**
 * @typedef {object} UnitTestNode
 * @property {string} nodeName Node name.
 * @property {string} textContent Text content.
 * @property {UnitTestElement | null} [parentElement] Parent element for attached nodes.
 * @property {UnitTestElement | null} [parentNode] Parent node for attached nodes.
 */

/**
 * @typedef {Iterable<string> & object} UnitTestClassList
 * @property {(...tokens: string[]) => void} add Adds class names.
 * @property {(token: string) => void} remove Removes a class name.
 * @property {(token: string) => boolean} contains Checks for a class name.
 */

/**
 * @typedef {object} UnitTestElement
 * @property {string} nodeName Element node name.
 * @property {string} textContent Combined child text.
 * @property {Record<string, string>} attributes Set attributes.
 * @property {UnitTestNode[]} children Child nodes.
 * @property {UnitTestClassList} classList Element classes.
 * @property {UnitTestElement | null} parentElement Parent element or null when detached.
 * @property {number} [scrollTop] Vertical scroll offset.
 * @property {(node: UnitTestNode) => UnitTestNode} appendChild Appends and returns a node.
 * @property {(name: string, value: string) => void} setAttribute Sets an attribute.
 * @property {(name: string) => string | null} getAttribute Gets an attribute.
 * @property {(name: string) => boolean} hasAttribute Checks for an attribute.
 */


/** @returns {UnitTestClassList} Minimal classList stand-in for the element helper tests. */
function createClassList() {
    const classes = new Set();
    return {
        add(...tokens) {
            for (const token of tokens) {
                classes.add(token);
            }
        },
        contains(token) {
            return classes.has(token);
        },
        remove(token) {
            classes.delete(token);
        },
        [Symbol.iterator]() {
            return classes[Symbol.iterator]();
        }
    };
}

/**
 * @param {string} tagName Element tag name.
 * @returns {UnitTestElement} Minimal element stand-in for the element helper tests.
 */
function createElement(tagName) {
    return {
        nodeName: tagName.toUpperCase(),
        attributes: Object.create(null),
        children: [],
        classList: createClassList(),
        parentElement: null,
        appendChild(node) {
            this.children.push(node);
            node.parentNode = this;
            node.parentElement = this;
            return node;
        },
        setAttribute(name, value) {
            this.attributes[name] = String(value);
        },
        getAttribute(name) {
            return this.attributes[name] ?? null;
        },
        hasAttribute(name) {
            return Object.prototype.hasOwnProperty.call(this.attributes, name);
        },
        get textContent() {
            return this.children.map((node) => node.textContent || '').join('');
        },
        set textContent(value) {
            this.children = value === ''
                ? []
                : [{ nodeName: '#text', textContent: String(value) }];
        }
    };
}

const projectRoot = path.resolve(__dirname, '../../..');
let scrollContainer = null;
const context = vm.createContext({
    window: {},
    document: {
        createElement: createElement,
        getElementById(id) {
            return id === 'TestList'
                ? scrollContainer
                : null;
        },
        createTextNode(text) {
            return { nodeName: '#text', textContent: text, parentNode: null, parentElement: null };
        }
    },
    tn(phrase, data) {
        const translated = data === undefined || data.name === undefined
            ? phrase
            : phrase.replace('%{name}', String(data.name));
        return 'translated:' + translated;
    }
});
context.app = { current: { view: 'Test' } };
context.userAgentData = { isMobile: false };
for (const filename of ['utility.js', 'elements.js', 'validate.js']) {
    const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js', filename), 'utf8');
    vm.runInContext(source, context, { filename: filename });
}
const helpers = vm.runInContext(`({
    myEncodeURI,
    myEncodeURIComponent,
    concatArrays,
    joinArray,
    arrayToLines,
    stringToArray,
    escapeMPD,
    unescapeMPD,
    zeroPad,
    parseToSeconds,
    parseDateFromText,
    boolToStr,
    splitFilename,
    getFunctionByName,
    setData,
    rmData,
    getData,
    findData,
    toggleBtnGroupValue,
    elGetIndex,
    getScrollPosY,
    dirname,
    basename,
    elCreateText,
    elCreateTextTn,
    elCreateTextTnNr,
    elCreateEmpty,
    elCreateNode,
    elCreateNodes,
    setIconClass,
    elCreateCheckbox,
    isValidUri,
    isStreamUri,
    isHttpUri,
    validatePlist
})`, context);

test('URI helpers retain their delimiter and escaping behavior', () => {
    assert.equal(helpers.myEncodeURI('/music/A B?x=1#track'), '/music/A%20B%3fx%3d1%23track');
    assert.equal(helpers.myEncodeURIComponent("a b!'()*~"), 'a%20b%21%27%28%29%2a%7e');
});

test('array helpers handle missing values and comma-separated input', () => {
    const first = ['one'];
    assert.strictEqual(helpers.concatArrays(first, undefined), first);
    assert.deepEqual(Array.from(helpers.concatArrays(first, ['two'])), ['one', 'two']);
    assert.equal(helpers.joinArray(undefined), '');
    assert.equal(helpers.joinArray(['one', 'two']), 'one, two');
    assert.equal(helpers.arrayToLines(['one', 'two']), 'one\ntwo');
    assert.deepEqual(Array.from(helpers.stringToArray(' first, second ,, fourth ')), ['first', 'second', '', 'fourth']);
});

test('MPD quoting helpers escape and restore quote characters', () => {
    const value = String.raw`A "quoted" and 'single-quoted'`;
    const escaped = String.raw`A \"quoted\" and \'single-quoted\'`;
    assert.equal(helpers.escapeMPD(value), escaped);
    assert.equal(helpers.unescapeMPD(escaped), value);
    assert.equal(helpers.escapeMPD(42), 42);
    assert.equal(helpers.unescapeMPD(42), 42);
});

test('path and padding helpers cover common boundaries', () => {
    assert.equal(helpers.zeroPad(7, 3), '007');
    assert.equal(helpers.zeroPad(123, 2), '123');
    assert.equal(helpers.dirname('music/artist/song.flac'), 'music/artist');
    assert.equal(helpers.basename('music/artist/song.flac'), 'song.flac');
    assert.equal(helpers.basename('music/artist/song.flac?download=1', true), 'song.flac');
    assert.deepEqual({ ...helpers.splitFilename('song.flac') }, { file: 'song', ext: 'flac' });
    assert.deepEqual({ ...helpers.splitFilename('song') }, { file: 'song', ext: '' });
});

test('parseToSeconds handles clock formats, zero, and malformed input', () => {
    /** @type {Array<[string, number]>} */
    const cases = [
        ['1:02:03', 3723],
        ['02:03', 123],
        ['59', 59],
        ['0:00:00', 0],
        ['', 0],
        ['not-a-time', NaN]
    ];

    for (const [value, expected] of cases) {
        const actual = helpers.parseToSeconds(value);
        if (Number.isNaN(expected)) {
            assert.ok(Number.isNaN(actual), 'Expected malformed input to produce NaN');
        }
        else {
            assert.equal(actual, expected, 'Unexpected result for ' + JSON.stringify(value));
        }
    }
});

test('parseDateFromText handles epoch, leap day, and invalid dates', () => {
    /** @type {Array<[string, number]>} */
    const cases = [
        ['1970-01-01', 0],
        ['2024-02-29', 1709164800],
        ['', NaN],
        ['not-a-date', NaN],
        ['2024-13-01', NaN]
    ];

    for (const [value, expected] of cases) {
        const actual = helpers.parseDateFromText(value);
        if (Number.isNaN(expected)) {
            assert.ok(Number.isNaN(actual), 'Expected invalid date to produce NaN');
        }
        else {
            assert.equal(actual, expected, 'Unexpected timestamp for ' + JSON.stringify(value));
        }
    }
});

test('boolToStr handles both boolean values', () => {
    assert.equal(helpers.boolToStr(true), 'true');
    assert.equal(helpers.boolToStr(false), 'false');
});

test('URI validators distinguish empty, local, stream, and HTTP URIs', () => {
    assert.equal(helpers.isValidUri('music/song.flac'), true);
    assert.equal(helpers.isValidUri('  '), false);
    assert.equal(helpers.isValidUri(''), false);
    assert.equal(helpers.isValidUri(undefined), false);
    assert.equal(helpers.isValidUri(null), false);

    assert.equal(helpers.isStreamUri('https://radio.example'), true);
    assert.equal(helpers.isStreamUri('custom://source'), true);
    assert.equal(helpers.isStreamUri('music/song.flac'), false);
    assert.equal(helpers.isStreamUri(undefined), false);

    assert.equal(helpers.isHttpUri('http://example.test/image.png'), true);
    assert.equal(helpers.isHttpUri('https://example.test/image.png'), true);
    assert.equal(helpers.isHttpUri('ftp://example.test/image.png'), false);
});

test('playlist name validation rejects empty names and MPD delimiters', () => {
    assert.equal(helpers.validatePlist('Favorites'), true);
    assert.equal(helpers.validatePlist('Favorites 2026'), true);
    for (const invalidName of ['', 'folder/list', 'line\nbreak', 'line\rbreak', '"quoted"', "'quoted'"]) {
        assert.equal(helpers.validatePlist(invalidName), false, 'Unexpectedly accepted ' + JSON.stringify(invalidName));
    }
});

test('getFunctionByName handles global, namespaced, and missing functions', () => {
    const globalFunction = function() {};
    const namespacedFunction = function() {};
    context.window.globalFunction = globalFunction;
    context.window.Namespace = { run: namespacedFunction };

    assert.strictEqual(helpers.getFunctionByName('globalFunction'), globalFunction);
    assert.strictEqual(helpers.getFunctionByName('Namespace.run'), namespacedFunction);
    assert.equal(helpers.getFunctionByName('missing.run'), undefined);
    assert.equal(helpers.getFunctionByName('Namespace.missing'), undefined);
});

test('DOM data helpers prefer stored values, fall back to attributes, and clear stored values', () => {
    const element = {
        getAttribute(name) {
            return name === 'data-mode' ? 'attribute value' : null;
        }
    };
    const storedValue = { enabled: true };

    helpers.setData(element, 'mode', storedValue);
    assert.strictEqual(helpers.getData(element, 'mode'), storedValue);
    helpers.rmData(element, 'mode');
    assert.equal(helpers.getData(element, 'mode'), 'attribute value');
    assert.equal(helpers.getData(element, 'missing'), undefined);
});

test('findData searches parent elements only up to the requested depth', () => {
    const grandparent = {
        getAttribute(name) {
            return name === 'data-scope' ? 'grandparent' : null;
        },
        parentNode: null
    };
    const parent = {
        getAttribute(name) {
            return name === 'data-scope' ? 'parent' : null;
        },
        parentNode: grandparent
    };
    const child = {
        getAttribute() {
            return null;
        },
        parentNode: parent
    };

    assert.equal(helpers.findData(child, 'scope', 0), undefined);
    assert.equal(helpers.findData(child, 'scope', 1), 'parent');
    assert.equal(helpers.findData(child, 'scope', 2), 'parent');
    assert.equal(helpers.findData(child, 'missing', 3), undefined);
});

test('toggleBtnGroupValue selects matching stringified values and falls back to the first button', () => {
    const buttons = ['1', '2', '3'].map((value) => helpers.elCreateEmpty('button', {
        'data-value': value
    }));
    const group = {
        querySelectorAll() {
            return buttons;
        }
    };

    assert.strictEqual(helpers.toggleBtnGroupValue(group, 2), buttons[1]);
    assert.equal(buttons[0].classList.contains('active'), false);
    assert.equal(buttons[1].classList.contains('active'), true);
    assert.equal(buttons[2].classList.contains('active'), false);

    assert.strictEqual(helpers.toggleBtnGroupValue(group, 'missing'), buttons[0]);
    assert.equal(buttons[0].classList.contains('active'), true);
    assert.equal(buttons[1].classList.contains('active'), false);
});

test('elGetIndex returns the sibling index or -1 when detached', () => {
    const parent = helpers.elCreateEmpty('div', {});
    const first = helpers.elCreateEmpty('span', {});
    const second = helpers.elCreateEmpty('span', {});
    parent.appendChild(first);
    parent.appendChild(second);

    assert.equal(helpers.elGetIndex(first), 0);
    assert.equal(helpers.elGetIndex(second), 1);
    assert.equal(helpers.elGetIndex(helpers.elCreateEmpty('span', {})), -1);
});

test('getScrollPosY handles a missing parent container', () => {
    scrollContainer = helpers.elCreateEmpty('div', {});
    const scrollParent = helpers.elCreateEmpty('main', {});
    scrollParent.scrollTop = 27;
    scrollContainer.parentElement = scrollParent;
    assert.equal(helpers.getScrollPosY(), 27);

    scrollContainer.parentElement = null;
    assert.equal(helpers.getScrollPosY(), 0);
});

test('elCreateText creates text nodes and line breaks, not parsed markup', () => {
    const element = helpers.elCreateText('p', { class: ['text-muted'], id: 'message' }, '<img src=x>\nsecond line');

    assert.equal(element.nodeName, 'P');
    assert.equal(element.getAttribute('id'), 'message');
    assert.equal(element.classList.contains('text-muted'), true);
    assert.deepEqual(Array.from(element.children, (node) => node.nodeName), ['#text', 'BR', '#text']);
    assert.equal(element.textContent, '<img src=x>second line');
});

test('elCreateTextTn stores phrase data and translates variables', () => {
    const element = helpers.elCreateTextTn('span', {}, 'Hello %{name}', { name: 'World' });

    assert.equal(element.getAttribute('data-phrase'), 'Hello %{name}');
    assert.equal(element.getAttribute('data-phrase-data'), '{"name":"World"}');
    assert.equal(element.textContent, 'translated:Hello World');
});

test('elCreateTextTnNr records the plural count', () => {
    const element = helpers.elCreateTextTnNr('span', {}, 'Tracks', 2);

    assert.equal(element.getAttribute('data-phrase-number'), '2');
    assert.equal(element.textContent, 'translated:Tracks');
});

test('elCreateText applies translated titles and handles empty text', () => {
    const element = helpers.elCreateText('p', { 'data-title-phrase': 'Greeting' }, '');

    assert.equal(element.getAttribute('title'), 'translated:Greeting');
    assert.equal(element.textContent, '');
    assert.equal(element.children.length, 0);
});

test('elCreateEmpty maps custom attributes and labels close buttons', () => {
    const element = helpers.elCreateEmpty('button', {
        class: ['btn-close'],
        is: 'custom-button'
    });

    assert.equal(element.getAttribute('data-is'), 'custom-button');
    assert.equal(element.getAttribute('aria-label'), 'translated:Close');
    assert.equal(element.classList.contains('btn-close'), true);
});

test('elCreateNode and elCreateNodes append non-null nodes', () => {
    const child = helpers.elCreateEmpty('strong', {});
    const parent = helpers.elCreateNode('p', {}, child);
    const parentWithNodes = helpers.elCreateNodes('div', {}, [
        helpers.elCreateEmpty('b', {}),
        null,
        helpers.elCreateEmpty('i', {})
    ]);

    assert.strictEqual(parent.children[0], child);
    assert.deepEqual(Array.from(parentWithNodes.children, (node) => node.nodeName), ['B', 'I']);
});

test('setIconClass replaces icon classes and elCreateCheckbox sets state', () => {
    const icon = helpers.elCreateEmpty('i', { class: ['bi', 'bi-old', 'other'] });
    icon.textContent = 'old icon';
    helpers.setIconClass(icon, 'play-fill');
    const checkbox = helpers.elCreateCheckbox(true, { class: ['custom-check'] });

    assert.equal(icon.classList.contains('bi-old'), false);
    assert.equal(icon.classList.contains('bi-play-fill'), true);
    assert.equal(icon.textContent, '');
    assert.equal(checkbox.checked, true);
    assert.equal(checkbox.getAttribute('type'), 'checkbox');
    assert.equal(checkbox.classList.contains('custom-check'), true);
});
