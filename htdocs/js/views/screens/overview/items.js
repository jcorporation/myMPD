"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module overviewItems_js */

/**
 * Moves an overview item
 * @param {number} oldPos Old item position
 * @param {number} newPos New item position
 * @param {string} [pageId] overview page id
 * @returns {void}
 */
function moveOverviewItem(oldPos, newPos, pageId = getCurrentOverviewPageId()) {
    sendAPI('MYMPD_API_OVERVIEW_ITEM_MOVE', {
        "pageId": pageId,
        "from": oldPos,
        "to": newPos
    }, null, false);
}

/**
 * Handles clicks on overview shortcuts
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function overviewShortcutClickHandler(event, target) {
    if (event.target instanceof HTMLElement &&
        (event.target.classList.contains("myMPDwidgetTitle") ||
        event.target.classList.contains("card-footer") ||
        event.target.classList.contains("badge")))
    {
        showContextMenu(event);
        return;
    }
    // card-body
    const href = getData(target, 'href');
    if (href !== undefined) {
        parseCmd(event, href);
    }
}

/**
 * Returns the friendly type of an overview shortcut
 * @param {string} cmd the command
 * @param {string} action action of the command
 * @returns {string} friendly type
 */
function getOverviewShortcutType(cmd, action) {
    switch(cmd) {
        case 'appGoto':
        case 'execScriptFromOptions':
        case 'openExternalLink':
        case 'openModal':
            return typeFriendly[cmd];
        default:
            return typeFriendly[action];
    }
}

/**
 * Checks whether an item is a user-configurable overview widget
 * @param {string} type overview widget type
 * @returns {boolean} true if it is a user-configurable widget type
 */
function isCustomOverviewWidget(type) {
    switch(type) {
        case 'widget_script':
        case 'widget_iframe':
            return true;
        default:
            return false;
    }
}

/**
 * Sets the responsive grid span for an overview item
 * @param {HTMLElement} col overview item wrapper
 * @param {string} size Size in columns x rows
 * @param {string} defaultSize Fallback size
 * @returns {void}
 */
function setOverviewGridSize(col, size, defaultSize) {
    const match = typeof size === 'string' ? /^([1-4])x([1-4])$/.exec(size) : null;
    const dimensions = match ?? /^([1-4])x([1-4])$/.exec(defaultSize);
    if (dimensions === null) {
        col.dataset.overviewColumns = '2';
        col.dataset.overviewRows = '2';
        return;
    }
    col.dataset.overviewColumns = dimensions[1];
    col.dataset.overviewRows = dimensions[2];
}

/**
 * Updates the widget by calling the script
 * @param {HTMLElement | ChildNode} card Widget to populate
 * @returns {void}
 */
function updateCustomOverviewWidget(card) {
    setIconClass(card.querySelector('a[data-action="refreshWidget"]'), 'arrow-repeat');
    const data = getData(card, 'data');
    switch(data.type) {
        case 'widget_script':
            return updateScriptWidget(card, data);
        case 'widget_iframe':
            return updateOverviewIframeWidget(card, data);
        // no default
    }
}

/**
 * Updates the iFrame widget
 * @param {HTMLElement | ChildNode} card Widget to refresh
 * @param {object} data Widget data
 * @returns {void}
 */
function updateOverviewIframeWidget(card, data) {
    const body = card.querySelector('.card-body');
    const iframe = body.firstElementChild;
    setData(card, 'lastUpdate', getTimestamp());
    setTimeout(function() {
        setIconClass(card.querySelector('a[data-action="refreshWidget"]'), 'arrow-clockwise');
    }, 200);
    if (iframe) {
        iframe.src = data.uri;
    }
    else {
        body.appendChild(elCreateEmpty('iframe', {'src': data.uri, 'class': ["myMPDwidgetIframe"]}));
    }
}

/**
 * Creates a custom overview widget
 * @param {object} data Widget data
 * @param {number} pos Widget position
 * @returns {HTMLElement} Created widget wrapped in col
 */
