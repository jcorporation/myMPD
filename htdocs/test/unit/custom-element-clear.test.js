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
let clearButton;
const context = vm.createContext({
    elCreateIcon() {
        clearButton = {
            classList: { add() {} },
            style: {},
            listeners: {},
            addEventListener(type, callback) {
                this.listeners[type] = callback;
            }
        };
        return clearButton;
    },
    elHide(element) {
        element.hidden = true;
    },
    elShow(element) {
        element.hidden = false;
    },
    KeyboardEvent: class {
        constructor(type, options) {
            this.type = type;
            this.key = options.key;
        }
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/ui/customElements.js'), 'utf8');
vm.runInContext(source, context, { filename: 'customElements.js' });
const setInputClear = vm.runInContext('setInputClear', context);

/**
 * Creates a minimal input fixture for the production clear-control helper.
 * @param {string} value Initial input value.
 * @param {string | null} clearEvent Optional event emitted after clearing.
 * @returns {object} Input and captured events.
 */
function createClearInput(value, clearEvent) {
    const dispatchedEvents = [];
    const input = {
        value: value,
        listeners: {},
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        },
        classList: {
            add() {},
            contains() {
                return false;
            }
        },
        parentNode: {
            classList: {
                contains() {
                    return false;
                }
            },
            insertBefore() {}
        },
        nextElementSibling: null,
        getAttribute(name) {
            return name === 'data-clear-event' ? clearEvent : null;
        },
        dispatchEvent(event) {
            dispatchedEvents.push(event);
            this.listeners[event.type]?.(event);
        }
    };
    setInputClear(input);
    return { input: input, dispatchedEvents: dispatchedEvents };
}

test('clear button tracks input visibility and clears the value on mouseup', () => {
    const { input, dispatchedEvents } = createClearInput('', 'keyup');
    assert.equal(clearButton.hidden, true);

    input.value = 'search query';
    input.listeners.keyup();
    assert.equal(clearButton.hidden, false);

    let prevented = false;
    let propagationStopped = false;
    clearButton.listeners.click({
        preventDefault() {
            prevented = true;
        },
        stopPropagation() {
            propagationStopped = true;
        }
    });
    assert.equal(prevented, true);
    assert.equal(propagationStopped, true);

    clearButton.listeners.mouseup({ target: { previousElementSibling: input } });
    assert.equal(input.value, '');
    assert.equal(clearButton.hidden, true);
    assert.equal(dispatchedEvents.length, 1);
    assert.equal(dispatchedEvents[0].type, 'keyup');
    assert.equal(dispatchedEvents[0].key, 'Enter');
});

test('clear button hides after clearing without dispatching an event when none is configured', () => {
    const { input, dispatchedEvents } = createClearInput('value', null);

    clearButton.listeners.mouseup({ target: { previousElementSibling: input } });

    assert.equal(input.value, '');
    assert.equal(clearButton.hidden, true);
    assert.deepEqual(dispatchedEvents, []);
});
