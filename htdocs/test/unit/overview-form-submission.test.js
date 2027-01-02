"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { describe, test } = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

/**
 * Copies a value out of a VM context for strict assertions.
 * @param {object} value Value to copy.
 * @returns {object} Plain JSON value.
 */
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

/**
 * Creates an API form submission test context.
 * @param {object} options Element values and dynamic command options.
 * @returns {object} Test context and captured effects.
 */
function createEditor(options) {
    const requests = [];
    const hiddenModals = [];
    const elements = options.elements;
    const modal = { id: options.modalId, data: options.modalData };
    const form = {
        id: options.modalId + 'Form',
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
        app: { current: { view: 'Home' }, views: { Home: {}, LibraryOverview: {} } },
        document: {
            querySelectorAll() {
                return options.optionElements ?? [];
            },
            querySelector(selector) {
                const match = selector.match(/\[name="([^"]+)"\]/);
                return options.optionElements?.find(element => element.name === match?.[1]) ?? null;
            }
        },
        elGetById(id) {
            return elements[id] ?? null;
        },
        getData(element, key) {
            return element.data?.[key];
        },
        getDataId(id, key) {
            return elements[id].data?.[key];
        },
        getSelectValueId(id) {
            return elements[id].value;
        },
        getSelectValue(element) {
            return element.value;
        },
        getCheckboxValue(element) {
            return element.checked;
        },
        boolToStr(value) {
            return value === true ? 'true' : 'false';
        },
        formToScriptArgs() {
            return options.scriptArguments ?? {};
        },
        normalizeRoute(route) {
            return { view: 'Home', ...route };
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
        sendAPI(method, params, callback, onerror) {
            requests.push({ method, params, callback, onerror });
        },
        uiElements: {
            [options.modalId]: {
                hide() {
                    hiddenModals.push(options.modalId);
                }
            }
        }
    });
    loadScript(context, 'views/forms/forms.js');
    loadScript(context, 'dialogs/' + options.script);
    return { context, form, modal, requests, hiddenModals };
}

/**
 * Dispatches the form submit and resolves its API request.
 * @param {object} editor Editor fixture.
 * @returns {object} Submit button fixture.
 */
function submit(editor) {
    const submitter = { dataset: { submitSuccess: 'close' } };
    editor.form.listeners.submit({
        submitter,
        preventDefault() {}
    });
    assert.equal(editor.requests.length, 1);
    editor.requests[0].callback({ result: { message: 'saved' } });
    return submitter;
}

/**
 * Creates a custom widget editor fixture.
 * @param {string} type Widget type.
 * @param {object} [extra] Additional widget state.
 * @returns {object} Editor fixture.
 */
function makeWidgetEditor(type, extra = {}) {
    const elements = {
        modalOverviewCustomWidgetNameInput: { value: 'Widget name' },
        modalOverviewCustomWidgetRefreshInput: { value: '30' },
        modalOverviewCustomWidgetRefreshEventInput: { value: 'player' },
        modalOverviewCustomWidgetSizeInput: { value: '2x3' },
        modalOverviewCustomWidgetUriInput: { value: 'https://example.test/widget' },
        modalOverviewCustomWidgetScriptInput: { value: 'weather' },
        modalOverviewCustomWidgetArgumentsInput: {},
        modalOverviewCustomWidget: {
            data: { type, item: extra.original, pageId: 'page-a', replace: extra.replace, pos: 4 }
        }
    };
    return createEditor({
        modalId: 'modalOverviewCustomWidget',
        script: 'modalOverviewCustomWidget.js',
        elements,
        scriptArguments: { city: 'Helsinki' }
    });
}

/**
 * Creates an overview shortcut editor fixture.
 * @param {string} command Shortcut command.
 * @param {Array<object>} optionElements Dynamic command option controls.
 * @param {object} [overrides] Modal state overrides.
 * @returns {object} Editor fixture.
 */
function makeShortcutEditor(command, optionElements, overrides = {}) {
    const elements = {
        modalOverviewShortcutNameInput: { value: 'Shortcut' },
        modalOverviewShortcutPageInput: { value: 'page-b' },
        modalOverviewShortcutImageInput: { data: { value: '' } },
        modalOverviewShortcutIconInput: { value: 'bi bi-house' },
        modalOverviewShortcutBgcolorInput: { value: '#112233' },
        modalOverviewShortcutColorInput: { value: '#ffffff' },
        modalOverviewShortcutCmdInput: { value: command },
        modalOverviewShortcutCmdOptions: {
            querySelector(selector) {
                const match = selector.match(/\[name="([^"]+)"\]/);
                return optionElements.find(element => element.name === match?.[1]) ?? null;
            }
        },
        modalOverviewShortcut: {
            data: { replace: false, pos: 0, pageId: 'page-a', ...overrides.modalData }
        }
    };
    return createEditor({
        modalId: 'modalOverviewShortcut',
        script: 'modalOverviewShortcut.js',
        elements,
        optionElements,
        modalData: elements.modalOverviewShortcut.data
    });
}

