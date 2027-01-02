"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalOverviewCustomWidget_js */

/**
 * Initializes the modalOverviewCustomWidget
 * @returns {void}
 */
function initModalOverviewCustomWidget() {
    const form = /** @type {HTMLFormElement} */ (elGetById('modalOverviewCustomWidgetForm'));
    submitFormAPI(form, createOverviewCustomWidgetSubmission);
    elGetById('modalOverviewCustomWidgetScriptInput').addEventListener('change', function() {
        selectWidgetScriptChange();
    }, false);
}

/**
 * Opens the add to overview modal for widgets
 * @param {string} type Type of the widget
 * @param {string} [pageId] overview page id
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addCustomOverviewWidget(type, pageId) {
    pageId ??= getCurrentOverviewPageId();
    const modal = elGetById('modalOverviewCustomWidget');
    elGetById('modalOverviewCustomWidgetTitle').textContent = tn('Add widget');
    setData(modal, 'replace', false);
    setData(modal, 'pos', 0);
    setData(modal, 'pageId', pageId);
    setData(modal, 'item', undefined);
    setData(modal, 'type', type);
    elGetById('modalOverviewCustomWidgetNameInput').value = '';
    populateCustomWidgetRefreshEvent('');
    elShowId('modalOverviewCustomWidgetRefresh');
    elShowId('modalOverviewCustomWidgetRefreshEvent');
    elGetById('modalOverviewCustomWidgetRefreshInput').value = '0';
    elGetById('modalOverviewCustomWidgetSizeInput').value = '2x2';
    if (type === 'widget_iframe') {
        elGetById('modalOverviewCustomWidgetUriInput').value = '';
        elClearId('modalOverviewCustomWidgetArgumentsInput');
        elShowId('modalOverviewCustomWidgetIframe');
        elHideId('modalOverviewCustomWidgetScript');
    }
    else {
        elGetById('modalOverviewCustomWidgetScriptInput').value = '';
        selectWidgetScriptChange();
        elHideId('modalOverviewCustomWidgetIframe');
        elShowId('modalOverviewCustomWidgetScript');
    }
    //show modal
    cleanupModalId('modalOverviewCustomWidget');
    uiElements.modalOverviewCustomWidget.show();
}

/**
 * Shows the edit overview widget dialog
 * @param {number} pos overview item position
 * @param {boolean} replace true = replace existing widget, false = duplicate widget
 * @param {string} [pageId] overview page id
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function editOverviewWidget(pos, replace, pageId) {
    pageId ??= getCurrentOverviewPageId();
    elGetById('modalOverviewCustomWidgetTitle').textContent = replace === true ? tn('Edit widget') : tn('Duplicate widget');
    sendAPI('MYMPD_API_OVERVIEW_ITEM_GET', {"pageId": pageId, "pos": pos}, function(obj) {
        const modal = elGetById('modalOverviewCustomWidget');
        const item = obj.result.data;
        setData(modal, 'replace', replace);
        setData(modal, 'pos', pos);
        setData(modal, 'pageId', pageId);
        setData(modal, 'item', item);
        setData(modal, 'type', item.type);
        elGetById('modalOverviewCustomWidgetNameInput').value = item.name ?? '';
        const customWidget = isCustomOverviewWidget(item.type);
        populateCustomWidgetRefreshEvent(item.refreshEvent ?? '');
        if (customWidget === true) {
            elShowId('modalOverviewCustomWidgetRefresh');
            elShowId('modalOverviewCustomWidgetRefreshEvent');
        }
        else {
            elHideId('modalOverviewCustomWidgetRefresh');
            elHideId('modalOverviewCustomWidgetRefreshEvent');
        }
        elGetById('modalOverviewCustomWidgetRefreshInput').value = item.refresh ?? 0;
        elGetById('modalOverviewCustomWidgetSizeInput').value = item.layout?.size ?? '2x2';
        if (item.type === 'widget_iframe') {
            elGetById('modalOverviewCustomWidgetUriInput').value = item.uri ?? '';
            elClearId('modalOverviewCustomWidgetArgumentsInput');
            elShowId('modalOverviewCustomWidgetIframe');
            elHideId('modalOverviewCustomWidgetScript');
        }
        else if (item.type === 'widget_script') {
            elGetById('modalOverviewCustomWidgetScriptInput').value = item.script;
            selectWidgetScriptChange(item.arguments);
            elHideId('modalOverviewCustomWidgetIframe');
            elShowId('modalOverviewCustomWidgetScript');
        }
        else {
            elHideId('modalOverviewCustomWidgetIframe');
            elHideId('modalOverviewCustomWidgetScript');
        }
        cleanupModalId('modalOverviewCustomWidget');
        uiElements.modalOverviewCustomWidget.show();
    }, false);
}

/**
 * Populates the custom widget refresh-event selector.
 * @param {string} selectedEvent selected notification method
 * @returns {void}
 */
