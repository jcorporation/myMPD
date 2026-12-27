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
    app: { current: { view: 'Search' } },
    features: { featStartsWith: false, featPcre: false },
    getData(element, name) {
        return element.data[name];
    },
    logError(message) {
        loggedErrors.push(message);
    }
});
for (const filename of ['utils/utility.js', 'views/searchExpression.js']) {
    const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js', filename), 'utf8');
    vm.runInContext(source, context, { filename: filename });
}
const searchApi = vm.runInContext(`({
    parseSearchExpressionComponent,
    parseExpression,
    formatSearchExpressionComponent,
    createSearchExpressionComponent,
    formatSearchExpression,
    createSearchExpression
})`, context);


test('formats regular, operator-free, numeric, and escaped search components', () => {
    assert.equal(
        searchApi.formatSearchExpressionComponent('artist', 'contains', "AC/DC's", 'Search', true, true),
        String.raw`(artist contains 'AC/DC\'s')`
    );
    assert.equal(
        searchApi.formatSearchExpressionComponent('base', '', 'music/album', 'Search', true, true),
        "(base 'music/album')"
    );
    assert.equal(
        searchApi.formatSearchExpressionComponent('added-since', '', '2024-01-01', 'Search', true, true),
        "(added-since '2024-01-01')"
    );
    assert.equal(
        searchApi.formatSearchExpressionComponent('date-added', '>=', '1700000000', 'Search', true, true),
        '(date-added >= 1700000000)'
    );
});

test('uses regex or contains when starts_with is unsupported', () => {
    assert.equal(
        searchApi.formatSearchExpressionComponent('Title', 'starts_with', 'A', 'Search', false, true),
        "(Title =~ '^A')"
    );
    assert.equal(
        searchApi.formatSearchExpressionComponent('Title', 'starts_with', 'A', 'Search', false, false),
        "(Title contains 'A')"
    );
});

test('preserves starts_with when supported or in the database list view', () => {
    assert.equal(
        searchApi.formatSearchExpressionComponent('Title', 'starts_with', 'A', 'Search', true, true),
        "(Title starts_with 'A')"
    );
    assert.equal(
        searchApi.formatSearchExpressionComponent('Title', 'starts_with', 'A', 'BrowseDatabaseList', false, false),
        "(Title starts_with 'A')"
    );
});

test('pure parser handles operator, operator-free, escaped, and invalid components', () => {
    assert.deepEqual(
        { ...searchApi.parseSearchExpressionComponent(String.raw`(Artist contains 'AC/DC\'s')`) },
        { tag: 'Artist', op: 'contains', value: "AC/DC's" }
    );
    assert.deepEqual(
        { ...searchApi.parseSearchExpressionComponent("(added-since '2024-01-01')") },
        { tag: 'added-since', op: '', value: '2024-01-01' }
    );
    assert.equal(searchApi.parseSearchExpressionComponent(''), null);
    assert.equal(searchApi.parseSearchExpressionComponent('(invalid expression'), null);
});

test('parseExpression logs malformed input but not empty input', () => {
    loggedErrors.length = 0;
    assert.equal(searchApi.parseExpression(''), null);
    assert.equal(searchApi.parseExpression('not an expression'), null);
    assert.deepEqual(Array.from(loggedErrors), ['Failure parsing expression: not an expression']);
});

test('pure expression formatter combines crumb and current-input components', () => {
    const components = [
        { tag: 'Artist', op: '==', value: 'Bowie' },
        { tag: 'Album', op: 'contains', value: "Let's Dance" }
    ];
    assert.equal(
        searchApi.formatSearchExpression(components, 'Title', 'starts_with', 'Z', 'Search', false, false),
        String.raw`((Artist == 'Bowie') AND (Album contains 'Let\'s Dance') AND (Title contains 'Z'))`
    );
    assert.equal(
        searchApi.formatSearchExpression(components, '', '', '', 'Search', false, false),
        String.raw`((Artist == 'Bowie') AND (Album contains 'Let\'s Dance'))`
    );
    assert.equal(searchApi.formatSearchExpression([], '', '', '', 'Search', false, false), '');
});

test('DOM-facing expression builder reads chip data and delegates to the pure formatter', () => {
    context.app.current.view = 'Search';
    context.features.featStartsWith = false;
    context.features.featPcre = false;
    const crumbs = {
        children: [
            { data: { 'filter-tag': 'Genre', 'filter-op': '==', 'filter-value': 'Jazz' } }
        ]
    };
    assert.equal(
        searchApi.createSearchExpression(crumbs, 'Title', 'contains', 'Blue'),
        "((Genre == 'Jazz') AND (Title contains 'Blue'))"
    );
});

test('global-facing formatter delegates using the active application context', () => {
    assert.equal(
        searchApi.createSearchExpressionComponent('Title', 'starts_with', 'A'),
        "(Title contains 'A')"
    );
});
