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
 * @property {(timestamp: number, locale: string, timezone: string) => string} formatDateForLocale Formats for an explicit locale and timezone.
 * @property {(timestamp: number) => string} fmtDate Formats using the active application locale and timezone.
 * @property {(seconds: number) => string} fmtSongDuration Formats a duration as hours, minutes, and seconds.
 * @property {string[]} locales Locale identifiers configured by the application.
 */

const projectRoot = path.resolve(__dirname, '../../..');
const localeMetadata = JSON.parse(fs.readFileSync(path.join(projectRoot, 'i18n/json/i18n.json'), 'utf8'));
const context = vm.createContext({
    i18n: localeMetadata,
    locale: 'en-US',
    settings: {
        webuiSettings: {
            timezone: 'UTC'
        }
    }
});
for (const filename of ['htdocs/js/app/locale.js']) {
    const source = fs.readFileSync(path.join(projectRoot, filename), 'utf8');
    vm.runInContext(source, context, { filename: filename });
}
/** @type {LocaleTestApi} */
const localeApi = vm.runInContext(`({
    formatDateForLocale,
    fmtDate,
    fmtSongDuration,
    locales: Object.keys(i18n).filter((locale) => locale !== 'default')
})`, context);

test('formatDateForLocale returns a date for every configured locale', () => {
    assert.ok(localeApi.locales.length > 0, 'Expected at least one configured locale');
    for (const locale of localeApi.locales) {
        const formatted = localeApi.formatDateForLocale(1709164800, locale, 'UTC');
        assert.equal(typeof formatted, 'string', 'Expected formatted text for ' + locale);
        assert.notEqual(formatted, '', 'Expected non-empty formatted text for ' + locale);
    }
});

test('formatDateForLocale honors the supplied timezone', () => {
    const timestamp = 1709164800;
    const utc = localeApi.formatDateForLocale(timestamp, 'en-US', 'UTC');
    const pacific = localeApi.formatDateForLocale(timestamp, 'en-US', 'America/Los_Angeles');

    assert.notEqual(utc, pacific);
});

test('fmtDate delegates using the active application locale and timezone', () => {
    context.locale = 'en-US';
    context.settings.webuiSettings.timezone = 'UTC';

    assert.equal(
        localeApi.fmtDate(1709164800),
        localeApi.formatDateForLocale(1709164800, 'en-US', 'UTC')
    );
});

test('fmtSongDuration handles minute and hour boundaries', () => {
    const cases = [
        [0, '0:00'],
        [59, '0:59'],
        [60, '1:00'],
        [3599, '59:59'],
        [3600, '1:00:00'],
        [3661, '1:01:01'],
        [86400, '24:00:00']
    ];

    for (const [seconds, expected] of cases) {
        assert.equal(localeApi.fmtSongDuration(seconds), expected);
    }
});