function createCustomOverviewWidget(data, pos) {
    const col = elCreateEmpty('div', {"class": ["col", "px-0", "flex-grow-0", "float-start"]});
    const size = data.layout?.size ?? '2x2';
    setOverviewGridSize(col, size, '2x2');
    const card = elCreateNodes('div', {"data-contextmenu": "overviewWidget", "class": ["card", "myMPDcustomOverviewWidgets", "myMPDcustomOverviewWidget" + size, "bg-secondary", "rounded-4"], "draggable": "true"},
        [
            elCreateNodes('div', {'class': ["myMPDwidgetTitle", "py-3", "px-5", "mb-0"]}, [
                document.createTextNode(data.name),
                elCreateIcon('a', {'href':'#', 'data-title-phrase': 'Reload', 'title': tn('Reload'), 'data-action': 'refreshWidget', 'class': ["myMPDicon", "float-end"]}, 'arrow-clockwise')
            ]),
            elCreateEmpty('div', {'class': ["card-body", "overflow-auto", "myMPDwidgetIframeContent", "p-0", "rounded-bottom"]})
        ]
    );
    setData(card, 'type', 'widget');
    setData(card, 'pos', pos);
    setData(card, 'data', data);
    col.appendChild(card);
    return col;
}

/**
 * Creates an overview shortcut
 * @param {object} data Shortcut data
 * @param {number} pos Item position
 * @returns {HTMLElement} Created shortcut wrapped in col
 */
function createOverviewShortcut(data, pos) {
    const shortcutType = getOverviewShortcutType(data.cmd, data.options[0]);
    const actionType = friendlyActions[data.cmd];

    if (data.cmd !== 'appGoto') {
        const opt0 = data.options[0];
        const opt1 = [];
        // convert array to [opt0, [opt1,...]] and parse
        if (data.options[1] !== undefined) {
            for (let j = 1; j < data.options.length; j++) {
                opt1.push(data.cmd === 'openExternalLink' ? convertType(data.options[j]) : data.options[j]);
            }
        }
        data.options = [opt0, opt1];
    }

    const col = elCreateEmpty('div', {"class": ["col", "px-0", "flex-grow-0", "float-start"]});
    setOverviewGridSize(col, data.layout?.size ?? '1x1', '1x1');
    const card = elCreateEmpty('div', {"data-contextmenu": "overviewShortcut", "class": ["card", "myMPDoverviewShortcuts", "py-0"], "draggable": "true",
        "title": tn(shortcutType) + ':' + smallSpace + data.name +
        '\n' + tn(actionType)});

    setData(card, 'type', 'icon');
    setData(card, 'name', data.name);
    setData(card, 'href', {"cmd": data.cmd, "options": data.cmd === 'appGoto' ? [data.route] : data.options});
    setData(card, 'pos', pos);
    const cardBody = elCreateEmpty('div', {"class": ["card-body", "myMPDclickable"]});
    const cardIcon = elCreateIcon('div', {"class": ["myMPDicon", "rounded", "myMPDclickable", "myMPDcardIcon"]}, data.icon);
    if ((data.image ?? '') !== '') {
        cardIcon.style.backgroundImage = getCssImageUri(data.image);
    }
    if ((data.bgcolor ?? '') !== '') {
        cardIcon.style.backgroundColor = data.bgcolor;
    }
    if (data.color !== '' &&
        data.color !== undefined)
    {
        cardIcon.style.color = data.color;
    }
    cardBody.appendChild(cardIcon);
    cardBody.appendChild(
        elCreateIcon('div', {"class": ["badge", "myMPDicon", "myMPDiconSm", "myMPDclickable", "myMPDoverviewShortcutBadge"],
            "data-title": "Edit", "title": tn('Edit')}, actionIcons[data.cmd] ?? 'music-note-beamed')
    );
    card.appendChild(cardBody);
    card.appendChild(
        elCreateText('div', {"class": ["card-footer", "p-3", "myMPDclickable"]}, data.name)
    );
    col.appendChild(card);
    return col;
}
