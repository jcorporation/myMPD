"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const elements = new Map();
const requests = [];
const waitingStates = [];
const cleanedModals = [];
const invalidInputs = [];
const modalAlerts = [];
const hiddenModals = [];
const modalTabs = [];
const highlightedErrors = [];
const modal = { id: 'modalTimer' };
const context = vm.createContext({
    elGetById(id) {
        return elements.get(id);
    },
    sendAPI(method, params, callback, onerror) {
        requests.push({ method, params, callback, onerror });
    },
    cleanupModal(value) {
        cleanedModals.push(value);
    },
    cleanupModalId() {},
    clearFormValidationErrors() {},
    btnWaiting(button, waiting) {
        waitingStates.push({ button, waiting });
    },
    highlightInvalidInput(prefix, response) {
        highlightedErrors.push({ prefix, response });
        return true;
    },
    showModalAlert(response) {
        modalAlerts.push(response);
    },
    setIsInvalidId(id) {
        invalidInputs.push(id);
    },
    setIsInvalid(element) {
        invalidInputs.push(element);
    },
    getCheckboxValueId(id) {
        return elements.get(id).checked;
    },
    getSelectValueId(id) {
        const values = {
            modalTimerIntervalInput: '-2',
            modalTimerIntervalRepeatUnit: '60',
            modalTimerstartHourInput: '10',
            modalTimerstartMinuteInput: '5',
            modalTimerPresetInput: ''
        };
        return values[id];
    },
    getData(element, key) {
        return element.data[key];
    },
    getDataId(id, key) {
        return elements.get(id).data[key];
    },
    getSelectValue(element) {
        return element.value;
    },
    formToScriptArgs() {
        return { repeat: true };
    },
    showModalTab(tabId, footerId) {
        modalTabs.push({ tabId, footerId });
    },
    setDataId() {},
    elCreateText() {
        return {};
    },
    zeroPad(value) {
        return String(value);
    },
    uiElements: {
        modalTimer: {
            hide() {
                hiddenModals.push('modalTimer');
            }
        }
    }
});
loadScript(context, 'views/forms/forms.js');
loadScript(context, 'dialogs/modalTimer.js');

/**
 * Creates the Timer form elements needed by the production initializer.
 * @returns {object} The form associated with the Timer dialog.
 */
function createTimerForm() {
    elements.clear();
    const form = {
        id: 'modalTimerEditTab',
        dataset: {},
        data: { id: 7 },
        listeners: {},
        closest(selector) {
            return selector === 'dialog' ? modal : null;
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        }
    };
    elements.set('modalTimerEditTab', form);
    elements.set('modalTimer', { addEventListener() {} });
    elements.set('modalTimerList', { addEventListener() {} });
    elements.set('modalTimerstartHourInput', { appendChild() {} });
    elements.set('modalTimerstartMinuteInput', { appendChild() {} });
    elements.set('modalTimerVolumeInput', { value: '45', addEventListener() {} });
    elements.set('modalTimerActionInput', {
        selectedIndex: 0,
        value: 'startplay',
        options: [{ parentNode: { data: { value: 'player' } } }],
        addEventListener() {}
    });
    elements.set('modalTimerIntervalInput', { addEventListener() {} });
    elements.set('modalTimerIntervalRepeatInput', {
        value: '2',
        classList: { add() {} }
    });
    elements.set('modalTimerIntervalRepeatUnit', {});
    elements.set('modalTimerNameInput', { value: 'Morning mix' });
    elements.set('modalTimerEnabledInput', { checked: true });
    elements.set('modalTimerstartHourInput', { appendChild() {} });
    elements.set('modalTimerstartMinuteInput', { appendChild() {} });
    elements.set('modalTimerPresetInput', {});
    elements.set('modalTimerPlaylistInput', { data: { value: 'Favorites' } });
    elements.set('modalTimerScriptActionArguments', {});
    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    for (let i = 0; i < weekdays.length; i++) {
        elements.set('modalTimer' + weekdays[i] + 'Btn', { checked: i === 0 });
    }
    context.initModalTimer();
    return form;
}

