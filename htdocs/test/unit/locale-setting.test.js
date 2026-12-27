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
const requests = [];
const translatedRoots = [];
let pregeneratedTranslationCount = 0;
const errors = [];
const debugMessages = [];
const body = {};
const context = vm.createContext({
    locale: 'en-US',
    localeMap: { de: 'de-DE' },
    i18n: { 'en-US': {}, 'de-DE': {} },
    phrases: null,
    phrasesDefault: {},
    navigator: { language: 'de-AT' },
    subdir: '/mympd',
    domCache: { body: body },
    pEl: {},
    getData(element, attribute) {
        return element['myMPD-' + attribute];
    },
    setData(element, attribute, value) {
        element['myMPD-' + attribute] = value;
    },
    httpGet(uri, callback, cache) {
        requests.push({ uri: uri, callback: callback, cache: cache });
    },
    logError(message) {
        errors.push(message);
    },
    logDebug(message) {
        debugMessages.push(message);
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/app/locale.js'), 'utf8');
vm.runInContext(source, context, { filename: 'locale.js' });
const setLocale = vm.runInContext('setLocale', context);
context.i18nHtml = (root) => translatedRoots.push(root);
context.i18nPregenerated = () => pregeneratedTranslationCount++;

/**
 * Resets mutable state used by the locale-setting tests.
 * @returns {void}
 */
function resetLocaleFixture() {
    context.locale = 'en-US';
    context.navigator.language = 'de-AT';
    context.phrases = null;
    body['myMPD-locale'] = 'en-US';
    requests.length = 0;
    translatedRoots.length = 0;
    pregeneratedTranslationCount = 0;
    errors.length = 0;
    debugMessages.length = 0;
}

test('setLocale fetches an explicit locale and applies its translations', () => {
    resetLocaleFixture();

    setLocale('de-DE');

    assert.equal(context.locale, 'de-DE');
    assert.equal(requests.length, 1);
    assert.equal(requests[0].uri, '/mympd/assets/i18n/de-DE.json');
    assert.equal(requests[0].cache, true);

    const phrases = { Hello: 'Hallo' };
    requests[0].callback(phrases);

    assert.strictEqual(context.phrases, phrases);
    assert.equal(body['myMPD-locale'], 'de-DE');
    assert.deepEqual(translatedRoots, [body]);
    assert.equal(pregeneratedTranslationCount, 1);
});

test('setLocale maps the browser language to an available short locale', () => {
    resetLocaleFixture();

    setLocale('default');

    assert.equal(context.locale, 'de-DE');
    assert.equal(requests[0].uri, '/mympd/assets/i18n/de-DE.json');
    assert.deepEqual(errors, []);
});

test('setLocale falls back to en-US when the requested locale is unavailable', () => {
    resetLocaleFixture();
    body['myMPD-locale'] = 'de-DE';

    setLocale('fr-FR');

    assert.equal(context.locale, 'en-US');
    assert.deepEqual(errors, ['Locale "fr-FR" not defined']);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].uri, '/mympd/assets/i18n/en-US.json');
});

test('setLocale skips the fetch when the requested locale is already applied', () => {
    resetLocaleFixture();
    body['myMPD-locale'] = 'de-DE';

    setLocale('de-DE');

    assert.equal(requests.length, 0);
    assert.deepEqual(debugMessages, ['Locale already set']);
});
