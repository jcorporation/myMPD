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
 * Creates a form fixture associated with a dialog.
 * @param {string} id Form id.
 * @param {string} modalId Dialog id.
 * @returns {object} Form fixture.
 */
function createForm(id, modalId) {
    return {
        id,
        noValidate: false,
        dataset: {},
        listeners: {},
        modal: { id: modalId },
        closest(selector) {
            return selector === 'dialog' ? this.modal : null;
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        }
    };
}

/**
 * Creates a VM context with the shared API form lifecycle and modal code loaded.
 * @param {string} modalScript Modal script basename.
 * @param {object} elements Form field fixtures.
 * @param {object} options Additional context values.
 * @returns {object} Context and captured API effects.
 */
function createSubmissionContext(modalScript, elements, options = {}) {
    const requests = [];
    const modalAlerts = [];
    const context = vm.createContext({
        elGetById(id) {
            return elements[id];
        },
        getDataId(id, key) {
            return options.dataIds[id + ':' + key];
        },
        getBtnGroupValueId() {
            return options.partition;
        },
        getSelectValueId(id) {
            return options.selectValues[id];
        },
        formToScriptArgs() {
            return options.arguments;
        },
        localSettings: { partition: 'active-partition' },
        cleanupModal() {},
        clearFormValidationErrors() {},
        btnWaiting() {},
        highlightInvalidInput() {
            return false;
        },
        showModalAlert(response) {
            modalAlerts.push(response);
        },
        sendAPI(method, params, callback, onerror) {
            requests.push({ method, params, callback, onerror });
        },
        uiElements: {},
        ...options.globals
    });
    loadScript(context, 'views/forms/forms.js');
    loadScript(context, 'dialogs/' + modalScript);
    return { context, requests, modalAlerts };
}

/**
 * Dispatches a form submit event.
 * @param {object} form Form fixture.
 * @returns {boolean} Whether default submission was prevented.
 */
function submit(form) {
    let prevented = false;
    form.listeners.submit({
        submitter: { dataset: {} },
        preventDefault() {
            prevented = true;
        }
    });
    return prevented;
}

/**
 * Copies VM data to a plain object for assertions.
 * @param {object} value Value to copy.
 * @returns {object} Plain JSON object.
 */
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