/**
 * Submits a form fixture through its registered submit handler.
 * @param {object} form Timer form.
 * @returns {void}
 */
function submit(form) {
    form.listeners.submit({
        submitter: { dataset: {} },
        preventDefault() {}
    });
}

/**
 * Copies a value out of the VM context for strict assertions.
 * @param {object} value Value to copy.
 * @returns {object} Plain JSON value.
 */
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

test('Timer editor uses a real form and submits only from its Save button', () => {
    const template = fs.readFileSync(path.resolve(__dirname, '../../parts/modals/modalTimer.html.inc'), 'utf8');
    assert.match(template, /<form id="modalTimerEditTab" class="tab-pane" novalidate="novalidate">/);
    assert.match(template, /<button form="modalTimerEditTab" type="submit"/);
    assert.doesNotMatch(template, /data-href=.*saveTimer/);

    const buttons = Array.from(template.matchAll(/<button\b[^>]*>/g), match => match[0]);
    assert.equal(buttons.length, 4);
    assert.equal(buttons.filter(button => /type="submit"/.test(button)).length, 1);
    assert.equal(buttons.filter(button => /type="button"/.test(button)).length, 3);
});

test('Timer form submits the existing payload and refreshes the list without closing the dialog', () => {
    requests.length = 0;
    waitingStates.length = 0;
    cleanedModals.length = 0;
    hiddenModals.length = 0;
    modalTabs.length = 0;
    const form = createTimerForm();

    submit(form);

    assert.equal(form.noValidate, true);
    assert.strictEqual(cleanedModals[0], modal);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_TIMER_SAVE');
    assert.equal(requests[0].onerror, true);
    assert.deepEqual(plain(requests[0].params), {
        timerid: 7,
        name: 'Morning mix',
        interval: 120,
        enabled: true,
        startHour: 10,
        startMinute: 5,
        weekdays: [true, false, false, false, false, false, false],
        action: 'player',
        subaction: 'startplay',
        volume: 45,
        playlist: 'Favorites',
        preset: '',
        arguments: { repeat: true }
    });
    assert.equal(waitingStates[0].waiting, true);

    requests[0].callback({ result: { message: 'Timer saved successfully' } });

    assert.deepEqual(hiddenModals, []);
    assert.deepEqual(modalTabs, [{ tabId: 'modalTimerListTab', footerId: 'modalTimerListFooter' }]);
    assert.equal(requests[1].method, 'MYMPD_API_TIMER_LIST');
    assert.deepEqual(plain(requests[1].params), { offset: 0, limit: 100 });
    assert.equal(waitingStates.at(-1).waiting, false);
});

test('Timer weekday, action, and repeat interval checks stop submission', () => {
    requests.length = 0;
    invalidInputs.length = 0;
    const form = createTimerForm();

    for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
        elements.get('modalTimer' + day + 'Btn').checked = false;
    }
    submit(form);
    assert.deepEqual(Array.from(invalidInputs), ['modalTimerSunBtn']);

    elements.get('modalTimerMonBtn').checked = true;
    elements.get('modalTimerActionInput').selectedIndex = -1;
    submit(form);
    assert.strictEqual(invalidInputs.at(-1), elements.get('modalTimerActionInput'));

    elements.get('modalTimerActionInput').selectedIndex = 0;
    elements.get('modalTimerIntervalRepeatInput').value = '0';
    submit(form);

    assert.equal(requests.length, 0);
    assert.equal(invalidInputs.length, 2);
});

test('Timer backend field errors use the existing modal prefix and leave the list unchanged', () => {
    requests.length = 0;
    highlightedErrors.length = 0;
    modalAlerts.length = 0;
    modalTabs.length = 0;
    const form = createTimerForm();
    submit(form);
    const response = {
        error: {
            message: 'Invalid timer name',
            data: { path: '$.params.name' }
        }
    };

    requests[0].callback(response);

    assert.equal(highlightedErrors[0].prefix, 'modalTimer');
    assert.strictEqual(highlightedErrors[0].response, response);
    assert.equal(modalAlerts.length, 0);
    assert.deepEqual(modalTabs, []);
    assert.equal(requests.length, 1);
});
