"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const context = vm.createContext({});
loadScript(context, 'app/actions/library/tags.js');
const tagHelpers = vm.runInContext('({ isEmptyTag, getDisplayTitle })', context);

test('isEmptyTag handles absent, empty, and populated tag values', () => {
    for (const value of [undefined, null, '', []]) {
        assert.equal(tagHelpers.isEmptyTag(value), true);
    }
    for (const value of ['0', 'value', ['value'], 0]) {
        assert.equal(tagHelpers.isEmptyTag(value), false);
    }
});

const printContext = vm.createContext({
    document: {
        createTextNode(text) {
            return { text: text };
        }
    },
    elCreateText(tag, attributes, text) {
        return { tag: tag, attributes: attributes, text: text };
    }
});
loadScript(printContext, 'views/forms/validation.js');
loadScript(printContext, 'app/actions/library/tags.js');
const printValue = vm.runInContext('printValue', printContext);

test('printValue renders only http and https webradio URIs as links', () => {
    const script = printValue('Homepage', 'javascript://%0aalert(1)');
    assert.equal(script.tag, undefined);
    assert.equal(script.text, 'javascript://%0aalert(1)');

    assert.equal(printValue('StreamUri', '').tag, undefined);

    const link = printValue('StreamUri', 'https://example.org/stream');
    assert.equal(link.tag, 'a');
    assert.equal(link.attributes.href, 'https://example.org/stream');
});

test('getDisplayTitle avoids duplicate titles and prefixes distinct names', () => {
    assert.equal(tagHelpers.getDisplayTitle('Title', 'Title'), 'Title');
    assert.equal(tagHelpers.getDisplayTitle('', 'Title'), 'Title');
    assert.equal(tagHelpers.getDisplayTitle('Artist', 'Title'), 'Artist: Title');
    assert.equal(tagHelpers.getDisplayTitle('', ''), '');
});
