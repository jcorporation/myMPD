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
const instances = new Map();
const calls = [];
const popoverBodies = [];
const context = vm.createContext({
    document: {
        querySelectorAll() { return []; },
        querySelector() { return null; }
    },
    MympdBootstrap: {
        Popover: class Popover {
            constructor(target, options) {
                this.target = target;
                this.options = options;
                this.tip = { querySelector() { return { replaceWith() {} }; } };
                instances.set(target, this);
                calls.push(['construct', options]);
            }
            static getInstance(target) { return instances.get(target) ?? null; }
            show() { calls.push(['show', this.target]); }
            hide() { calls.push(['hide', this.target]); }
        }
    },
    tn(value) { return 'translated:' + value; },
    elCreateEmpty(tag, attributes) {
        const body = {
            tag,
            attributes,
            listeners: {},
            addEventListener(type, handler) { this.listeners[type] = handler; }
        };
        popoverBodies.push(body);
        return body;
    },
    getData(target, key) { return target.data[key]; },
    parseCmd(...args) { calls.push(['parseCmd', ...args]); },
    parseCmdFromJSON(...args) { calls.push(['parseCmdFromJSON', ...args]); }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/ui/popover.js'), 'utf8');
vm.runInContext(source, context, { filename: 'popover.js' });
const showPopover = vm.runInContext('showPopover', context);
const createPopoverInit = vm.runInContext('createPopoverInit', context);
const createPopoverSimple = vm.runInContext('createPopoverSimple', context);
const createPopoverClickHandler = vm.runInContext('createPopoverClickHandler', context);

test('showPopover shows an existing instance and ignores blocked targets', () => {
    calls.length = 0;
    const target = {
        getAttribute() { return null; },
        classList: { contains() { return false; } }
    };
    const instance = new context.MympdBootstrap.Popover(target, {});
    calls.length = 0;

    showPopover(target, 'Actions', () => {});
    assert.deepEqual(calls, [['show', target]]);

    const blocked = {
        getAttribute() { return 'existing-popover'; },
        classList: { contains() { return false; } }
    };
    showPopover(blocked, 'Actions', () => {});
    assert.deepEqual(calls, [['show', target]]);
    assert.equal(instance.target, target);
});

test('createPopoverInit preserves the supplied title and explicit placement', () => {
    calls.length = 0;
    const target = {};

    createPopoverInit(target, 'Actions', 'right');

    assert.equal(calls[0][0], 'construct');
    assert.equal(calls[0][1].title, 'Actions');
    assert.equal(calls[0][1].placement, 'right');
    assert.equal(calls[0][1].trigger, 'manual');
});

test('createPopoverSimple replaces the popover body and wires its callback', () => {
    popoverBodies.length = 0;
    let insertedHandler;
    const target = {
        addEventListener(type, handler) {
            if (type === 'inserted.bs.popover') insertedHandler = handler;
        }
    };
    const callbackCalls = [];

    createPopoverSimple(target, 'Actions', (...args) => callbackCalls.push(args));
    insertedHandler();

    assert.deepEqual(callbackCalls[0], [target, popoverBodies[0]]);
    assert.deepEqual(Array.from(popoverBodies[0].attributes.class), ['popover-body', 'px-0']);
    assert.equal(typeof popoverBodies[0].listeners.click, 'function');
});

test('popover links dispatch commands and close the visible popover', () => {
    calls.length = 0;
    let clickHandler;
    const body = { addEventListener(type, handler) { if (type === 'click') clickHandler = handler; } };
    createPopoverClickHandler(body);
    let prevented = false;
    let stopped = false;
    const event = {
        target: { nodeName: 'A', data: { href: { cmd: 'openModal' } } },
        preventDefault() { prevented = true; },
        stopPropagation() { stopped = true; }
    };

    clickHandler(event);

    assert.equal(calls[0][0], 'parseCmd');
    assert.equal(calls[0][2].cmd, 'openModal');
    assert.equal(prevented, true);
    assert.equal(stopped, true);
});
