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
const settingsElements = Object.create(null);
const context = vm.createContext({
    bgImageValues: [
        { value: '', text: 'None' },
        { value: '/assets/mympd-background-dark.svg', text: 'Default image dark' },
        { value: '/assets/mympd-background-light.svg', text: 'Default image light' }
    ],
    tn(value) {
        return `translated:${value}`;
    },
    getSelectValue(element) {
        return element.value;
    },
    elGetById(id) {
        return settingsElements[id];
    },
    getData(element, attribute) {
        return element['myMPD-' + attribute];
    },
    setData(element, attribute, value) {
        element['myMPD-' + attribute] = value;
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/dialogs/modalSettings.js'), 'utf8');
vm.runInContext(source, context, { filename: 'modalSettings.js' });
const getBgImageText = vm.runInContext('getBgImageText', context);
const eventChangeTheme = vm.runInContext('eventChangeTheme', context);

/**
 * Creates a Set-backed classList fixture.
 * @returns {object} Class list fixture.
 */
function createClassList() {
    const classes = new Set();
    return {
        add(name) {
            classes.add(name);
        },
        remove(name) {
            classes.delete(name);
        },
        contains(name) {
            return classes.has(name);
        }
    };
}

/**
 * Creates a settings input fixture with its surrounding form container.
 * @returns {object} Input fixture.
 */
function createThemeInput() {
    return {
        parentNode: {
            parentNode: { classList: createClassList() }
        }
    };
}

/**
 * Installs background image and color fields for theme-transition tests.
 * @param {string} bgImage Background image value.
 * @returns {object} Background image and color field fixtures.
 */
function prepareThemeInputs(bgImage) {
    const bgImageInput = createThemeInput();
    bgImageInput.value = bgImage;
    bgImageInput['myMPD-value'] = bgImage;
    settingsElements.modalSettingsBgImageInput = bgImageInput;
    settingsElements.modalSettingsBgColorInput = createThemeInput();
    return { bgImageInput: bgImageInput, bgColorInput: settingsElements.modalSettingsBgColorInput };
}

test('getBgImageText translates the empty background selection', () => {
    assert.equal(getBgImageText(''), 'translated:None');
});

test('getBgImageText resolves configured backgrounds and preserves custom values', () => {
    assert.equal(getBgImageText('/assets/mympd-background-dark.svg'), 'Default image dark');
    assert.equal(getBgImageText('/assets/mympd-background-light.svg'), 'Default image light');
    assert.equal(getBgImageText('covers/custom-background.jpg'), 'covers/custom-background.jpg');
});

test('theme changes select matching default images and colors', () => {
    const { bgImageInput, bgColorInput } = prepareThemeInputs('/assets/mympd-background-dark.svg');

    eventChangeTheme({ target: { value: 'light' } });

    assert.equal(bgColorInput.value, '#ffffff');
    assert.equal(bgImageInput.value, 'Default image light');
    assert.equal(bgImageInput['myMPD-value'], '/assets/mympd-background-light.svg');
    assert.equal(bgImageInput.parentNode.parentNode.classList.contains('d-none'), false);

    eventChangeTheme({ target: { value: 'dark' } });

    assert.equal(bgColorInput.value, '#060708');
    assert.equal(bgImageInput.value, 'Default image dark');
    assert.equal(bgImageInput['myMPD-value'], '/assets/mympd-background-dark.svg');
});

test('theme changes preserve custom backgrounds and hide inputs for auto theme', () => {
    const { bgImageInput, bgColorInput } = prepareThemeInputs('covers/custom-background.jpg');

    eventChangeTheme({ target: { value: 'light' } });
    assert.equal(bgColorInput.value, '#ffffff');
    assert.equal(bgImageInput.value, 'covers/custom-background.jpg');
    assert.equal(bgImageInput['myMPD-value'], 'covers/custom-background.jpg');

    eventChangeTheme({ target: { value: 'auto' } });
    assert.equal(bgColorInput.value, '#060708');
    assert.equal(bgImageInput['myMPD-value'], 'covers/custom-background.jpg');
    assert.equal(bgColorInput.parentNode.parentNode.classList.contains('d-none'), true);
    assert.equal(bgImageInput.parentNode.parentNode.classList.contains('d-none'), true);
});
