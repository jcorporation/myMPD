"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

const routes = [];
const context = vm.createContext({
    document: {
        createElement() {
            return {};
        }
    },
    appGoto(route) {
        routes.push({ ...route });
    },
    createSearchExpression(_container, tag, operator, query) {
        assert.equal(tag, 'any');
        assert.equal(operator, 'contains');
        return 'compiled:' + query;
    },
    elGetById() {
        return null;
    },
    registerOverviewWidgetType() {},
    overviewPages: new Map([
        ['LibraryOverview', { defaults: [] }],
        ['PlaybackOverview', { defaults: [] }]
    ]),
    createOverviewWidgetItem() {
        return {};
    },
    logWarn() {}
});
loadScript(context, 'views/forms/validation.js');
loadScript(context, 'views/forms/forms.js');
loadScript(context, 'views/screens/overview/widgetDefinitions.js');

/**
 * Creates a minimal form fixture that records the submit listener.
 * @returns {object} Form fixture.
 */
function createForm() {
    return {
        noValidate: false,
        listeners: {},
        querySelectorAll() {
            return [];
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        }
    };
}

test('overview search submits through JavaScript and allows an empty query', () => {
    routes.length = 0;
    const form = createForm();
    const input = { value: '   ' };
    const card = {
        querySelector(selector) {
            return selector === '[data-overview-role="searchForm"]' ? form : input;
        }
    };

    context.card = card;
    context.item = { type: 'builtin.library.search' };
    vm.runInContext('mountLibraryOverviewWidget(card, item, {})', context);

    let prevented = false;
    form.listeners.submit({ preventDefault() { prevented = true; } });

    assert.equal(form.noValidate, true);
    assert.equal(prevented, true);
    assert.deepEqual(routes, [{ "view": 'LibrarySearch', "filter": 'any', "search": '' }]);

    input.value = '  Bowie  ';
    form.listeners.submit({ preventDefault() {} });
    assert.deepEqual(routes[1], { "view": 'LibrarySearch', "filter": 'any', "search": 'compiled:Bowie' });
});
