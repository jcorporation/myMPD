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
const printCalls = [];
const context = vm.createContext({
    settings: {
        viewSongs: { fields: ['Title', 'Artist'] }
    },
    printValue(field, value, data) {
        printCalls.push({ field: field, value: value, data: data });
        return { nodeName: '#text', textContent: 'printed:' + value };
    },
    elCreateEmpty(tagName, attributes) {
        return createElement(tagName, attributes);
    },
    elCreateTextTn(tagName, attributes, text) {
        const element = createElement(tagName, attributes);
        element.textContent = text;
        return element;
    },
    elCreateNode(tagName, attributes, child) {
        const element = createElement(tagName, attributes);
        element.appendChild(child);
        return element;
    },
    elCreateNodes(tagName, attributes, children) {
        const element = createElement(tagName, attributes);
        for (const child of children) {
            element.appendChild(child);
        }
        return element;
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/views/viewsTables.js'), 'utf8');
vm.runInContext(source, context, { filename: 'viewsTables.js' });
const tableRow = vm.runInContext('tableRow', context);

/**
 * Creates a small element fixture that tracks appended children.
 * @param {string} tagName Element tag name.
 * @param {object} attributes Element attributes.
 * @returns {object} Minimal element fixture.
 */
function createElement(tagName, attributes) {
    return {
        tagName: tagName,
        attributes: { ...attributes },
        children: [],
        textContent: '',
        appendChild(child) {
            this.children.push(child);
            child.parentNode = this;
            return child;
        },
        cloneNode(deep) {
            const clone = createElement(this.tagName, this.attributes);
            if (deep === true) {
                for (const child of this.children) {
                    clone.appendChild({ ...child });
                }
            }
            return clone;
        }
    };
}

/**
 * Creates an action cell with a child so deep cloning is observable.
 * @returns {object} Action cell fixture.
 */
function createActionCell() {
    const actionCell = createElement('td', { 'data-col': 'Action' });
    actionCell.appendChild({ tagName: 'a', textContent: 'Edit' });
    return actionCell;
}

test('tableRow renders configured columns in regular table layout and appends actions', () => {
    printCalls.length = 0;
    context.settings.viewSongs.fields = ['Title', 'Artist'];
    const row = createElement('tr', {});
    const actionCell = createActionCell();
    const data = { Title: 'Blue Train', Artist: 'John Coltrane' };

    tableRow(row, data, 'Songs', 3, false, actionCell);

    assert.deepEqual(row.children.map(cell => [cell.tagName, cell.attributes['data-col'], cell.children[0]?.textContent ?? '']), [
        ['td', 'Title', 'printed:Blue Train'],
        ['td', 'Artist', 'printed:John Coltrane'],
        ['td', 'Action', 'Edit']
    ]);
    assert.notStrictEqual(row.children[2], actionCell);
    assert.notStrictEqual(row.children[2].children[0], actionCell.children[0]);
    assert.equal(row.children[2].children[0].textContent, 'Edit');
    assert.deepEqual(printCalls.map(call => [call.field, call.value]), [
        ['Title', 'Blue Train'],
        ['Artist', 'John Coltrane']
    ]);
});

test('tableRow renders small-width fields as labeled rows within the configured colspan', () => {
    context.settings.viewSongs.fields = ['Title', 'Artist'];
    const row = createElement('tr', {});
    const actionCell = createActionCell();
    const data = { Title: 'Blue Train', Artist: 'John Coltrane' };

    tableRow(row, data, 'Songs', 3, true, actionCell);

    assert.equal(row.children.length, 2);
    const [contentCell, copiedActionCell] = row.children;
    assert.equal(contentCell.tagName, 'td');
    assert.equal(contentCell.attributes.colspan, 3);
    assert.deepEqual(contentCell.children.map(fieldRow => ({
        label: fieldRow.children[0].textContent,
        field: fieldRow.children[1].attributes['data-col'],
        value: fieldRow.children[1].children[0].textContent
    })), [
        { label: 'Title', field: 'Title', value: 'printed:Blue Train' },
        { label: 'Artist', field: 'Artist', value: 'printed:John Coltrane' }
    ]);
    assert.notStrictEqual(copiedActionCell, actionCell);
    assert.equal(copiedActionCell.children[0].textContent, 'Edit');
});

test('tableRow renders a single field without a redundant label at small widths', () => {
    context.settings.viewSongs.fields = ['Title'];
    const row = createElement('tr', {});
    const actionCell = createActionCell();

    tableRow(row, { Title: 'Blue Train' }, 'Songs', 2, true, actionCell);

    const value = row.children[0].children[0].children[0];
    assert.equal(row.children[0].attributes.colspan, 2);
    assert.equal(value.tagName, 'span');
    assert.deepEqual(Array.from(value.attributes.class), ['col-12']);
    assert.equal(value.attributes['data-col'], 'Title');
    assert.equal(value.children[0].textContent, 'printed:Blue Train');
    assert.equal(row.children[1].children[0].textContent, 'Edit');
    context.settings.viewSongs.fields = ['Title', 'Artist'];
});
