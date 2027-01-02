"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

const context = vm.createContext({
    settingsWebuiFields: {
        "pageSize": {
            "defaultValue": 100,
            "contentType": "number",
            "validValues": { "25": 25, "50": 50, "100": 100 }
        },
        "quickActionSize": {
            "defaultValue": 1.4,
            "contentType": "number",
            "minimum": 0,
            "exclusiveMinimum": true,
            "validate": { "cmd": "validateFloatEl", "options": [] }
        },
        "gridSize": {
            "defaultValue": 175,
            "contentType": "number",
            "integer": true,
            "minimum": 1,
            "maximum": 9007199254740991,
            "validate": { "cmd": "validatePositiveUintEl", "options": [] }
        },
        "enabled": { "defaultValue": true, "inputType": "checkbox" },
        "theme": {
            "defaultValue": "dark",
            "validValues": { "dark": "Dark", "light": "Light" }
        },
        "dynamicChoice": {
            "defaultValue": "stored",
            "validValues": {}
        },
        "color": {
            "defaultValue": "#000000",
            "validate": { "cmd": "validateColorEl", "options": [] }
        },
        "image": {
            "defaultValue": "",
            "validate": { "cmd": "validatePlistEl", "options": [] }
        }
    }
});
loadScript(context, 'app/settings.js');
const validateWebuiSettings = vm.runInContext('validateWebuiSettings', context);

test('Web UI settings validation uses declared types, ranges, and valid values', () => {
    const settings = {
        "webuiSettings": {
            "pageSize": 50,
            "quickActionSize": 0.75,
            "gridSize": 200,
            "enabled": false,
            "theme": "light",
            "dynamicChoice": "custom",
            "color": "#abcdef",
            "image": "cover.jpg",
            "serverExtension": "preserved"
        }
    };

    validateWebuiSettings(settings);

    assert.deepEqual(JSON.parse(JSON.stringify(settings.webuiSettings)), {
        "pageSize": 50,
        "quickActionSize": 0.75,
        "gridSize": 200,
        "enabled": false,
        "theme": "light",
        "dynamicChoice": "custom",
        "color": "#abcdef",
        "image": "cover.jpg",
        "serverExtension": "preserved"
    });
});

test('checkbox settings only accept boolean values', () => {
    for (const value of ['true', 'false', 0, 1, null]) {
        const settings = { "webuiSettings": { "enabled": value } };
        validateWebuiSettings(settings);
        assert.equal(settings.webuiSettings.enabled, true);
    }
    for (const value of [true, false]) {
        const settings = { "webuiSettings": { "enabled": value } };
        validateWebuiSettings(settings);
        assert.equal(settings.webuiSettings.enabled, value);
    }
});

test('invalid Web UI values reset to their declared defaults', () => {
    const settings = {
        "webuiSettings": {
            "pageSize": 75,
            "quickActionSize": 0,
            "gridSize": 1.5,
            "enabled": "false",
            "theme": "unknown",
            "dynamicChoice": 42,
            "color": "blue",
            "image": "../cover.jpg"
        }
    };

    validateWebuiSettings(settings);

    assert.deepEqual(JSON.parse(JSON.stringify(settings.webuiSettings)), {
        "pageSize": 100,
        "quickActionSize": 1.4,
        "gridSize": 175,
        "enabled": true,
        "theme": "dark",
        "dynamicChoice": "stored",
        "color": "#000000",
        "image": ""
    });
});
