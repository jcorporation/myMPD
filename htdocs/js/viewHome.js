"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewHome_js */

/**
 * Handles home
 * @returns {void}
 */
function handleHome() {
    sendAPIview("MYMPD_API_HOME_ICON_LIST", {
        "offset": 0,
        "limit": 100
    }, parseHomeIcons, false);
}

/**
 * Moves a home icon
 * @param {number} oldPos Old icon pos
 * @param {number} newPos New icon pos
 * @returns {void}
 */
function homeMoveIcon(oldPos, newPos) {
    sendAPI("MYMPD_API_HOME_ICON_MOVE", {
        "from": oldPos,
        "to": newPos
    }, null, false);
}

/**
 * Click event handler for home icons
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewHomeClickHandler(event, target) {
    if (event.target instanceof HTMLElement &&
        (event.target.classList.contains("card-title") ||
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
 * Returns the friendly type of the home icon
 * @param {string} cmd the command
 * @param {string} action action of the command
 * @returns {string} friendly type
 */
function getHomeIconType(cmd, action) {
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
 * Checks the type of a home screen element
 * @param {string} type Home widget type
 * @returns {boolean} true if it is a home widget type, else false
 */
function isHomeWidget(type) {
    switch(type) {
        case 'widget':
        case 'widget_script':
        case 'widget_iframe':
            return true;
        default:
            return false;
    }
}

/**
 * Sets the responsive grid span for a home item
 * @param {HTMLElement} col Home item wrapper
 * @param {string} size Size in columns x rows
 * @param {string} defaultSize Fallback size
 * @returns {void}
 */
function setHomeGridSize(col, size, defaultSize) {
    const match = typeof size === 'string' ? /^([1-4])x([1-4])$/.exec(size) : null;
    const dimensions = match ?? /^([1-4])x([1-4])$/.exec(defaultSize);
    if (dimensions === null) {
        col.dataset.homeColumns = '2';
        col.dataset.homeRows = '2';
        return;
    }
    col.dataset.homeColumns = dimensions[1];
    col.dataset.homeRows = dimensions[2];
}

/**
 * Parses the MYMPD_API_HOME_ICON_LIST response
 * @param {object} obj jsonrpc response object
 * @returns {void}
 */
function parseHomeIcons(obj) {
    widgetRefresh.length = 0;
    const cardContainer = elGetById('HomeList');
    unsetUpdateView(cardContainer);
    const cols = cardContainer.querySelectorAll('.col');
    if (cols.length === 0) {
        // remove warning messages
        elClear(cardContainer);
    }
    if (obj.result && obj.result.returnedEntities === 0) {
        elClear(cardContainer);
        const div = elCreateNodes('div', {"class": ["px-5", "py-1"]}, [
            elCreateTextTn('h3', {}, 'Homescreen'),
            elCreateNodes('p', {}, [
                document.createTextNode(tn('Homescreen welcome')),
                elCreateIcon('span', {"class": ["myMPDicon", "mx-1"]}, 'house-add'),
                document.createTextNode(' '),
                elCreateIcon('span', {"class": ["myMPDicon"]}, 'plus-circle')
            ])
        ]);
        cardContainer.appendChild(div);
        return;
    }

    if (checkResult(obj, cardContainer, undefined) === false) {
        return;
    }

    for (let i = 0; i < obj.result.returnedEntities; i++) {
        const col = isHomeWidget(obj.result.data[i].type) === true
            ? createHomeWidget(obj.result.data[i], i)
            : createHomeIcon(obj.result.data[i], i);
        if (i < cols.length) {
            cols[i].replaceWith(col);
        }
        else {
            cardContainer.append(col);
        }
        if (isHomeWidget(obj.result.data[i].type) === true) {
            updateHomeWidget(col.firstElementChild);
            if (obj.result.data[i].refresh > 0) {
                widgetRefresh.push(col.firstElementChild);
            }
        }
    }
    for (let i = cols.length - 1; i >= obj.result.returnedEntities; i--) {
        cols[i].remove();
    }
    setScrollViewHeight(cardContainer);
}

/**
 * Updates the widget by calling the script
 * @param {HTMLElement | ChildNode} card Widget to populate
 * @returns {void}
 */
function updateHomeWidget(card) {
    setIconClass(card.querySelector('.card-title a'), 'arrow-repeat');
    const data = getData(card, 'data');
    switch(data.type) {
        case 'widget':
        case 'widget_script':
            return updateScriptWidget(card, data);
        case 'widget_iframe':
            return updateHomeWidgetIframe(card, data);
        // no default
    }
}

/**
 * Updates the iFrame widget
 * @param {HTMLElement | ChildNode} card Widget to refresh
 * @param {object} data Widget data
 * @returns {void}
 */
function updateHomeWidgetIframe(card, data) {
    const body = card.querySelector('.card-body');
    const iframe = body.firstElementChild;
    setData(card, 'lastUpdate', getTimestamp());
    setTimeout(function() {
        setIconClass(card.querySelector('.card-title a'), 'arrow-clockwise');
    }, 200);
    if (iframe) {
        iframe.src = data.uri;
    }
    else {
        body.appendChild(elCreateEmpty('iframe', {'src': data.uri, 'class': ["myMPDwidgetIframe"]}));
    }
}

/**
 * Creates a home widget
 * @param {object} data Widget data
 * @param {number} pos Widget position
 * @returns {HTMLElement} Created widget wrapped in col
 */
function createHomeWidget(data, pos) {
    const col = elCreateEmpty('div', {"class": ["col", "px-0", "flex-grow-0", "float-start"]});
    setHomeGridSize(col, data.size, '2x2');
    const card = elCreateNodes('div', {"data-contextmenu": "homeWidget", "class": ["card", "myMPDhomeWidgets", "bg-secondary", "rounded-4"], "draggable": "true"},
        [
            elCreateNodes('div', {'class': ["card-title", "py-3", "px-5", "mb-0"]}, [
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
 * Creates a home icon
 * @param {object} data Icon data
 * @param {number} pos Icon position
 * @returns {HTMLElement} Created icon wrapped in col
 */
function createHomeIcon(data, pos) {
    const homeType = getHomeIconType(data.cmd, data.options[0]);
    const actionType = friendlyActions[data.cmd];

    if (data.cmd !== 'appGoto') {
        const opt0 = data.options[0];
        const opt1 = [];
        // convert array to [opt0, [opt1,...]] and parse
        if (data.options[1] !== undefined) {
            for (let j = 1; j < data.options.length; j++) {
                opt1.push(convertType(data.options[j]));
            }
        }
        data.options = [opt0, opt1];
    }

    const col = elCreateEmpty('div', {"class": ["col", "px-0", "flex-grow-0", "float-start"]});
    setHomeGridSize(col, '1x1', '1x1');
    const card = elCreateEmpty('div', {"data-contextmenu": "homeIcon", "class": ["card", "myMPDhomeIcons", "py-0"], "draggable": "true",
        "title": tn(homeType) + ':' + smallSpace + data.name +
        '\n' + tn(actionType)});

    setData(card, 'type', 'icon');
    setData(card, 'name', data.name);
    setData(card, 'href', {"cmd": data.cmd, "options": data.cmd === 'appGoto' ? [data.route] : data.options});
    setData(card, 'pos', pos);
    const cardBody = elCreateEmpty('div', {"class": ["card-body", "myMPDclickable"]});
    const cardIcon = elCreateIcon('div', {"class": ["myMPDicon", "rounded", "myMPDclickable", "myMPDcardIcon"]}, data.icon);
    if (data.image !== '') {
        cardIcon.style.backgroundImage = getCssImageUri(data.image);
    }
    if (data.bgcolor !== '') {
        cardIcon.style.backgroundColor = data.bgcolor;
    }
    if (data.color !== '' &&
        data.color !== undefined)
    {
        cardIcon.style.color = data.color;
    }
    cardBody.appendChild(cardIcon);
    cardBody.appendChild(
        elCreateIcon('div', {"class": ["badge", "myMPDicon", "myMPDiconSm", "myMPDclickable", "myMPDhomeIconBadge"],
            "data-title": "Edit", "title": tn('Edit')}, actionIcons[data.cmd] ?? 'music-note-beamed')
    );
    card.appendChild(cardBody);
    card.appendChild(
        elCreateText('div', {"class": ["card-footer", "p-3", "myMPDclickable"]}, data.name)
    );
    col.appendChild(card);
    return col;
}

/**
 * Refreshes the home widgets. This function is called by the websocket
 * keepalive timer if the websocket is connected.
 * @returns {void}
 */
function homeWidgetsRefresh() {
    const ts = getTimestamp();
    for (const widget of widgetRefresh) {
        const data = getData(widget, 'data');
        const lastUpdate = getData(widget, 'lastUpdate');
        if (lastUpdate + data.refresh < ts) {
            updateHomeWidget(widget);
        }
    }
}