describe('Overview editor form submission', { concurrency: false }, () => {
    test('Custom widget submissions preserve iframe and script payload layouts', () => {
        const iframe = makeWidgetEditor('widget_iframe');
        iframe.context.submitFormAPI(iframe.form, iframe.context.createOverviewCustomWidgetSubmission);
        const iframeSubmitter = submit(iframe);
        assert.equal(iframe.form.noValidate, true);
        assert.equal(iframe.requests[0].method, 'MYMPD_API_OVERVIEW_ITEM_SAVE');
        assert.deepEqual(plain(iframe.requests[0].params), {
            pageId: 'page-a', pos: 4,
            item: {
                type: 'widget_iframe', name: 'Widget name', refresh: 30,
                refreshEvent: 'player', layout: { size: '2x3' },
                uri: 'https://example.test/widget'
            }
        });
        assert.deepEqual(iframe.hiddenModals, ['modalOverviewCustomWidget']);
        assert.equal(iframeSubmitter.waiting, false);

        const script = makeWidgetEditor('widget_script', { replace: true });
        script.context.submitFormAPI(script.form, script.context.createOverviewCustomWidgetSubmission);
        submit(script);
        assert.deepEqual(plain(script.requests[0].params.item), {
            type: 'widget_script', name: 'Widget name', refresh: 30,
            refreshEvent: 'player', layout: { size: '2x3' },
            script: 'weather', arguments: { city: 'Helsinki' }
        });
        assert.equal(script.requests[0].params.replace, true);

        const builtin = makeWidgetEditor('widget_queue', {
            original: { type: 'widget_queue', setting: 'preserve', layout: { size: '1x1' } },
            replace: false
        });
        builtin.context.submitFormAPI(builtin.form, builtin.context.createOverviewCustomWidgetSubmission);
        submit(builtin);
        assert.deepEqual(plain(builtin.requests[0].params.item), {
            type: 'widget_queue', setting: 'preserve', name: 'Widget name',
            layout: { size: '2x3' }
        });
    });

    test('Shortcut saves serialize text, select, and checkbox options and honor add/update pages', () => {
        const optionElements = [
            { name: 'Query', nodeName: 'INPUT', type: 'text', value: 'artist: jazz' },
            { name: 'Modal', nodeName: 'SELECT', value: 'modalSettings' },
            { name: 'newWindow', nodeName: 'INPUT', type: 'checkbox', checked: true }
        ];
        const editor = makeShortcutEditor('openSearch', optionElements);
        editor.context.submitFormAPI(editor.form, editor.context.createOverviewShortcutSubmission);
        submit(editor);
        assert.deepEqual(plain(editor.requests[0].params), {
            pageId: 'page-b', replace: false, pos: 0,
            item: {
                type: 'icon', name: 'Shortcut', icon: 'bi bi-house',
                bgcolor: '#112233', color: '#ffffff', image: '', cmd: 'openSearch',
                options: ['artist: jazz', 'modalSettings', 'true'], layout: { size: '1x1' }
            }
        });

        const updating = makeShortcutEditor('openSearch', [], {
            modalData: { replace: true, pos: 6, pageId: 'page-original' }
        });
        updating.context.submitFormAPI(updating.form, updating.context.createOverviewShortcutSubmission);
        submit(updating);
        assert.equal(updating.requests[0].params.pageId, 'page-original');
        assert.equal(updating.requests[0].params.replace, true);
        assert.equal(updating.requests[0].params.pos, 6);
    });

    test('Shortcut appGoto serializes route navigation without duplicate option payload', () => {
        const view = { name: 'View', value: 'LibraryOverview', data: { route: { view: 'LibraryOverview', profile: 'Wide' } } };
        const profile = { name: 'Profile', nodeName: 'SELECT', value: 'Wide' };
        const fields = [
            view,
            profile,
            { name: 'Filter', value: 'Artist' },
            { name: 'Sort', value: 'Album' },
            { name: 'Offset', value: '10' },
            { name: 'Limit', value: '' },
            { name: 'Tag', value: '["Jazz"]' },
            { name: 'Search', value: 'live' }
        ];
        const editor = makeShortcutEditor('appGoto', fields);
        editor.context.submitFormAPI(editor.form, editor.context.createOverviewShortcutSubmission);
        submit(editor);
        assert.deepEqual(plain(editor.requests[0].params.item), {
            type: 'icon', name: 'Shortcut', icon: 'bi bi-house',
            bgcolor: '#112233', color: '#ffffff', image: '', cmd: 'appGoto',
            options: [], layout: { size: '1x1' },
            route: {
                view: 'LibraryOverview', profile: 'Wide', filter: 'Artist', sort: 'Album',
                offset: 10, tag: ['Jazz'], search: 'live'
            }
        });
    });

    test('Overview editor templates use forms, submit Save once, and keep other buttons inert', () => {
        const widget = fs.readFileSync(path.resolve(__dirname, '../../parts/modals/modalOverviewCustomWidget.html.inc'), 'utf8');
        const shortcut = fs.readFileSync(path.resolve(__dirname, '../../parts/modals/modalOverviewShortcut.html.inc'), 'utf8');
        const widgetScript = fs.readFileSync(path.resolve(__dirname, '../../js/dialogs/modalOverviewCustomWidget.js'), 'utf8');
        const shortcutScript = fs.readFileSync(path.resolve(__dirname, '../../js/dialogs/modalOverviewShortcut.js'), 'utf8');
        for (const [template, formId] of [
            [widget, 'modalOverviewCustomWidgetForm'],
            [shortcut, 'modalOverviewShortcutForm']
        ]) {
            assert.match(template, new RegExp('<form id="' + formId + '" novalidate="novalidate" data-submit-success="close">'));
            assert.match(template, /<button type="submit"[^>]*data-submit-success="close"[^>]*data-phrase="Save"/);
            assert.doesNotMatch(template, /data-href=.*saveOverview/);
            const nonSaveButtons = template.replace(/<button type="submit"[^>]*>[\s\S]*?<\/button>/g, '');
            assert.doesNotMatch(nonSaveButtons, /<button(?![^>]*type="button")[^>]*>/);
        }
        assert.match(widgetScript, /submitFormAPI\(form, createOverviewCustomWidgetSubmission\)/);
        assert.match(shortcutScript, /submitFormAPI\(form, createOverviewShortcutSubmission\)/);
    });
});
