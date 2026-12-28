"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewHome_js */

let homeLayoutResizeObserver;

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
 * Registers homescreen notification handlers.
 * @returns {void}
 */
function initViewHomeWebsocketNotifications() {
    registerWebsocketNotification('update_home', handleHomeUpdatedNotification);
}

/**
 * Reloads home icons after a homescreen change.
 * @returns {void}
 */
function handleHomeUpdatedNotification() {
    if (app.current.view === 'Home') {
        sendAPIview("MYMPD_API_HOME_ICON_LIST", {
            "offset": 0,
            "limit": 100
        }, parseHomeIcons, false);
    }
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
 * Sets the saved grid position of a home item
 * @param {HTMLElement} col Home item wrapper
 * @param {object} position Saved position
 * @returns {void}
 */
function setHomeSavedPosition(col, position) {
    if (position === undefined ||
        Number.isSafeInteger(position.column) === false ||
        Number.isSafeInteger(position.row) === false)
    {
        return;
    }
    col.dataset.homeSavedColumn = position.column;
    col.dataset.homeSavedRow = position.row;
    col.dataset.homeSavedColumns = Number.isSafeInteger(position.columns) ? position.columns : 12;
}

/**
 * Returns the number of available grid columns
 * @param {HTMLElement} grid Home item grid
 * @returns {number} Column count
 */
function getHomeGridColumns(grid) {
    const columns = getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/);
    return columns.length > 0 && columns[0] !== '' ? columns.length : 1;
}

/**
 * Returns true if the grid rectangle is free
 * @param {Set<string>} occupied Occupied grid cells
 * @param {number} column Starting column
 * @param {number} row Starting row
 * @param {number} columns Number of columns spanned
 * @param {number} rows Number of rows spanned
 * @returns {boolean} true if free
 */
function isHomeGridAreaFree(occupied, column, row, columns, rows) {
    for (let y = row; y < row + rows; y++) {
        for (let x = column; x < column + columns; x++) {
            if (occupied.has(x + ':' + y)) {
                return false;
            }
        }
    }
    return true;
}

/**
 * Finds the next free grid area from a preferred cell, wrapping within the row
 * @param {Set<string>} occupied Occupied grid cells
 * @param {number} gridColumns Number of columns in the grid
 * @param {number} itemColumns Number of columns spanned by the item
 * @param {number} itemRows Number of rows spanned by the item
 * @param {number} startColumn Preferred starting column
 * @param {number} startRow Preferred starting row
 * @returns {object} Free column and row
 */
function findHomeGridArea(occupied, gridColumns, itemColumns, itemRows, startColumn, startRow) {
    const maxColumn = Math.max(1, gridColumns - itemColumns + 1);
    const firstColumn = Math.max(1, Math.min(startColumn, maxColumn));
    const firstRow = Math.max(1, Math.min(startRow, 396 - itemRows + 1));
    for (let row = firstRow; row <= 396 - itemRows + 1; row++) {
        for (let column = firstColumn; column <= maxColumn; column++) {
            if (isHomeGridAreaFree(occupied, column, row, itemColumns, itemRows)) {
                return {column, row};
            }
        }
        for (let column = 1; column < firstColumn; column++) {
            if (isHomeGridAreaFree(occupied, column, row, itemColumns, itemRows)) {
                return {column, row};
            }
        }
    }
    return {column: 1, row: 396 - itemRows + 1};
}

/**
 * Places home items in the grid, resolving collisions by moving items down
 * @param {HTMLElement} grid Home item grid
 * @param {HTMLElement} [draggedItem] Item being dragged
 * @param {number} [targetColumn] Preferred drop column
 * @param {number} [targetRow] Preferred drop row
 * @returns {void}
 */
