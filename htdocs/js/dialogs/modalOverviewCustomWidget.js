"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalOverviewCustomWidget_js */

/**
 * Initializes the modalHomeWidget
 * @returns {void}
 */
function initModalOverviewCustomWidget() {
    elGetById('modalHomeWidgetScriptInput').addEventListener('change', function() {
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
    const modal = elGetById('modalHomeWidget');
    elGetById('modalHomeWidgetTitle').textContent = tn('Add widget');
    setData(modal, 'replace', false);
    setData(modal, 'oldpos', 0);
    setData(modal, 'pageId', pageId);
    setData(modal, 'item', undefined);
    setData(modal, 'type', type);
    elGetById('modalHomeWidgetNameInput').value = '';
    populateCustomWidgetRefreshEvent('');
    elShowId('modalHomeWidgetRefresh');
    elShowId('modalHomeWidgetRefreshEvent');
    elGetById('modalHomeWidgetRefreshInput').value = '0';
    elGetById('modalHomeWidgetSizeInput').value = '2x2';
    if (type === 'widget_iframe') {
        elGetById('modalHomeWidgetUriInput').value = '';
        elClearId('modalHomeWidgetArgumentsInput');
        elShowId('modalHomeWidgetIframe');
        elHideId('modalHomeWidgetScript');
    }
    else {
        elGetById('modalHomeWidgetScriptInput').value = '';
        selectWidgetScriptChange();
        elHideId('modalHomeWidgetIframe');
        elShowId('modalHomeWidgetScript');
    }
    //show modal
    cleanupModalId('modalHomeWidget');
    uiElements.modalHomeWidget.show();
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
    elGetById('modalHomeWidgetTitle').textContent = replace === true ? 'Edit widget' : 'Duplicate widget';
    sendAPI('MYMPD_API_OVERVIEW_ITEM_GET', {"pageId": pageId, "pos": pos}, function(obj) {
        const modal = elGetById('modalHomeWidget');
        const item = obj.result.data;
        setData(modal, 'replace', replace);
        setData(modal, 'oldpos', pos);
        setData(modal, 'pageId', pageId);
        setData(modal, 'item', item);
        setData(modal, 'type', item.type);
        elGetById('modalHomeWidgetNameInput').value = item.name ?? '';
        const customWidget = isCustomOverviewWidget(item.type);
        populateCustomWidgetRefreshEvent(item.refreshEvent ?? '');
        if (customWidget === true) {
            elShowId('modalHomeWidgetRefresh');
            elShowId('modalHomeWidgetRefreshEvent');
        }
        else {
            elHideId('modalHomeWidgetRefresh');
            elHideId('modalHomeWidgetRefreshEvent');
        }
        elGetById('modalHomeWidgetRefreshInput').value = item.refresh ?? 0;
        elGetById('modalHomeWidgetSizeInput').value = item.layout?.size ?? '2x2';
        if (item.type === 'widget_iframe') {
            elGetById('modalHomeWidgetUriInput').value = item.uri;
            elClearId('modalHomeWidgetArgumentsInput');
            elShowId('modalHomeWidgetIframe');
            elHideId('modalHomeWidgetScript');
        }
        else if (item.type === 'widget_script' || item.type === 'widget') {
            elGetById('modalHomeWidgetScriptInput').value = item.script;
            selectWidgetScriptChange(item.arguments);
            elHideId('modalHomeWidgetIframe');
            elShowId('modalHomeWidgetScript');
        }
        else {
            elHideId('modalHomeWidgetIframe');
            elHideId('modalHomeWidgetScript');
        }
        cleanupModalId('modalHomeWidget');
        uiElements.modalHomeWidget.show();
    }, false);
}

/**
 * Populates the custom widget refresh-event selector.
 * @param {string} selectedEvent selected notification method
 * @returns {void}
 */
function populateCustomWidgetRefreshEvent(selectedEvent) {
    const select = elGetById('modalHomeWidgetRefreshEventInput');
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
    elClearId('modalHomeWidgetArgumentsInput');
    const el = elGetById('modalHomeWidgetScriptInput');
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
    const list = elGetById('modalHomeWidgetArgumentsInput');
    scriptArgsToForm(list, scriptArguments, values);
    if (scriptArguments.length === 0) {
        elClear(list);
        list.textContent = tn('No arguments');
    }
}

/**
 * Saves the home widget
 * @param {Element} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function saveOverviewCustomWidget(target) {
    cleanupModalId('modalHomeWidget');
    btnWaiting(target, true);
    const modal = elGetById('modalHomeWidget');
    const type = getData(modal, 'type');
    const original = getData(modal, 'item');
    const layout = {"size": getSelectValueId('modalHomeWidgetSizeInput')};
    let item;
    if (type === 'widget_iframe') {
        item = {
            "type": type,
            "name": elGetById('modalHomeWidgetNameInput').value,
            "refresh": Number(elGetById('modalHomeWidgetRefreshInput').value),
            "refreshEvent": getSelectValueId('modalHomeWidgetRefreshEventInput') ?? '',
            "layout": layout,
            "uri": elGetById('modalHomeWidgetUriInput').value
        };
    }
    else if (type === 'widget_script' || type === 'widget') {
        item = {
            "type": "widget_script",
            "name": elGetById('modalHomeWidgetNameInput').value,
            "refresh": Number(elGetById('modalHomeWidgetRefreshInput').value),
            "refreshEvent": getSelectValueId('modalHomeWidgetRefreshEventInput') ?? '',
            "layout": layout,
            "script": getSelectValueId('modalHomeWidgetScriptInput'),
            "arguments": formToScriptArgs(elGetById('modalHomeWidgetArgumentsInput'))
        };
    }
    else {
        item = {
            ...original,
            "name": elGetById('modalHomeWidgetNameInput').value,
            "layout": layout
        };
    }
    sendAPI('MYMPD_API_OVERVIEW_ITEM_SAVE', {
        "pageId": getData(modal, 'pageId'),
        "replace": getData(modal, 'replace'),
        "oldpos": getData(modal, 'oldpos'),
        "item": item
    }, modalClose, true);
}
