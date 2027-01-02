"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module overview_js */

const overviewPages = new Map();
const overviewWidgetTypes = new Map();
const overviewWidgetDisposers = new WeakMap();
let overviewWidgetInstanceId = 0;

/**
 * Registers an overview page backed by its own backend collection.
 * @param {object} page page definition
 * @returns {void}
 */
function registerOverviewPage(page) {
    overviewPages.set(page.id, {
        ...page,
        defaults: page.defaults ?? []
    });
}

/**
 * Registers a widget renderer and its optional lifecycle hooks.
 * @param {string} type stable widget type id
 * @param {object} definition widget definition
 * @returns {void}
 */
function registerOverviewWidgetType(type, definition) {
    overviewWidgetTypes.set(type, definition);
}

/**
 * Returns the overview page for the current route, or Home when outside an overview.
 * @returns {string} overview page id
 */
function getCurrentOverviewPageId() {
    return overviewPages.has(app.current.view) ? app.current.view : 'Home';
}

/**
 * Populates the shortcut destination selector with registered overview pages.
 * @param {HTMLSelectElement} select destination selector
 * @param {string} selectedPageId selected page id
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function populateOverviewPageSelect(select, selectedPageId) {
    elClear(select);
    const pages = [...overviewPages].sort((a, b) => tn(a[1].title).localeCompare(tn(b[1].title)));
    for (const [pageId, page] of pages) {
        select.appendChild(elCreateText('option', {"value": pageId}, tn(page.title)));
    }
    select.value = overviewPages.has(selectedPageId) ? selectedPageId : getCurrentOverviewPageId();
}

/**
 * Creates an instance record for a built-in overview widget.
 * @param {string} type widget type id
 * @param {string} [size] layout size override
 * @returns {object} overview item
 */
function createOverviewWidgetItem(type, size) {
    const definition = overviewWidgetTypes.get(type);
    return {
        "type": type,
        "name": tn(definition.title),
        "layout": {"size": size ?? definition.defaultSize ?? '2x2'}
    };
}

/**
 * Loads a page's items and initializes its defaults exactly once.
 * @param {string} pageId page id
 * @returns {void}
 */
function loadOverviewPage(pageId) {
    const page = overviewPages.get(pageId);
    if (page === undefined) {
        return;
    }
    sendAPIview('MYMPD_API_OVERVIEW_ITEM_LIST', {
        "pageId": pageId,
        "offset": 0,
        "limit": 99
    }, function(obj) {
        if (obj.result?.initialized === false) {
            sendAPI('MYMPD_API_OVERVIEW_PAGE_INIT', {
                "pageId": pageId,
                "items": page.defaults
            }, function(initialized) {
                if (app.current.view === pageId) {
                    renderOverviewItems(pageId, initialized.result?.data ?? []);
                }
            }, true);
            return;
        }
        renderOverviewItems(pageId, obj.result?.data ?? []);
    }, false);
}

/**
 * Reloads the visible page after a backend collection change.
 * @param {object} notification websocket notification
 * @returns {void}
 */
function handleOverviewUpdatedNotification(notification) {
    const pageId = notification.params?.pageId;
    if (pageId === app.current.view && overviewPages.has(pageId)) {
        loadOverviewPage(pageId);
    }
}

/**
 * Registers the overview collection notification handler.
 * @returns {void}
 */
function initOverviewNotifications() {
    registerWebsocketNotification('update_overview', handleOverviewUpdatedNotification);
}

/**
 * Initializes page controls and drag/drop behavior.
 * @param {string} pageId page id
 * @returns {void}
 */
function initOverviewPage(pageId) {
    const page = overviewPages.get(pageId);
    const grid = elGetById(page.listId);
    grid.addEventListener('click', function(event) {
        if (!(event.target instanceof Element)) {
            return;
        }
        const card = event.target.closest('.myMPDoverviewItem');
        if (!(card instanceof HTMLElement)) {
            return;
        }
        const data = getData(card, 'item');
        if (data.type === 'icon') {
            overviewShortcutClickHandler(event, card);
            return;
        }

    }, false);
    grid.addEventListener('contextmenu', function(event) {
        if (event.target instanceof Element && event.target.closest('.myMPDoverviewItem') !== null) {
            showContextMenu(event);
        }
    }, false);
    dragAndDropGrid(page.listId);
}

