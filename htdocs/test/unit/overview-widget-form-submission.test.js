"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

/**
 * Creates the built-in widget editor test fixture.
 * @returns {object} VM context, elements, and recorded API effects.
 */
function createEditor() {
    const requests = [];
    const hiddenModals = [];
    const elements = {};
    const modal = {
        id: 'modalOverviewWidget',
        data: {},
        show() {},
        hide() {
            hiddenModals.push(this.id);
        }
    };
    const form = {
        id: 'modalOverviewWidgetForm',
        dataset: { submitSuccess: 'close' },
        listeners: {},
        closest(selector) {
            return selector === 'dialog' ? modal : null;
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        }
    };
    const context = vm.createContext({
        app: { current: { view: 'LibraryOverview' } },
        elGetById(id) {
            return elements[id] ?? null;
        },
        elClear(element) {
            element.options = [];
            element.value = '';
        },
        elCreateText(tag, attributes, text) {
            return { tag, ...attributes, text };
        },
        getData(element, key) {
            return element.data?.[key];
        },
        getSelectValueId(id) {
            return elements[id].value;
        },
        setData(element, key, value) {
            element.data ??= {};
            element.data[key] = value;
        },
        tn(text) {
            return text;
        },
        cleanupModal() {},
        clearFormValidationErrors() {},
        btnWaiting(button, waiting) {
            button.waiting = waiting;
        },
        highlightInvalidInput() {
            return false;
        },
        showModalAlert() {},
        sendAPI(method, params, callback) {
            requests.push({ method, params, callback });
        },
        uiElements: {
            modalOverviewWidget: {
                show() {},
                hide() {
                    hiddenModals.push('modalOverviewWidget');
                }
            }
        }
    });
    elements.modalOverviewWidget = modal;
    elements.modalOverviewWidgetForm = form;
    elements.modalOverviewWidgetType = {
        options: [],
        value: '',
        appendChild(option) {
            this.options.push(option);
            this.value ||= option.value;
        }
    };
    elements.modalOverviewWidgetSize = { value: '1x1' };
    loadScript(context, 'views/forms/forms.js');
    loadScript(context, 'views/screens/overview/overview.js');
    return { context, elements, form, requests, hiddenModals };
}

test('built-in Add Overview Widget uses one form binding and preserves the save payload', () => {
    const editor = createEditor();
    vm.runInContext("registerOverviewPage({id: 'LibraryOverview', title: 'Library', listId: 'LibraryOverviewList'});", editor.context);
    vm.runInContext("registerOverviewWidgetType('builtin.test', {title: 'Test widget', defaultSize: '2x3'});", editor.context);

    vm.runInContext('showOverviewWidgetDialog(); showOverviewWidgetDialog();', editor.context);
    assert.equal(editor.form.noValidate, true);
    assert.equal(Object.keys(editor.form.listeners).length, 1);
    editor.elements.modalOverviewWidgetType.value = 'builtin.test';
    editor.elements.modalOverviewWidgetSize.value = '3x2';
    assert.equal(vm.runInContext('createOverviewWidgetSubmission().errorPrefix', editor.context), 'modalOverviewWidget');

    const submitter = { dataset: { submitSuccess: 'close' } };
    editor.form.listeners.submit({
        submitter,
        preventDefault() {}
    });

    assert.equal(editor.requests.length, 1);
    assert.equal(editor.requests[0].method, 'MYMPD_API_OVERVIEW_ITEM_SAVE');
    assert.deepEqual(JSON.parse(JSON.stringify(editor.requests[0].params)), {
        pageId: 'LibraryOverview',
        replace: false,
        pos: 0,
        item: {
            type: 'builtin.test',
            name: 'Test widget',
            layout: { size: '3x2' }
        }
    });
    editor.requests[0].callback({ result: {} });
    assert.deepEqual(editor.hiddenModals, ['modalOverviewWidget']);
    assert.equal(submitter.waiting, false);
});

test('built-in Add Overview Widget template submits as a novalidate form with Cancel inert', () => {
    const template = fs.readFileSync(path.resolve(__dirname, '../../parts/modals/modalOverviewWidget.html.inc'), 'utf8');
    assert.match(template, /<form id="modalOverviewWidgetForm" novalidate="novalidate" data-submit-success="close">/);
    assert.match(template, /<button type="submit"[^>]*data-submit-success="close"[^>]*data-phrase="Add"/);
    assert.match(template, /<button type="button"[^>]*data-phrase="Cancel"/);
    assert.match(template, /id="modalOverviewWidgetType"[^>]*data-validation-path="type"/);
    assert.match(template, /id="modalOverviewWidgetSize"[^>]*data-validation-path="size"/);
    assert.doesNotMatch(template, /data-href=.*saveOverviewWidget/);
});