describe('Scripts, Trigger, and Variables form submissions', { concurrency: false }, () => {
    test('editor templates use isolated novalidate forms and keep non-save actions out of save flow', () => {
        const modalDirectory = path.resolve(__dirname, '../../parts/modals');
        for (const [filename, formId, editorId, saveCommand] of [
            ['modalScripts.html.inc', 'modalScriptsForm', 'modalScriptsEditTab', 'saveScript'],
            ['modalTrigger.html.inc', 'modalTriggerForm', 'modalTriggerEditTab', 'saveTrigger'],
            ['modalVariables.html.inc', 'modalVariablesForm', 'modalVariablesEditTab', 'setVariables']
        ]) {
            const html = fs.readFileSync(path.join(modalDirectory, filename), 'utf8');
            assert.match(html, new RegExp(`<div[^>]*id="${editorId}"[^>]*>[\\s\\S]*?<form id="${formId}" novalidate="novalidate">`));
            assert.match(html, new RegExp(`<button form="${formId}" type="submit"[^>]*data-phrase="Save">`));
            assert.equal((html.match(/<form\b/g) || []).length, 1);
            assert.equal(html.includes(`"cmd":"${saveCommand}"`), false);
        }

        const scripts = fs.readFileSync(path.join(modalDirectory, 'modalScripts.html.inc'), 'utf8');
        assert.match(scripts, /id="modalScriptAPISubmitBtn" data-phrase="Send"/);
        assert.match(scripts, /<button type="button"[^>]*id="modalScriptAPISubmitBtn"/);
        assert.match(scripts, /id="modalScriptsImportSearchStr"/);
        assert.doesNotMatch(scripts, /<form[^>]*>[\s\S]*?id="modalScriptAPISubmitBtn"/);
        assert.match(scripts, /id="modalScriptsAddAPIcallDropdown">[\s\S]*?<div>[\s\S]*?id="modalScriptsAPIcallSelect"/);
        assert.match(scripts, /id="modalScriptsAddFunctionDropdown">[\s\S]*?<div>[\s\S]*?id="modalScriptsFunctionSelect"/);
        assert.match(scripts, /<button type="button"[^>]*data-href='\{"cmd":"addScriptAPIcall"/);
        assert.match(scripts, /<button type="button"[^>]*data-href='\{"cmd":"addScriptFunction"/);
        const editorFormEnd = scripts.indexOf('</form>', scripts.indexOf('<form id="modalScriptsForm"'));
        assert.ok(editorFormEnd < scripts.indexOf('id="modalScriptsAddAPIcallDropdown"'));
        assert.ok(editorFormEnd < scripts.indexOf('id="modalScriptsAddFunctionDropdown"'));
        assert.match(scripts, /id="modalScriptsContentInput"\s+form="modalScriptsForm"/);
        const scriptsJS = fs.readFileSync(path.resolve(__dirname, '../../js/dialogs/modalScripts.js'), 'utf8');
        const triggerJS = fs.readFileSync(path.resolve(__dirname, '../../js/dialogs/modalTrigger.js'), 'utf8');
        const variablesJS = fs.readFileSync(path.resolve(__dirname, '../../js/dialogs/modalVariables.js'), 'utf8');
        assert.match(scriptsJS, /const form = \/\*\* @type \{HTMLFormElement\} \*\/ \(elGetById\('modalScriptsForm'\)\);\s*submitFormAPI\(form, createScriptSubmission\);/);
        assert.match(triggerJS, /const form = \/\*\* @type \{HTMLFormElement\} \*\/ \(elGetById\('modalTriggerForm'\)\);\s*submitFormAPI\(form, createTriggerSubmission\);/);
        assert.match(variablesJS, /const form = \/\*\* @type \{HTMLFormElement\} \*\/ \(elGetById\('modalVariablesForm'\)\);\s*submitFormAPI\(form, createVariablesSubmission\);/);
    });

    test('Script save preserves metadata, content, and dynamic argument names', () => {
        const form = createForm('modalScriptsForm', 'modalScripts');
        const elements = {
            modalScriptsForm: form,
            modalScriptsArgumentsInput: { options: [{ text: 'path' }, { text: 'recursive' }] },
            modalScriptsScriptInput: { value: 'scan' },
            modalScriptsOrderInput: { value: '17' },
            modalScriptsContentInput: { value: 'return true' }
        };
        const editor = createSubmissionContext('modalScripts.js', elements, {
            dataIds: {
                'modalScriptsEditTab:id': 'old-scan',
                'modalScriptsEditTab:file': '/scripts/scan.lua',
                'modalScriptsEditTab:version': 4
            }
        });
        let refreshed = 0;
        editor.context.showListScripts = () => { refreshed++; };
        editor.context.submitFormAPI(form, editor.context.createScriptSubmission);

        assert.equal(submit(form), true);
        assert.equal(editor.requests.length, 1);
        assert.equal(editor.requests[0].method, 'MYMPD_API_SCRIPT_SAVE');
        assert.equal(editor.requests[0].onerror, true);
        assert.deepEqual(plain(editor.requests[0].params), {
            oldscript: 'old-scan',
            script: 'scan',
            file: '/scripts/scan.lua',
            version: 4,
            order: 17,
            content: 'return true',
            arguments: ['path', 'recursive']
        });
        editor.requests[0].callback({ result: { message: 'saved' } });
        assert.equal(refreshed, 1);
    });

    test('Trigger save preserves selected partition, script, and generated argument values', () => {
        const form = createForm('modalTriggerForm', 'modalTrigger');
        const elements = {
            modalTriggerForm: form,
            modalTriggerScriptArgumentsInput: {},
            modalTriggerNameInput: { value: 'On scan' }
        };
        const editor = createSubmissionContext('modalTrigger.js', elements, {
            dataIds: { 'modalTriggerEditTab:id': 23 },
            selectValues: {
                modalTriggerEventInput: '6',
                modalTriggerScriptInput: 'scan'
            },
            partition: '!all!',
            arguments: { path: '/music', recursive: true }
        });
        let refreshed = 0;
        editor.context.showListTrigger = () => { refreshed++; };
        editor.context.submitFormAPI(form, editor.context.createTriggerSubmission);

        assert.equal(submit(form), true);
        assert.equal(editor.requests.length, 1);
        assert.equal(editor.requests[0].method, 'MYMPD_API_TRIGGER_SAVE');
        assert.equal(editor.requests[0].onerror, true);
        assert.deepEqual(plain(editor.requests[0].params), {
            id: 23,
            name: 'On scan',
            event: 6,
            script: 'scan',
            partition: '!all!',
            arguments: { path: '/music', recursive: true }
        });
        editor.requests[0].callback({ result: { message: 'saved' } });
        assert.equal(refreshed, 1);
    });

    test('Variable save preserves key/value and returns to the refreshed list on success', () => {
        const form = createForm('modalVariablesForm', 'modalVariables');
        const elements = {
            modalVariablesForm: form,
            modalVariablesKeyInput: { value: 'scan_root' },
            modalVariablesValueInput: { value: '/srv/music' }
        };
        const editor = createSubmissionContext('modalVariables.js', elements);
        let refreshed = 0;
        editor.context.showVariablesList = () => { refreshed++; };
        editor.context.submitFormAPI(form, editor.context.createVariablesSubmission);

        assert.equal(submit(form), true);
        assert.equal(editor.requests.length, 1);
        assert.equal(editor.requests[0].method, 'MYMPD_API_SCRIPT_VAR_SET');
        assert.equal(editor.requests[0].onerror, true);
        assert.deepEqual(plain(editor.requests[0].params), {
            key: 'scan_root',
            value: '/srv/music'
        });
        editor.requests[0].callback({ result: { message: 'saved' } });
        assert.equal(refreshed, 1);

        editor.requests.length = 0;
        submit(form);
        editor.requests[0].callback({ error: { message: 'Rejected' } });
        assert.equal(refreshed, 1);
        assert.equal(editor.modalAlerts.length, 1);
    });
});
