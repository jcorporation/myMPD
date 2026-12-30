"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const menuInstances = new Map();
const filterCalls = [];
const context = vm.createContext({
    elCreateEmpty(tagName, attributes) {
        return createElement(tagName, attributes);
    },
    elCreateNodes(tagName, attributes, children) {
        const element = createElement(tagName, attributes);
        for (const child of children) {
            element.appendChild(child);
        }
        return element;
    },
    elCreateText(tagName, attributes, text) {
        const element = createElement(tagName, attributes);
        element.textContent = text;
        return element;
    },
    elCreateTextTn(tagName, attributes, text) {
        const element = createElement(tagName, attributes);
        element.textContent = text;
        return element;
    },
    setData(element, key, value) {
        element.data[key] = value;
    },
    getData(element, key) {
        return element.data[key] ?? element.attributes['data-' + key];
    },
    tn(phrase) {
        return phrase;
    },
    MympdBootstrap: {
        Menu: {
            getOrCreateInstance(element) {
                if (!menuInstances.has(element)) {
                    menuInstances.set(element, { hideCount: 0, toggleCount: 0 });
                }
                const instance = menuInstances.get(element);
                return {
                    hide() {
                        instance.hideCount++;
                    },
                    toggle() {
                        instance.toggleCount++;
                    }
                };
            }
        }
    },
    Event: class {
        constructor(type) {
            this.type = type;
        }
    },
    window: {
        filterOptions(...args) {
            filterCalls.push(args);
        }
    },
    userAgentData: { isMobile: false },
    domCache: { body: { style: {} } }
});
loadScript(context, 'views/components/customElements.js');
const setSelectSearch = vm.runInContext('setSelectSearch', context);

/**
 * Creates a small DOM-like element with sibling tracking and event listeners.
 * @param {string} tagName Element tag name.
 * @param {object} attributes Initial attributes.
 * @returns {object} Minimal element fixture.
 */
function createElement(tagName, attributes = {}) {
    const element = {
        tagName: tagName,
        attributes: { ...attributes },
        children: [],
        data: {},
        listeners: {},
        classes: Array.isArray(attributes.class) ? [...attributes.class] : [],
        style: {},
        textContent: '',
        classList: {
            add(...names) {
                element.classes.push(...names);
            },
            contains(name) {
                return element.classes.includes(name);
            }
        },
        setAttribute(name, value) {
            this.attributes[name] = value;
        },
        getAttribute(name) {
            return this.attributes[name] ?? null;
        },
        addEventListener(type, callback) {
            this.listeners[type] = callback;
        },
        appendChild(child) {
            this.children.push(child);
            child.parentNode = this;
            return child;
        },
        querySelectorAll(selector) {
            return selector === '.menu-item'
                ? this.children.filter(child => child.classes.includes('menu-item'))
                : [];
        },
        remove() {
            if (this.parentNode) {
                const index = this.parentNode.children.indexOf(this);
                if (index >= 0) {
                    this.parentNode.children.splice(index, 1);
                }
            }
        },
        dispatchEvent(event) {
            this.dispatchedEvents.push(event);
        },
        dispatchedEvents: []
    };
    Object.defineProperty(element, 'nextElementSibling', {
        get() {
            if (this.parentNode === undefined) {
                return null;
            }
            const siblings = this.parentNode.children;
            return siblings[siblings.indexOf(this) + 1] ?? null;
        }
    });
    return element;
}

/**
 * Installs the searchable-select behavior on an input fixture.
 * @param {boolean} readOnly Whether the input has the readonly attribute.
 * @returns {{input: object, parent: object}} Input and parent fixtures.
 */
function createSelect(readOnly = false) {
    menuInstances.clear();
    filterCalls.length = 0;
    const parent = createElement('div', { class: ['sm:col-8'] });
    parent.insertBefore = function(element, reference) {
        const index = reference === null ? this.children.length : this.children.indexOf(reference);
        this.children.splice(index, 0, element);
        element.parentNode = this;
        return element;
    };
    const input = createElement('input', readOnly ? { readonly: 'readonly' } : {});
    input.data['cb-filter'] = 'filterOptions';
    input.data['cb-filter-options'] = ['library', 'album'];
    input.value = 'Initial label';
    parent.appendChild(input);
    setSelectSearch(input);
    return { input: input, parent: parent };
}

test('searchable select stores values, invokes its filter callback, and dispatches change on selection', () => {
    const { input } = createSelect();
    assert.equal(input.data.value, 'Initial label');

    input.setValue('album-id', 'Album title');
    assert.equal(input.value, 'Album title');
    assert.equal(input.data.value, 'album-id');

    input.filterInput.value = 'jazz';
    input.filterInput.listeners.keyup({ target: input.filterInput });
    assert.deepEqual(filterCalls, [['library', 'album', 'jazz']]);

    input.addFilterResult('Album title', 'album-id');
    input.addFilterResultPlain('Untranslated value');
    assert.equal(input.filterResult.children[0], input.filterInput);
    assert.deepEqual(input.filterResult.children.slice(1).map(item => item.textContent), ['Album title', 'Untranslated value']);
    assert.ok(input.filterResult.children.slice(1).every(item => item.tagName === 'button' && item.classes.includes('menu-item')));

    let prevented = false;
    let stopped = false;
    const selected = input.filterResult.children[1];
    input.filterResult.listeners.click({
        target: selected,
        preventDefault() {
            prevented = true;
        },
        stopPropagation() {
            stopped = true;
        }
    });

    assert.equal(input.value, 'Album title');
    assert.equal(input.data.value, 'album-id');
    assert.equal(prevented, true);
    assert.equal(stopped, true);
    assert.deepEqual(input.dispatchedEvents.map(event => event.type), ['change']);
    assert.equal(menuInstances.get(input.nextElementSibling).hideCount, 1);

    input.clearFilterResults();
    assert.deepEqual(input.filterResult.children, [input.filterInput]);
});

test('readonly searchable select toggles its menu and typing updates the stored input value', () => {
    const { input } = createSelect(true);

    input.listeners.keyup({ target: { value: 'typed value' } });
    assert.equal(input.data.value, 'typed value');

    let prevented = false;
    let stopped = false;
    input.listeners.click({
        target: input,
        preventDefault() {
            prevented = true;
        },
        stopPropagation() {
            stopped = true;
        }
    });

    assert.equal(prevented, true);
    assert.equal(stopped, true);
    assert.equal(menuInstances.get(input.nextElementSibling).toggleCount, 1);
});