function applyHomeGridLayout(grid, draggedItem, targetColumn, targetRow) {
    const gridColumns = getHomeGridColumns(grid);
    const items = Array.from(grid.children)
        .filter(item => item instanceof HTMLElement)
        .filter(item => item.classList.contains('col'));
    const occupied = new Set();
    const positionItem = function(item, startColumn, startRow) {
        const itemColumns = Math.min(Number(item.dataset.homeColumns) || 1, gridColumns);
        const itemRows = Number(item.dataset.homeRows) || 1;
        const position = findHomeGridArea(occupied, gridColumns, itemColumns, itemRows, startColumn, startRow);
        for (let row = position.row; row < position.row + itemRows; row++) {
            for (let column = position.column; column < position.column + itemColumns; column++) {
                occupied.add(column + ':' + row);
            }
        }
        item.dataset.homeColumn = position.column;
        item.dataset.homeRow = position.row;
        item.style.gridColumnStart = String(position.column);
        item.style.gridRowStart = String(position.row);
    };

    if (draggedItem !== undefined && targetColumn !== undefined && targetRow !== undefined) {
        positionItem(draggedItem, targetColumn, targetRow);
    }

    for (const item of items) {
        if (item === draggedItem) {
            continue;
        }
        const savedColumn = Number(item.dataset.homeOriginalColumn ?? item.dataset.homeSavedColumn);
        const savedRow = Number(item.dataset.homeOriginalRow ?? item.dataset.homeSavedRow);
        const savedColumns = Number(item.dataset.homeOriginalColumns ?? item.dataset.homeSavedColumns ?? gridColumns);
        if (Number.isSafeInteger(savedColumn) && Number.isSafeInteger(savedRow)) {
            const itemColumns = Math.min(Number(item.dataset.homeColumns) || 1, gridColumns);
            const savedMaxColumn = Math.max(1, savedColumns - itemColumns + 1);
            const mappedMaxColumn = Math.max(1, gridColumns - itemColumns + 1);
            const columnRatio = savedMaxColumn === 1
                ? 0
                : (Math.max(1, Math.min(savedColumn, savedMaxColumn)) - 1) / (savedMaxColumn - 1);
            positionItem(item, 1 + Math.round(columnRatio * (mappedMaxColumn - 1)), savedRow);
        }
        else {
            positionItem(item, 1, 1);
        }
    }
}

/**
 * Applies or clears exact home item positioning according to the WebUI setting
 * @returns {void}
 */
function applyHomePositioning() {
    const grid = elGetById('HomeList');
    if (grid === null) {
        return;
    }
    const exactPositioning = settings.webuiSettings.homeExactPositioning === true;
    if (exactPositioning === true) {
        applyHomeGridLayout(grid);
        if (typeof ResizeObserver === 'function') {
            homeLayoutResizeObserver ??= new ResizeObserver(function() {
                const currentGrid = elGetById('HomeList');
                if (settings.webuiSettings.homeExactPositioning === true &&
                    currentGrid !== null &&
                    currentGrid.classList.contains('myMPDhomePlacementDragging') === false)
                {
                    applyHomeGridLayout(currentGrid);
                }
            });
            homeLayoutResizeObserver.disconnect();
            homeLayoutResizeObserver.observe(elGetById('HomeContainer'));
        }
    }
    else {
        for (const item of grid.querySelectorAll(':scope > .col')) {
            item.style.removeProperty('grid-column-start');
            item.style.removeProperty('grid-row-start');
            delete item.dataset.homeColumn;
            delete item.dataset.homeRow;
        }
    }
}

/**
 * Starts exact-position drag feedback and snapshots current placements
 * @param {HTMLElement} grid Home item grid
 * @returns {void}
 */
function homeGridPlacementStart(grid) {
    applyHomeGridLayout(grid);
    const style = getComputedStyle(grid);
    const columnSize = Number.parseFloat(style.gridTemplateColumns);
    const columnGap = Number.parseFloat(style.columnGap) || 0;
    const rowSize = Number.parseFloat(style.gridAutoRows) || 128;
    const rowGap = Number.parseFloat(style.rowGap) || 0;
    grid.style.setProperty('--home-grid-column-step', (columnSize + columnGap) + 'px');
    grid.style.setProperty('--home-grid-row-step', (rowSize + rowGap) + 'px');
    for (const item of grid.querySelectorAll(':scope > .col')) {
        item.dataset.homeOriginalColumn = item.dataset.homeColumn;
        item.dataset.homeOriginalRow = item.dataset.homeRow;
        item.dataset.homeOriginalColumns = String(getHomeGridColumns(grid));
    }
    grid.classList.add('myMPDhomePlacementDragging');
}

