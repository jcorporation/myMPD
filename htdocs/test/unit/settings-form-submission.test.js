"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const { describe, test } = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const requests = [];
const storedSettings = [];
const modalAlerts = [];
const waitingStates = [];
const hiddenModals = [];
const refreshedSettings = [];
const inputValues = {
    modalSettingsVolumeMinInput: { value: '5' },
    modalSettingsSmartplsIntervalInput: { value: '2' },
    modalSettingsMaxElementsPerPageInput: { value: '80' },
    modalSettingsBrowserFlagInput: { checked: false },
    modalSettingsStreamUriInput: { value: 'http://stream.example' },
    modalSettingsMpdStreamPortInput: { value: '0' }
};
const tagLists = {
    modalSettingsGeneratePlsTagsList: ['Album'],
    modalSettingsEnabledTagsList: ['Artist', 'Album'],
    modalSettingsSearchTagsList: ['Title'],
    modalSettingsBrowseTagsList: ['Genre']
};
let storageError = false;
const modal = { id: 'modalSettings' };
const context = vm.createContext({
    defaults: { "PARTITION_MPD_STREAM_PORT": 6600 },
    settingsFields: {
        volumeMin: { inputType: 'text', contentType: 'number' },
        smartplsInterval: { inputType: 'text', contentType: 'number' }
    },
    settingsWebuiFields: {
        maxElementsPerPage: { inputType: 'text', contentType: 'number' }
    },
    settingsLocalFields: {
        browserFlag: { inputType: 'checkbox' }
    },
    settingsPartitionFields: {
        streamUri: { inputType: 'text' },
        mpdStreamPort: { inputType: 'text', contentType: 'number' }
    },
    localSettings: { browserFlag: true },
    localStorage: {
        setItem(key, value) {
            if (storageError === true) {
                throw new Error('storage blocked');
            }
            storedSettings.push([key, String(value)]);
        }
    },
    elGetById(id) {
        return inputValues[id] ?? {
            querySelectorAll() {
                return (tagLists[id] ?? []).map(name => ({ name: name }));
            }
        };
    },
    ucFirst(value) {
        return value.charAt(0).toUpperCase() + value.slice(1);
    },
    getCheckboxValue(element) {
        return element.checked;
    },
    getSelectValue(element) {
        return element.value;
    },
    getData(element, key) {
        return element['myMPD-' + key];
    },
    getBtnGroupValueId(id) {
        return id === 'modalSettingsFeedbackGroup' ? 'rating' : 'albumart';
    },
    validateWebuiSettings() {},
    sendAPIpartition(partition, method, params, callback, onerror) {
        requests.push({ partition, method, params, callback, onerror });
    },
    sendAPI(method, params, callback, onerror) {
        requests.push({ method, params, callback, onerror });
    },
    cleanupModal() {},
    clearFormValidationErrors() {},
    btnWaiting(button, waiting) {
        waitingStates.push({ button, waiting });
    },
    logError() {},
    highlightInvalidInput() {
        return false;
    },
    showModalAlert(response) {
        modalAlerts.push(response);
    },
    getSettings(callback) {
        refreshedSettings.push(callback);
    },
    parseSettings() {},
    uiElements: {
        modalSettings: {
            hide() {
                hiddenModals.push('modalSettings');
            }
        }
    }
});
loadScript(context, 'views/forms/forms.js');
loadScript(context, 'dialogs/modalSettings.js');

/**
 * Creates a form fixture associated with the Settings dialog.
 * @returns {object} Form fixture.
 */
function createSettingsForm() {
    const form = {
        id: 'modalSettingsForm',
        noValidate: false,
        dataset: { submitSuccess: 'close' },
        listeners: {},
        closest(selector) {
            return selector === 'dialog' ? modal : null;
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        }
    };
    context.submitFormAPI(form, context.createModalSettingsSubmission);
    return form;
}

