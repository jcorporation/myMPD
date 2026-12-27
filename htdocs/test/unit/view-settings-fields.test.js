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
const context = vm.createContext({
    dragEl: undefined,
    document: { createTextNode(text) { return { textContent: text }; } },
    tn(phrase) { return phrase; },
    elCreateNodes(tag, attributes, children) { return createUiElement(tag, attributes, children); },
    elCreateIcon(tag, attributes, icon) { return createUiElement(tag, attributes, [], { icon: icon }); },
    elCreateText(tag, attributes, text) { return createUiElement(tag, attributes, [], { textContent: text }); },
    elCreateTextTn(tag, attributes, text) { return createUiElement(tag, attributes, [], { textContent: text }); },
    elCreateEmpty(tag, attributes) { return createUiElement(tag, attributes); },
    elClear(element) { element.children.length = 0; },
    settings: {
        tagList: ['Artist', 'Album'],
        tagListAlbum: ['Album', 'Artist', 'Disc'],
        albumMode: 'simple',
        viewBrowseDatabaseTagList: { fields: ['Value', 'Missing'] }
    },
    features: {
        featTags: false,
        featDbAdded: true,
        featStickers: false,
        featLike: true,
        featRating: true,
        featStickerAdv: false,
        featLyrics: false
    },
    stickerListAll: ['like', 'rating'],
    stickerListSongs: ['like', 'rating'],
    albumFields: ['Date'],
    webradioFields: ['Bitrate'],
    Element: class Element {}
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/views/viewSettingsFields.js'), 'utf8');
vm.runInContext(source, context, { filename: 'viewSettingsFields.js' });
const setFields = vm.runInContext('setFields', context);
const filterFields = vm.runInContext('filterFields', context);
const fieldClick = vm.runInContext('fieldClick', context);
const createFieldItem = vm.runInContext('createFieldItem', context);
const setFieldsStickers = vm.runInContext('setFieldsStickers', context);
const setViewOptions = vm.runInContext('setViewOptions', context);
const updateAvailableFieldOptions = vm.runInContext('updateAvailableFieldOptions', context);
const dragFieldList = vm.runInContext('dragFieldList', context);
const dragAndDropFieldList = vm.runInContext('dragAndDropFieldList', context);

/**
 * Creates a minimal DOM element fixture for view-field settings tests.
 * @param {string} tag Element tag name.
 * @param {object} attributes Element attributes.
 * @param {Array} [children] Child nodes.
 * @param {object} [extra] Additional element properties.
 * @returns {object} Element fixture.
 */
function createUiElement(tag, attributes, children = [], extra = {}) {
    return {
        tag,
        attributes,
        children,
        listeners: {},
        ...extra,
        appendChild(child) {
            this.children.push(child);
            return child;
        },
        addEventListener(type, handler) {
            this.listeners[type] = handler;
        },
        getAttribute(name) {
            return name === 'data-field' ? this.attributes?.['data-field'] ?? null : this.attributes?.[name] ?? null;
        }
    };
}

class ListItem {
    constructor(name) {
        this.name = name;
        this.parent = null;
        this.nodeName = 'LI';
        this.classList = {
            values: new Set(),
            add(value) { this.values.add(value); },
            remove(value) { this.values.delete(value); }
        };
    }

    getBoundingClientRect() {
        return { top: 10, height: 20 };
    }

    get parentNode() {
        return this.parent;
    }

    closest(selector) {
        return selector === 'li' ? this : selector === 'ul' ? this.parent : null;
    }

    get previousElementSibling() {
        const index = this.parent.items.indexOf(this);
        return this.parent.items[index - 1] ?? null;
    }

    get nextElementSibling() {
        const index = this.parent.items.indexOf(this);
        return this.parent.items[index + 1] ?? null;
    }

    getAttribute(name) {
        return name === 'data-action' ? this.action : null;
    }

    remove() {
        this.parent.items.splice(this.parent.items.indexOf(this), 1);
    }
}

class FieldList {
    constructor(items) {
        this.items = items;
        for (const item of items) {
            item.parent = this;
        }
    }

    closest() {
        return null;
    }

    addEventListener(type, handler) {
        this.listeners ??= {};
        this.listeners[type] = handler;
    }

    insertBefore(item, before) {
        item.remove();
        const index = before === null ? this.items.length : this.items.indexOf(before);
        this.items.splice(index, 0, item);
    }
}

test('setFields returns the database tag fields without adding unrelated columns', () => {
    assert.deepEqual(Array.from(setFields('BrowseDatabaseTagList')), ['Value', 'Thumbnail']);
});

test('setFields adds view-specific columns and sorts the song-field list', () => {
    assert.deepEqual(Array.from(setFields('QueueCurrent')), [
        'Added', 'Album', 'Artist', 'AudioFormat', 'Duration', 'Filetype', 'Last-Modified',
        'Pos', 'Priority', 'Thumbnail', 'Title'
    ]);
});

test('setFieldsStickers respects disabled sticker capabilities', () => {
    context.features.featStickers = true;
    context.features.featLike = false;
    context.features.featRating = true;
    context.features.featStickerAdv = true;
    const fields = [];

    setFieldsStickers(fields, ['like', 'rating', 'playCount']);

    assert.deepEqual(fields, ['rating', 'playCount', 'userDefinedSticker']);
    context.features.featStickers = false;
    context.features.featLike = true;
    context.features.featStickerAdv = false;
});

test('createFieldItem carries the field name and translated action labels', () => {
    const item = createFieldItem('Artist');

    assert.equal(item.tag, 'li');
    assert.equal(item.attributes['data-field'], 'Artist');
    assert.equal(item.attributes.draggable, 'true');
    assert.equal(item.children[0].textContent, 'Artist');
    assert.equal(item.children[1].children[0].attributes.title, 'Remove');
});

test('filterFields removes stored fields that are no longer available', () => {
    filterFields('BrowseDatabaseTagList');
    assert.deepEqual(Array.from(context.settings.viewBrowseDatabaseTagList.fields), ['Value']);
});

test('setViewOptions adds available fields and updates options after selection', () => {
    const form = createUiElement('form', {});
    form.querySelectorAll = selector => {
        const list = form.children.find(child => Array.from(child.attributes.class ?? []).includes('myMPDfieldsEnabled'));
        return selector === '.myMPDfieldsEnabled > li' ? list.children : [];
    };
    form.querySelector = selector => form.children.find(child =>
        Array.from(child.attributes.class ?? []).includes(selector.slice(1))
    ) ?? null;

    setViewOptions('BrowseDatabaseTagList', form, { fields: ['Value'] });

    const enabledList = form.children.find(child => Array.from(child.attributes.class ?? []).includes('myMPDfieldsEnabled'));
    const available = form.querySelector('.myMPDfieldsAvailable');
    assert.equal(enabledList.children[0].attributes['data-field'], 'Value');
    assert.deepEqual(available.children.map(option => option.attributes.value), ['', 'Thumbnail']);

    available.value = 'Thumbnail';
    available.listeners.change();
    assert.deepEqual(enabledList.children.map(item => item.attributes['data-field']), ['Value', 'Thumbnail']);
    assert.deepEqual(available.children.map(option => option.attributes.value), ['']);
    updateAvailableFieldOptions('BrowseDatabaseTagList', form);
    assert.deepEqual(available.children.map(option => option.attributes.value), ['']);
});

test('dragFieldList marks the dragged item and sets move behavior', () => {
    const list = new FieldList([new ListItem('Artist')]);
    dragFieldList(list);
    const item = list.items[0];
    const target = new context.Element();
    target.closest = selector => selector === 'li' ? item : null;
    const transfer = {
        effectAllowed: '',
        setDragImage() {}
    };

    list.listeners.dragstart({ target: target, dataTransfer: transfer });

    assert.equal(item.classList.values.has('myMPDopacity05'), true);
    assert.equal(transfer.effectAllowed, 'move');
    assert.equal(context.dragEl, item);
});

test('dragAndDropFieldList reorders a dragged field at the target midpoint', () => {
    const list = new FieldList([new ListItem('Artist'), new ListItem('Album'), new ListItem('Title')]);
    dragAndDropFieldList(list);
    const dragged = list.items[0];
    const target = list.items[2];
    const dragTarget = new context.Element();
    dragTarget.closest = selector => selector === 'li' ? dragged : null;
    let dragImageSet = false;
    list.listeners.dragstart({
        target: dragTarget,
        dataTransfer: {
            setDragImage() { dragImageSet = true; },
            effectAllowed: ''
        }
    });
    const dropTarget = new context.Element();
    dropTarget.closest = selector => selector === 'li' ? target : null;
    let prevented = false;
    list.listeners.drop({
        target: dropTarget,
        clientY: 15,
        preventDefault() { prevented = true; }
    });

    assert.equal(dragImageSet, true);
    assert.equal(prevented, true);
    assert.deepEqual(list.items.map(item => item.name), ['Album', 'Artist', 'Title']);
    list.listeners.dragend();
    assert.equal(context.dragEl, undefined);
});

test('fieldClick moves selected fields up and down in their list', () => {
    const list = new FieldList([new ListItem('Artist'), new ListItem('Album'), new ListItem('Title')]);
    const item = list.items[1];
    const button = new context.Element();
    button.nodeName = 'BUTTON';
    button.closest = function(selector) {
        return selector === 'li' ? item : null;
    };
    button.getAttribute = function() {
        return 'up';
    };
    const event = {
        target: button,
        preventDefault() {},
        stopPropagation() {}
    };

    fieldClick(event, 'QueueCurrent');
    assert.deepEqual(list.items.map(entry => entry.name), ['Album', 'Artist', 'Title']);

    button.getAttribute = () => 'down';
    fieldClick(event, 'QueueCurrent');
    assert.deepEqual(list.items.map(entry => entry.name), ['Artist', 'Album', 'Title']);
});
