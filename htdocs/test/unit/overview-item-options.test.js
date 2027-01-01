"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

/**
 * Creates a minimal DOM element stub
 * @param {string} tag element tag
 * @param {object} attributes element attributes
 * @returns {object} element stub
 */
function createElement(tag, attributes) {
    return {
        tag: tag,
        attributes: attributes,
        children: [],
        data: {},
        dataset: {},
        style: {},
        appendChild(child) {
            this.children.push(child);
        }
    };
}

const opened = [];
const dialogFields = {
    modalScriptExecArgumentsList: createElement('div', {}),
    modalScriptExecScriptnameInput: {},
    modalScriptExecTitle: {}
};
const context = vm.createContext({
    console: { log() {} },
    typeFriendly: {},
    friendlyActions: {},
    actionIcons: {},
    window: {
        location: { href: '' },
        open(link) {
            opened.push(link);
        }
    },
    smallSpace: ' ',
    tn(phrase) {
        return phrase;
    },
    elCreateEmpty: createElement,
    elCreateNodes(tag, attributes, children) {
        const el = createElement(tag, attributes);
        for (const child of children) {
            el.appendChild(child);
        }
        return el;
    },
    elCreateText(tag, attributes, text) {
        return { ...createElement(tag, attributes), text: text };
    },
    elCreateNode: createElement,
    elClear() {},
    elCreateIcon: createElement,
    getCssImageUri(uri) {
        return 'url("' + uri + '")';
    },
    setData(el, key, value) {
        el.data[key] = value;
    },
    elGetById(id) {
        return dialogFields[id] ?? {};
    },

    uiElements: { modalScriptExec: { show() {} } }
});
loadScript(context, 'app/data.js');
loadScript(context, 'views/screens/overview/items.js');
loadScript(context, 'dialogs/modalScriptExec.js');
loadScript(context, 'app/actions/overview/shortcuts.js');

const createOverviewShortcut = vm.runInContext('createOverviewShortcut', context);

/**
 * Creates an overview shortcut and returns its stored href
 * @param {string} cmd command of the shortcut
 * @param {Array} options stored options of the shortcut
 * @returns {object} stored href
 */
function storedHref(cmd, options) {
    const col = createOverviewShortcut({ cmd: cmd, name: 'Shortcut', icon: 'music-note', image: '', bgcolor: '', color: '', options: options }, 0);
    return JSON.parse(JSON.stringify(col.children[0].data.href));
}

test('overview shortcut keeps numeric-looking playlist names as strings', () => {
    assert.deepEqual(storedHref('replaceQueue', ['plist', '2024']).options, ['plist', ['2024']]);
});

test('overview script shortcut passes numeric-looking arguments as strings to the script', () => {
    const href = storedHref('execScriptFromOptions', ['backup', '42']);

    vm.runInContext('execScriptFromOptions', context)(...href.options);

    assert.equal(dialogFields.modalScriptExecScriptnameInput.value, 'backup');
    assert.equal(dialogFields.modalScriptExecArgumentsList.children[0].children[0].text, '42');
});

test('overview script shortcut splits comma-joined arguments into separate arguments', () => {
    const href = storedHref('execScriptFromOptions', ['backup', 'first,second']);
    dialogFields.modalScriptExecArgumentsList.children = [];

    vm.runInContext('execScriptFromOptions', context)(...href.options);

    const args = dialogFields.modalScriptExecArgumentsList.children.map(child => child.children[0].text);
    assert.deepEqual(args, ['first', 'second']);
});

test('overview external link shortcut keeps the newWindow flag boolean', () => {
    opened.length = 0;
    context.window.location.href = '';

    const newWindow = storedHref('openExternalLink', ['', 'true']);
    const sameWindow = storedHref('openExternalLink', ['', 'false']);
    assert.deepEqual(newWindow.options, ['', [true]]);
    assert.deepEqual(sameWindow.options, ['', [false]]);

    vm.runInContext('openExternalLink', context)('https://example.org', sameWindow.options[1]);
    assert.equal(context.window.location.href, 'https://example.org');
    vm.runInContext('openExternalLink', context)('https://example.com', newWindow.options[1]);
    assert.deepEqual(opened, ['https://example.com']);
});

test('overview shortcut without image, bgcolor and color is rendered without styles', () => {
    const col = createOverviewShortcut({ cmd: 'appGoto', name: 'Shortcut', icon: 'music-note', route: '#queue', options: [] }, 0);
    const cardIcon = col.children[0].children[0].children[0];

    assert.equal(cardIcon.style.backgroundImage, undefined);
    assert.equal(cardIcon.style.backgroundColor, undefined);
    assert.equal(cardIcon.style.color, undefined);
});
