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
 * @typedef {object} LocaleTestApi
 * @property {(timestamp: number) => string} fmtDate Formats a timestamp for the active locale.
 * @property {string[]} locales Locale identifiers configured by the application.
 */

const projectRoot = path.resolve(__dirname, '../../..');
const context = vm.createContext({
    locale: 'en-US',
    settings: {
        webuiSettings: {
            timezone: 'UTC'
        }
    }
});
for (const filename of ['htdocs/js/locale.js', 'htdocs/js/i18n.js']) {
    const source = fs.readFileSync(path.join(projectRoot, filename), 'utf8');
    vm.runInContext(source, context, { filename: filename });
}
/** @type {LocaleTestApi} */
const localeApi = vm.runInContext(`({
    fmtDate,
    locales: Object.keys(i18n).filter((locale) => locale !== 'default')
})`, context);

test('fmtDate returns a formatted date for every configured locale', () => {
    assert.ok(localeApi.locales.length > 0, 'Expected at least one configured locale');
    for (const locale of localeApi.locales) {
        context.locale = locale;
        const formatted = localeApi.fmtDate(1709164800);
        assert.equal(typeof formatted, 'string', 'Expected formatted text for ' + locale);
        assert.notEqual(formatted, '', 'Expected non-empty formatted text for ' + locale);
    }
});