/**
 * Submits through the Settings form lifecycle.
 * @param {object} form Settings form fixture.
 * @param {object} submitter Submit button fixture.
 * @returns {void}
 */
function submit(form, submitter) {
    form.listeners.submit({
        submitter,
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

describe('Settings form submission', { concurrency: false }, () => {
test('Settings submission preserves payload conversions and Apply stays open after both saves', () => {
    requests.length = 0;
    storedSettings.length = 0;
    hiddenModals.length = 0;
    refreshedSettings.length = 0;
    const form = createSettingsForm();
    const applyButton = { dataset: { submitSuccess: 'keep-open' } };

    submit(form, applyButton);

    assert.equal(form.noValidate, true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].partition, 'default');
    assert.equal(requests[0].method, 'MYMPD_API_SETTINGS_SET');
    assert.equal(requests[0].onerror, true);
    assert.deepEqual(plain(requests[0].params), {
        volumeMin: 5,
        smartplsInterval: 7200,
        webuiSettings: {
            maxElementsPerPage: 80,
            feedback: 'rating',
            dynamicBackground: 'albumart'
        },
        smartplsGenerateTagList: 'Album',
        tagList: 'Artist,Album',
        tagListSearch: 'Title',
        tagListBrowse: 'Genre'
    });
    assert.equal(requests.length, 1);
    assert.deepEqual(storedSettings, [['browserFlag', 'false']]);

    requests[0].callback({ result: { message: 'settings saved' } });
    assert.equal(requests.length, 2);
    assert.equal(requests[1].partition, undefined);
    assert.equal(requests[1].method, 'MYMPD_API_PARTITION_SAVE');
    assert.deepEqual(plain(requests[1].params), {
        streamUri: 'http://stream.example',
        mpdStreamPort: 6600
    });
    requests[1].callback({ result: { message: 'partition saved' } });

    assert.deepEqual(hiddenModals, []);
    assert.equal(refreshedSettings.length, 1);
    assert.equal(waitingStates.at(-1).waiting, false);
});

test('Settings interval unit conversion preserves an empty numeric value for backend validation', () => {
    requests.length = 0;
    storedSettings.length = 0;
    hiddenModals.length = 0;
    refreshedSettings.length = 0;
    inputValues.modalSettingsSmartplsIntervalInput.value = '';
    const form = createSettingsForm();

    submit(form, { dataset: {} });

    assert.equal(requests.length, 1);
    assert.equal(requests[0].params.smartplsInterval, null);
    inputValues.modalSettingsSmartplsIntervalInput.value = '2';
});

test('Settings Save closes only after the partition save succeeds', () => {
    requests.length = 0;
    hiddenModals.length = 0;
    refreshedSettings.length = 0;
    const form = createSettingsForm();

    submit(form, { dataset: {} });
    requests[0].callback({ result: { message: 'settings saved' } });
    assert.deepEqual(hiddenModals, []);
    assert.equal(refreshedSettings.length, 0);

    requests[1].callback({ error: { message: 'partition save failed' } });
    assert.deepEqual(hiddenModals, []);
    assert.equal(refreshedSettings.length, 0);
    assert.equal(modalAlerts.at(-1).error.message, 'partition save failed');

    requests.length = 0;
    submit(form, { dataset: {} });
    requests[0].callback({ result: { message: 'settings saved' } });
    assert.deepEqual(hiddenModals, []);
    requests[1].callback({ result: { message: 'partition saved' } });
    assert.deepEqual(hiddenModals, ['modalSettings']);
    assert.equal(refreshedSettings.length, 1);
});

test('Settings storage failure displays the modal error and dispatches no API requests', () => {
    requests.length = 0;
    modalAlerts.length = 0;
    storageError = true;
    const form = createSettingsForm();

    submit(form, { dataset: {} });

    storageError = false;
    assert.equal(requests.length, 0);
    assert.equal(modalAlerts.length, 1);
    assert.equal(modalAlerts[0].error.message, 'Can not save browser specific settings to localStorage');
});
});