/**
 * Moves the preview to the grid cell under the pointer
 * @param {HTMLElement} grid Home item grid
 * @param {HTMLElement} draggedItem Item being dragged
 * @param {DragEvent} event Drag event
 * @returns {void}
 */
function homeGridPlacementDragOver(grid, draggedItem, event) {
    const style = getComputedStyle(grid);
    const trackWidths = style.gridTemplateColumns.trim().split(/\s+/).map(value => Number.parseFloat(value));
    const gridColumns = trackWidths.length;
    const gridRect = grid.getBoundingClientRect();
    const stepX = (trackWidths[0] || grid.clientWidth) + (Number.parseFloat(style.columnGap) || 0);
    const rowHeight = Number.parseFloat(style.gridAutoRows) || 128;
    const stepY = rowHeight + (Number.parseFloat(style.rowGap) || 0);
    const scrollContainer = grid.closest('.myMPDscrollContainer');
    const x = Math.max(0, event.clientX - gridRect.left);
    const y = Math.max(0, event.clientY - gridRect.top + (scrollContainer === null ? 0 : scrollContainer.scrollTop));
    let pointerColumn = Math.min(gridColumns, Math.floor(x / stepX) + 1);
    if (style.direction === 'rtl') {
        pointerColumn = gridColumns - pointerColumn + 1;
    }
    const pointerRow = Math.floor(y / stepY) + 1;
    const itemColumns = Math.min(Number(draggedItem.dataset.homeColumns) || 1, gridColumns);
    const itemRows = Number(draggedItem.dataset.homeRows) || 1;
    const targetColumn = Math.max(1, Math.min(pointerColumn - Math.floor((itemColumns - 1) / 2), gridColumns - itemColumns + 1));
    const targetRow = Math.max(1, pointerRow - Math.floor((itemRows - 1) / 2));
    applyHomeGridLayout(grid, draggedItem, targetColumn, targetRow);
}

/**
 * Persists the current home grid positions
 * @param {HTMLElement} grid Home item grid
 * @returns {void}
 */
function homeGridPlacementDrop(grid) {
    const columns = getHomeGridColumns(grid);
    const positions = [];
    for (const item of grid.querySelectorAll(':scope > .col')) {
        positions.push({
            "pos": Number(getData(item.firstElementChild, 'pos')),
            "column": Number(item.dataset.homeColumn),
            "row": Number(item.dataset.homeRow),
            "columns": columns
        });
    }
    setUpdateViewId('HomeList');
    sendAPI('MYMPD_API_HOME_LAYOUT_SAVE', {"positions": positions}, null, false);
}

/**
 * Ends exact-position drag feedback
 * @param {HTMLElement} grid Home item grid
 * @returns {void}
 */
function homeGridPlacementEnd(grid) {
    grid.classList.remove('myMPDhomePlacementDragging');
    grid.style.removeProperty('--home-grid-column-step');
    grid.style.removeProperty('--home-grid-row-step');
    for (const item of grid.querySelectorAll(':scope > .col')) {
        delete item.dataset.homeOriginalColumn;
        delete item.dataset.homeOriginalRow;
        delete item.dataset.homeOriginalColumns;
    }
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
    applyHomePositioning();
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
    setHomeSavedPosition(col, data.position);
    const card = elCreateNodes('div', {"data-contextmenu": "homeWidget", "class": ["card", "myMPDhomeWidgets", "myMPDhomeWidget" + data.size, "bg-secondary", "rounded-4"], "draggable": "true"},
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
    setHomeSavedPosition(col, data.position);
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