/**
 * Opens the predefined-widget selector for the current overview page.
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function showOverviewWidgetDialog() {
    initOverviewWidgetForm();
    const modal = elGetById('modalOverviewWidget');
    const select = elGetById('modalOverviewWidgetType');
    const sizeSelect = elGetById('modalOverviewWidgetSize');
    const setDefaultSize = function() {
        const definition = overviewWidgetTypes.get(select.value);
        sizeSelect.value = definition?.defaultSize ?? '2x2';
    };
    select.onchange = setDefaultSize;
    elClear(select);
    for (const [type, definition] of overviewWidgetTypes) {
        select.appendChild(elCreateText('option', {"value": type}, tn(definition.title)));
    }
    setDefaultSize();
    setData(modal, 'pageId', getCurrentOverviewPageId());
    uiElements.modalOverviewWidget.show();
}

/**
 * Initializes the predefined-widget form once.
 * @returns {void}
 */
function initOverviewWidgetForm() {
    const form = /** @type {HTMLFormElement} */ (elGetById('modalOverviewWidgetForm'));
    if (form.dataset.apiSubmissionInitialized === 'true') {
        return;
    }
    form.dataset.apiSubmissionInitialized = 'true';
    submitFormAPI(form, createOverviewWidgetSubmission);
}

/**
 * Creates the request to add the selected predefined widget to the overview page.
 * @returns {object|undefined} API submission
 */
function createOverviewWidgetSubmission() {
    const modal = elGetById('modalOverviewWidget');
    const type = getSelectValueId('modalOverviewWidgetType') ?? '';
    if (overviewWidgetTypes.has(type) === false) {
        return undefined;
    }
    return {
        "errorPrefix": 'modalOverviewWidget',
        "requests": [{
            "method": 'MYMPD_API_OVERVIEW_ITEM_SAVE',
            "params": {
                "pageId": getData(modal, 'pageId'),
                "replace": false,
                "pos": 0,
                "item": createOverviewWidgetItem(type, getSelectValueId('modalOverviewWidgetSize') ?? '2x2')
            }
        }]
    };
}

/**
 * Removes subscriptions belonging to an overview page when it becomes inactive.
 * @param {string} pageId page id
 * @returns {void}
 */
function deactivateOverviewPage(pageId) {
    const page = overviewPages.get(pageId);
    if (page === undefined) {
        return;
    }
    const grid = elGetById(page.listId);
    for (const card of grid.querySelectorAll('.myMPDoverviewItem')) {
        unmountOverviewWidget(card);
    }
}

/**
 * Subscribes to a notification for the lifetime of one widget instance.
 * @param {HTMLElement} card widget card
 * @param {string} method notification name
 * @param {Function} handler notification handler
 * @returns {Function} unsubscribe function
 */
function subscribeOverviewWidget(card, method, handler) {
    return subscribeWebsocketNotification(method, function(notification) {
        const item = getData(card, 'item');
        if (card.isConnected === true && app.current.view === getData(card, 'pageId')) {
            handler(card, item, notification);
        }
    });
}

/**
 * Mounts an overview widget and keeps its cleanup callback.
 * @param {HTMLElement} card widget card
 * @param {object} item stored widget item
 * @returns {void}
 */
function mountOverviewWidget(card, item) {
    if (isCustomOverviewWidget(item.type) === true) {
        if (typeof item.refreshEvent === 'string' && item.refreshEvent !== '') {
            overviewWidgetDisposers.set(card, subscribeOverviewWidget(card, item.refreshEvent,
                widget => updateCustomOverviewWidget(widget)));
        }
        return;
    }
    const definition = overviewWidgetTypes.get(item.type);
    if (definition?.mount !== undefined) {
        const subscriptions = [];
        const cleanup = definition.mount(card, item, {
            "subscribe": (method, handler) => {
                const unsubscribe = subscribeOverviewWidget(card, method, handler);
                subscriptions.push(unsubscribe);
                return unsubscribe;
            }
        });
        if (typeof cleanup === 'function' || subscriptions.length > 0) {
            overviewWidgetDisposers.set(card, function() {
                for (const unsubscribe of subscriptions) {
                    unsubscribe();
                }
                cleanup?.();
            });
        }
    }
}

/**
 * Unmounts a widget and releases its notification subscriptions.
 * @param {HTMLElement} card widget card
 * @returns {void}
 */
function unmountOverviewWidget(card) {
    const cleanup = overviewWidgetDisposers.get(card);
    if (cleanup !== undefined) {
        cleanup();
        overviewWidgetDisposers.delete(card);
    }
    const item = getData(card, 'item');
    overviewWidgetTypes.get(item?.type)?.unmount?.(card, item);
}

/**
 * Renders all items from one page collection.
 * @param {string} pageId page id
 * @param {Array<object>} items page items
 * @returns {void}
 */
