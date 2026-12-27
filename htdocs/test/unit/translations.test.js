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
const loggedErrors = [];
const context = vm.createContext({
    locale: 'en-US',
    smallSpace: ' ',
    phrases: {
        'Playlist count': '%{smart_count} Playlist |||| %{smart_count} Playlists',
        'Greeting': 'Hello %{name}, you have %{count} new messages',
        'Button title': 'Open %{name}',
        'Field label': 'Translated label',
        'Search placeholder': 'Search %{name}',
        'Close': 'Close'
    },
    phrasesDefault: {
        'Default only': 'Default translation',
        'Empty translation': 'Default after empty'
    },
    logError(message) {
        loggedErrors.push(message);
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/app/locale.js'), 'utf8');
vm.runInContext(source, context, { filename: 'locale.js' });
const translations = vm.runInContext('({ checkSmartCount, tn, fmtDuration, i18nHtml })', context);

/**
 * Creates a minimal element for i18nHtml() tests.
 * @param {string} nodeName Element node name.
 * @param {object} attributes Element attributes.
 * @param {string} textContent Initial text content.
 * @returns {object} Mock element.
 */
function createMockElement(nodeName, attributes, textContent) {
    const values = { ...attributes };
    return {
        nodeName: nodeName.toUpperCase(),
        textContent: textContent,
        getAttribute(name) {
            return Object.prototype.hasOwnProperty.call(values, name) ? values[name] : null;
        },
        setAttribute(name, value) {
            values[name] = String(value);
        }
    };
}

test('checkSmartCount treats only one as singular', () => {
    assert.equal(translations.checkSmartCount(1), 0);
    assert.equal(translations.checkSmartCount(0), 1);
    assert.equal(translations.checkSmartCount(2), 1);
});

test('tn applies documented plural separators, smart counts, and variables', () => {
    assert.equal(translations.tn('Playlist count', { smartCount: 1 }), '1 Playlist');
    assert.equal(translations.tn('Playlist count', { smartCount: 0 }), '0 Playlists');
    assert.equal(translations.tn('Playlist count', { smartCount: 5 }), '5 Playlists');
    assert.equal(
        translations.tn('Greeting', { name: 'Sam', count: 3 }),
        'Hello Sam, you have 3 new messages'
    );
});

test('fmtDuration formats minute, hour, and day boundaries with translated units', () => {
    const cases = [
        [0, '0 Minutes 00 Seconds'],
        [59, '0 Minutes 59 Seconds'],
        [60, '1 Minutes 00 Seconds'],
        [3599, '59 Minutes 59 Seconds'],
        [3600, '1 Hours 00 Minutes 00 Seconds'],
        [86400, '1 Days 0 Minutes 00 Seconds'],
        [90061, '1 Days 1 Hours 01 Minutes 01 Seconds']
    ];

    for (const [seconds, expected] of cases) {
        assert.equal(translations.fmtDuration(seconds), expected);
    }
});

test('tn falls back from the active translation to default text and then the source phrase', () => {
    context.phrases = {
        'Empty translation': ''
    };
    context.phrasesDefault = {
        'Default only': 'Default translation',
        'Empty translation': 'Default after empty'
    };

    assert.equal(translations.tn('Default only'), 'Default translation');
    assert.equal(translations.tn('Empty translation'), 'Default after empty');
    assert.equal(translations.tn('Untranslated phrase'), 'Untranslated phrase');
    assert.equal(translations.tn('42'), '42');
});

test('i18nHtml translates text, title, label, placeholder, plural data, and close labels', () => {
    context.phrases = {
        'Playlist count': '%{smart_count} Playlist |||| %{smart_count} Playlists',
        'Button title': 'Open %{name}',
        'Field label': 'Translated label',
        'Search placeholder': 'Search %{name}',
        'Close': 'Close'
    };
    const pluralText = createMockElement('span', {
        'data-phrase': 'Playlist count',
        'data-phrase-number': '3'
    }, '');
    const button = createMockElement('button', {
        'data-title-phrase': 'Button title',
        'data-phrase-data': '{"name":"playlist"}'
    }, '');
    const label = createMockElement('span', {
        'data-label-phrase': 'Field label'
    }, '');
    const clearInput = createMockElement('input', {
        'data-placeholder-phrase': 'Search placeholder',
        'data-phrase-data': '{"name":"albums"}',
        'data-is': 'mympd-input-clear'
    }, '');
    const closeButton = createMockElement('button', {}, '');
    const elements = {
        '[data-phrase]': [pluralText],
        '[data-title-phrase]': [button],
        '[data-label-phrase]': [label],
        '[data-placeholder-phrase]': [clearInput],
        'button.btn-close': [closeButton]
    };
    const root = {
        querySelectorAll(selector) {
            return elements[selector] || [];
        }
    };

    translations.i18nHtml(root);

    assert.equal(pluralText.textContent, '3 Playlists');
    assert.equal(button.title, 'Open playlist');
    assert.equal(button.getAttribute('aria-label'), 'Open playlist');
    assert.equal(label.label, 'Translated label');
    assert.equal(clearInput.placeholder, 'Search albums');
    assert.equal(clearInput.getAttribute('aria-label'), 'Search albums');
    assert.equal(closeButton.getAttribute('aria-label'), 'Close');
    assert.deepEqual(loggedErrors, []);
});