function populateCustomWidgetRefreshEvent(selectedEvent) {
    const select = elGetById('modalOverviewCustomWidgetRefreshEventInput');
    elClear(select);
    select.appendChild(elCreateTextTn('option', {"value": ''}, 'None'));
    for (const method of getWebsocketNotificationMethods()) {
        select.appendChild(elCreateText('option', {"value": method}, method));
    }
    select.value = selectedEvent;
}

/**
 * Calls showWidgetScriptArgs for the selected script
 * @param {object} [values] array of values for the script arguments
 * @returns {void}
 */
function selectWidgetScriptChange(values) {
    elClearId('modalOverviewCustomWidgetArgumentsInput');
    const el = elGetById('modalOverviewCustomWidgetScriptInput');
    if (el.selectedIndex > -1) {
        showWidgetScriptArgs(el.options[el.selectedIndex], values);
    }
}

/**
 * Shows the list of arguments and values for the selected script
 * @param {HTMLElement} option selected option from script select
 * @param {object} values Key/value pairs for values for the script arguments
 * @returns {void}
 */
function showWidgetScriptArgs(option, values) {
    if (values === undefined) {
        values = {};
    }
    const args = getData(option, 'arguments');
    const scriptArguments = args !== undefined && Array.isArray(args.arguments)
        ? args.arguments
        : [];
    const list = elGetById('modalOverviewCustomWidgetArgumentsInput');
    scriptArgsToForm(list, scriptArguments, values);
    if (scriptArguments.length === 0) {
        elClear(list);
        list.textContent = tn('No arguments');
    }
}

/**
 * Creates the overview widget save request.
 * @returns {object} API submission
 */
function createOverviewCustomWidgetSubmission() {
    const modal = elGetById('modalOverviewCustomWidget');
    const type = getData(modal, 'type');
    const original = getData(modal, 'item');
    const layout = {"size": getSelectValueId('modalOverviewCustomWidgetSizeInput')};
    let item;
    if (type === 'widget_iframe') {
        item = {
            "type": type,
            "name": elGetById('modalOverviewCustomWidgetNameInput').value,
            "refresh": Number(elGetById('modalOverviewCustomWidgetRefreshInput').value),
            "refreshEvent": getSelectValueId('modalOverviewCustomWidgetRefreshEventInput') ?? '',
            "layout": layout,
            "uri": elGetById('modalOverviewCustomWidgetUriInput').value
        };
    }
    else if (type === 'widget_script') {
        item = {
            "type": "widget_script",
            "name": elGetById('modalOverviewCustomWidgetNameInput').value,
            "refresh": Number(elGetById('modalOverviewCustomWidgetRefreshInput').value),
            "refreshEvent": getSelectValueId('modalOverviewCustomWidgetRefreshEventInput') ?? '',
            "layout": layout,
            "script": getSelectValueId('modalOverviewCustomWidgetScriptInput'),
            "arguments": formToScriptArgs(elGetById('modalOverviewCustomWidgetArgumentsInput'))
        };
    }
    else {
        item = {
            ...original,
            "name": elGetById('modalOverviewCustomWidgetNameInput').value,
            "layout": layout
        };
    }
    return {
        "errorPrefix": 'modalOverviewCustomWidget',
        "requests": [{
            "method": 'MYMPD_API_OVERVIEW_ITEM_SAVE',
            "params": {
                "pageId": getData(modal, 'pageId'),
                "replace": getData(modal, 'replace'),
                "pos": getData(modal, 'pos'),
                "item": item
            }
        }]
    };
}
