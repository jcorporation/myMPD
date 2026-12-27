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
let resetButton;
let resetHandler;
const context = vm.createContext({
    elCreateIcon() {
        resetButton = {
            classList: { add() {} },
            addEventListener(type, callback) {
                if (type === 'click') {
                    resetHandler = callback;
                }
            }
        };
        return resetButton;
    },
    getData(input, key) {
        return key === 'default' ? input.defaultValue : undefined;
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/ui/customElements.js'), 'utf8');
vm.runInContext(source, context, { filename: 'customElements.js' });
const setInputReset = vm.runInContext('setInputReset', context);

/**
 * Creates an input fixture and installs the production reset-control helper.
 * @param {string | undefined} defaultValue Configured reset value.
 * @param {string | null} placeholder Input placeholder fallback.
 * @returns {object} Input and parent fixtures.
 */
function createResetInput(defaultValue, placeholder) {
    const input = {
        value: 'current value',
        defaultValue: defaultValue,
        classList: {
            add() {},
            contains() {
                return false;
            }
        },
        getAttribute(name) {
            return name === 'placeholder' ? placeholder : null;
        }
    };
    const parentNode = {
        appended: null,
        appendChild(button) {
            this.appended = button;
        },
        insertBefore() {}
    };
    input.parentNode = parentNode;
    input.nextElementSibling = null;
    setInputReset(input);
    return { input: input, parentNode: parentNode };
}

/**
 * Invokes the registered reset click handler.
 * @param {object} input Input fixture to reset.
 * @returns {object} Event propagation results.
 */
function clickReset(input) {
    let prevented = false;
    let propagationStopped = false;
    resetHandler({
        target: { previousElementSibling: input },
        preventDefault() {
            prevented = true;
        },
        stopPropagation() {
            propagationStopped = true;
        }
    });
    return { prevented: prevented, propagationStopped: propagationStopped };
}

test('reset button restores the configured default value before the placeholder', () => {
    const { input, parentNode } = createResetInput('default value', 'hint');

    assert.equal(parentNode.appended, resetButton);
    assert.deepEqual(clickReset(input), { prevented: true, propagationStopped: true });
    assert.equal(input.value, 'default value');
});

test('reset button falls back to the placeholder and then to an empty value', () => {
    const withPlaceholder = createResetInput(undefined, 'hint').input;
    clickReset(withPlaceholder);
    assert.equal(withPlaceholder.value, 'hint');

    const withoutPlaceholder = createResetInput(undefined, null).input;
    clickReset(withoutPlaceholder);
    assert.equal(withoutPlaceholder.value, '');
});