function renderOverviewItems(pageId, items) {
    const page = overviewPages.get(pageId);
    const grid = elGetById(page.listId);
    unsetUpdateView(grid);
    setData(grid, 'pageId', pageId);
    for (const card of grid.querySelectorAll('.myMPDoverviewItem')) {
        unmountOverviewWidget(card);
    }
    elClear(grid);
    if (items.length === 0) {
        if (pageId === 'Home') {
            const welcome = elCreateNodes('div', {"class": ["col", "px-5", "py-1", "flex-grow-0", "float-start"]}, [
                elCreateNodes('p', {}, [
                    document.createTextNode(tn('Homescreen welcome')),
                    elCreateIcon('span', {"class": ["myMPDicon", "mx-1"]}, 'house-add'),
                    document.createTextNode(' '),
                    elCreateIcon('span', {"class": ["myMPDicon"]}, 'plus-circle')
                ])
            ]);
            setOverviewGridSize(welcome, '3x1', '3x1');
            grid.appendChild(welcome);
        }
        else {
            const emptyState = elCreateNodes('div', {"class": ["col", "px-5", "py-1", "flex-grow-0", "float-start"]}, [
                elCreateTextTn('p', {}, 'Use the Add to overview menu to add widgets and shortcuts.')
            ]);
            setOverviewGridSize(emptyState, '3x1', '3x1');
            grid.appendChild(emptyState);
        }
        return;
    }
    for (let pos = 0; pos < items.length; pos++) {
        const item = items[pos];
        const col = item.type === 'icon'
            ? createOverviewShortcut(item, pos)
            : isCustomOverviewWidget(item.type)
                ? createCustomOverviewWidget(item, pos)
                : createRegisteredOverviewWidget(item, pos);
        if (col === null) {
            continue;
        }
        const card = col.firstElementChild;
        card.classList.add('myMPDoverviewItem');
        card.setAttribute('draggable', 'true');
        setData(card, 'pageId', pageId);
        setData(card, 'pos', pos);
        setData(card, 'item', item);
        setData(card, 'type', item.type === 'icon' ? 'icon' : 'widget');
        card.dataset.overviewWidgetType = item.type === 'icon' ? '' : item.type;
        col.dataset.pos = String(pos);
        grid.appendChild(col);
        if (isCustomOverviewWidget(item.type) === true) {
            updateCustomOverviewWidget(card);
            mountOverviewWidget(card, item);
        }
        else if (item.type !== 'icon') {
            mountOverviewWidget(card, item);
        }
        i18nHtml(card);
        initLinks(card);
    }
    if (items.some(item => item.type === 'builtin.playback.now-playing')) {
        requestCurrentSong();
    }
    populatePresetDropdowns();
    setScrollViewHeight(grid);
}

/**
 * Creates a registered built-in widget from its view template.
 * @param {object} item stored widget item
 * @param {number} pos page position
 * @returns {HTMLElement|null} grid column
 */
function createRegisteredOverviewWidget(item, pos) {
    const definition = overviewWidgetTypes.get(item.type);
    if (definition === undefined) {
        logError('Unknown overview widget type: ' + item.type);
        return null;
    }
    const template = /** @type {HTMLTemplateElement} */ (elGetById(definition.templateId));
    const col = elCreateEmpty('div', {"class": ["col", "px-0", "flex-grow-0", "float-start"]});
    const size = item.layout?.size ?? definition.defaultSize ?? '2x2';
    setOverviewGridSize(col, size, definition.defaultSize ?? '2x2');
    const card = template.content.firstElementChild.cloneNode(true);
    const instanceId = 'overviewWidget' + (++overviewWidgetInstanceId);
    for (const el of [card, ...card.querySelectorAll('[id]')]) {
        if (el.id !== '') {
            el.id += '_' + instanceId;
        }
    }
    card.classList.add('myMPDoverviewWidget');
    card.setAttribute('data-contextmenu', 'overviewWidget');
    setData(card, 'data', item);
    setData(card, 'type', 'widget');
    setData(card, 'pos', pos);
    col.appendChild(card);
    return col;
}

/**
 * Refreshes one widget using its registered implementation.
 * @param {HTMLElement} card widget card
 * @returns {void}
 */
function refreshOverviewWidget(card) {
    const item = getData(card, 'item');
    if (isCustomOverviewWidget(item?.type) === true) {
        updateCustomOverviewWidget(card);
        return;
    }
    overviewWidgetTypes.get(item?.type)?.refresh?.(card, item);
}

/**
 * Refreshes timed script and iframe widgets on the active overview page.
 * @returns {void}
 */
function overviewWidgetsRefresh() {
    const page = overviewPages.get(app.current.view);
    if (page === undefined) {
        return;
    }
    const ts = getTimestamp();
    for (const card of elGetById(page.listId).querySelectorAll('.myMPDcustomOverviewWidgets')) {
        const data = getData(card, 'data');
        const lastUpdate = getData(card, 'lastUpdate');
        if (data.refresh > 0 && lastUpdate + data.refresh < ts) {
            updateCustomOverviewWidget(card);
        }
    }
}
