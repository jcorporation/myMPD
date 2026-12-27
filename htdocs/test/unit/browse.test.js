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
const controlCalls = [];
const apiRequests = [];
const searchMatch = { value: 'contains' };
const context = vm.createContext({
    app: {
        current: {
            offset: 20,
            limit: 10,
            search: 'Genre == "Jazz"',
            filter: 'Genre',
            sort: { tag: 'Name', desc: true }
        }
    },
    handleSearchExpression(viewName) {
        controlCalls.push(['parseSearch', viewName]);
    },
    setCheckboxValueId(id, value) {
        controlCalls.push(['setCheckbox', id, value]);
    },
    selectTag(id, selected, value) {
        controlCalls.push(['selectTag', id, selected, value]);
    },
    sendAPIview(method, params, callback, isCurrent) {
        apiRequests.push({ method: method, params: { ...params }, callback: callback, isCurrent: isCurrent });
    },
    elGetById(id) {
        return id.endsWith('SearchMatch') ? searchMatch : null;
    },
    getSelectValue(element) {
        return element.value;
    },
    elShowId(id) {
        controlCalls.push(['show', id]);
    },
    elHideId(id) {
        controlCalls.push(['hide', id]);
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/features/browse.js'), 'utf8');
vm.runInContext(source, context, { filename: 'browse.js' });
const createRadioBrowseParams = vm.runInContext('createRadioBrowseParams', context);
const handleRadioBrowseSearch = vm.runInContext('handleRadioBrowseSearch', context);

test('builds radio browse API parameters from current view state', () => {
    assert.deepEqual(
        { ...createRadioBrowseParams({
            offset: 40,
            limit: 20,
            search: "(Genre == 'Jazz')",
            sort: { tag: 'Name', desc: true }
        }) },
        {
            offset: 40,
            limit: 20,
            expression: "(Genre == 'Jazz')",
            sort: 'Name',
            sortdesc: true
        }
    );
});

test('radio browse search enables the bitrate operator and requests current filters', () => {
    controlCalls.length = 0;
    apiRequests.length = 0;
    context.app.current.filter = 'Bitrate';
    searchMatch.value = 'contains';
    const callback = function() {};

    handleRadioBrowseSearch('Radio', 'MYMPD_API_RADIO_LIST', callback);

    assert.deepEqual(controlCalls, [
        ['parseSearch', 'Radio'],
        ['setCheckbox', 'RadioSortDesc', true],
        ['selectTag', 'RadioSortTagsList', undefined, 'Name'],
        ['show', 'RadioSearchBitrateMatch']
    ]);
    assert.deepEqual(apiRequests, [{
        method: 'MYMPD_API_RADIO_LIST',
        params: {
            offset: 20,
            limit: 10,
            expression: 'Genre == "Jazz"',
            sort: 'Name',
            sortdesc: true
        },
        callback: callback,
        isCurrent: true
    }]);
    assert.equal(searchMatch.value, '>=');
});

test('radio browse search restores contains matching when leaving bitrate filter', () => {
    controlCalls.length = 0;
    apiRequests.length = 0;
    context.app.current.filter = 'Genre';
    searchMatch.value = '>=';

    handleRadioBrowseSearch('Radio', 'MYMPD_API_RADIO_LIST', null);

    assert.equal(searchMatch.value, 'contains');
    assert.deepEqual(controlCalls.at(-1), ['hide', 'RadioSearchBitrateMatch']);
    assert.equal(apiRequests.length, 1);
});
