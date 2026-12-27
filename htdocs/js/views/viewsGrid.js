"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewsGrid_js */

/**
 * Returns the home or grid card wrapper under the pointer
 * @param {HTMLElement} gridBody Grid container
 * @param {DragEvent} event Drag event
 * @returns {HTMLElement | null} Target grid item
 */
function getGridDropTarget(gridBody, event) {
    if (event.target instanceof Element === false) {
        return null;
    }
    const target = event.target.closest('.col');
    return target instanceof HTMLElement && target.parentElement === gridBody
        ? target
        : null;
}

/**
 * Returns whether the pointer is on the after side of a grid item
 * @param {HTMLElement} target Target item
 * @param {HTMLElement} gridBody Grid container
 * @param {DragEvent} event Drag event
 * @returns {{after: boolean, vertical: boolean}} Drop side and marker orientation
 */
function getGridDropSide(target, gridBody, event) {
    const rect = target.getBoundingClientRect();
    const vertical = rect.width >= gridBody.getBoundingClientRect().width * 0.8;
    if (vertical === true) {
        return {after: event.clientY >= rect.top + rect.height / 2, vertical: true};
    }
    const rtl = getComputedStyle(target).direction === 'rtl';
    return {
        after: rtl
            ? event.clientX < rect.left + rect.width / 2
            : event.clientX >= rect.left + rect.width / 2,
        vertical: false
    };
}

/**
 * Clears grid drop indicators
 * @param {HTMLElement} gridBody Grid container
 * @returns {void}
 */
function clearGridDropIndicator(gridBody) {
    for (const item of gridBody.querySelectorAll('.myMPDgridDropBefore, .myMPDgridDropAfter')) {
        item.classList.remove('myMPDgridDropBefore', 'myMPDgridDropAfter', 'myMPDgridDropVertical');
    }
}

/**
 * Shows the insertion edge for a normal grid drop
 * @param {HTMLElement} gridBody Grid container
 * @param {HTMLElement | null} target Target item
 * @param {boolean} after Insert after the target
 * @param {boolean} vertical Use a top/bottom marker
 * @returns {void}
 */
function showGridDropIndicator(gridBody, target, after, vertical) {
    clearGridDropIndicator(gridBody);
    if (target === null) {
        return;
    }
    target.classList.add(after === true ? 'myMPDgridDropAfter' : 'myMPDgridDropBefore');
    if (vertical === true) {
        target.classList.add('myMPDgridDropVertical');
    }
}

/**
 * Initializes a grid for drag and drop
 * @param {string} gridId grid id
 * @returns {void}
 */
function dragAndDropGrid(gridId) {
    const gridBody = elGetById(gridId);

    gridBody.addEventListener('dragstart', function(event) {
        const target = getGridDropTarget(gridBody, event);
        if (target === null) {
            return;
        }
        clearGridDropIndicator(gridBody);
        target.classList.add('myMPDopacity05');
        if (event.dataTransfer !== null) {
            event.dataTransfer.setDragImage(target, 0, 0);
            event.dataTransfer.effectAllowed = 'move';
        }
        dragEl = target;
        if (gridId === 'HomeList' && settings.webuiSettings.homeExactPositioning === true) {
            homeGridPlacementStart(gridBody);
        }
        gridBody.classList.add('myMPDdragging');
    }, false);

    gridBody.addEventListener('dragover', function(event) {
        event.preventDefault();
        if (event.dataTransfer !== null) {
            event.dataTransfer.dropEffect = 'move';
        }
        if (gridBody.classList.contains('myMPDhomePlacementDragging')) {
            if (dragEl !== undefined) {
                homeGridPlacementDragOver(gridBody, dragEl, event);
            }
            return;
        }
        if (dragEl === undefined) {
            return;
        }
        const target = getGridDropTarget(gridBody, event);
        if (target === null) {
            const lastItem = Array.from(gridBody.querySelectorAll(':scope > .col'))
                .filter(item => item !== dragEl)
                .pop();
            if (lastItem !== undefined) {
                const side = getGridDropSide(lastItem, gridBody, event);
                showGridDropIndicator(gridBody, lastItem, true, side.vertical);
            }
            else {
                clearGridDropIndicator(gridBody);
            }
            return;
        }
        if (target === dragEl) {
            clearGridDropIndicator(gridBody);
            return;
        }
        const side = getGridDropSide(target, gridBody, event);
        showGridDropIndicator(gridBody, target, side.after, side.vertical);
    }, false);

    gridBody.addEventListener('drop', function(event) {
        event.stopPropagation();
        event.preventDefault();
        if (gridBody.classList.contains('myMPDhomePlacementDragging')) {
            if (dragEl !== undefined) {
                homeGridPlacementDragOver(gridBody, dragEl, event);
                homeGridPlacementDrop(gridBody);
            }
            return;
        }
        if (dragEl === undefined ||
            dragEl.classList.contains('col') === false)
        {
            return;
        }

        const oldPos = Number(getData(dragEl.firstElementChild, 'pos'));
        const target = getGridDropTarget(gridBody, event);
        let newPos;
        if (target === null) {
            newPos = gridBody.querySelectorAll(':scope > .col').length;
        }
        else {
            if (target === dragEl || target.firstElementChild === null) {
                clearGridDropIndicator(gridBody);
                return;
            }
            const targetPos = Number(getData(target.firstElementChild, 'pos'));
            const side = getGridDropSide(target, gridBody, event);
            newPos = targetPos + (side.after === true ? 1 : 0);
        }

        const destination = oldPos < newPos ? newPos - 1 : newPos;
        clearGridDropIndicator(gridBody);
        if (destination === oldPos) {
            return;
        }
        // set dragged element uri to undefined to force table row replacement
        setData(dragEl, 'uri', undefined);
        elHide(dragEl);
        setUpdateViewId(gridId);
        switch(app.current.view) {
            case 'Home': {
                homeMoveIcon(oldPos, newPos);
                break;
            }
            case 'PlaybackQueueCurrent': {
                queueMoveSong(oldPos, newPos);
                break;
            }
            case 'LibraryPlaylistDetail': {
                currentPlaylistMoveSong(oldPos, newPos);
                break;
            }
            // No Default
        }
    }, false);

    gridBody.addEventListener('dragend', function() {
        if (gridBody.classList.contains('myMPDhomePlacementDragging')) {
            homeGridPlacementEnd(gridBody);
        }
        if (dragEl !== undefined) {
            dragEl.classList.remove('myMPDopacity05');
        }
        clearGridDropIndicator(gridBody);
        dragEl = undefined;
        gridBody.classList.remove('myMPDdragging');
    }, false);
}

/**
 * Replaces a grid col and tries to keep the selection state
 * @param {boolean} inSelectMode the selection mode
 * @param {HTMLElement} col col to replace
 * @param {HTMLElement} el replacement col
 * @returns {void}
 */
function replaceGridCol(inSelectMode, col, el) {
    if (inSelectMode === true) {
        const colCard = col.firstElementChild;
        const elCard = el.firstElementChild;

        const prevCol = col.previousElementSibling;
        const prevUri = prevCol !== null
            ? getData(prevCol.firstElementChild, 'uri')
            : null;

        const nextCol = col.nextElementSibling;
        const nextUri = nextCol !== null
            ? getData(nextCol.firstElementChild, 'uri')
            : null;

        const newUri = getData(elCard, 'uri');
        if (getData(colCard, 'uri') === newUri) {
            copyGridSelection(colCard, elCard);
        }
        else if (nextUri === newUri) {
            copyGridSelection(nextCol.firstElementChild, elCard);
        }
        else if (prevUri === newUri) {
            copyGridSelection(prevCol.firstElementChild, elCard);
        }
    }
    col.replaceWith(el);
}

/**
 * Copy the selection state
 * @param {HTMLElement} colCard card to replace
 * @param {HTMLElement} elCard replacement card
 * @returns {void}
 */
function copyGridSelection(colCard, elCard) {
    if (colCard.lastElementChild.lastElementChild.classList.contains('bi-' + iconNames.checked)) {
        setIconClass(elCard.lastElementChild.lastElementChild, iconNames.checked);
        elCard.classList.add("selected");
    }
}

/**
 * Updates the grid from the jsonrpc response
 * @param {object} obj jsonrpc response
 * @param {string} list grid name to populate
 * @param {Function} [perCardCallback] callback per card
 * @param {Function} [createCardBodyCallback] callback to create the footer
 * @param {Function} [createCardActionsCallback] callback to create the footer
 * @returns {void}
 */
function updateGrid(obj, list, perCardCallback, createCardBodyCallback, createCardActionsCallback) {
    if (obj.result.returnedEntities === 0) {
        return;
    }
    const grid = elGetById(list + 'List');
    let cols = grid.querySelectorAll('.col');
    const mode = grid.getAttribute('data-mode') === 'select'
        ? true
        : false;

    const footer = elCreateEmpty('div', {"class": ["card-footer", "myMPDcardFooterGrid", "p-0", "d-flex", "justify-content-center"]});
    addActionLinks(footer);

    for (let i = 0; i < obj.result.returnedEntities; i++) {
        const card = elCreateEmpty('div', {"class": ["card", "myMPDcardGrid", "myMPDclickable", "h-100"]});
        if (isFunction(perCardCallback) === true) {
            perCardCallback(card, obj.result.data[i], obj.result);
        }
        setEntryData(card, obj.result.data[i]);
        if (settings['view' + app.current.view].fields.includes('Thumbnail') &&
            obj.result.data[i].Thumbnail !== undefined)
        {
            card.appendChild(
                elCreateNode('div', {"class": ["card-title", "myMPDcoverGrid", "d-flex"]},
                    elCreateEmpty('img', {"width": settings.webuiSettings.gridSize, "height": settings.webuiSettings.gridSize,
                        "loading": "lazy", "src": obj.result.data[i].Thumbnail})
                )
            );
        }
        const body = elCreateEmpty('div', {"class": ["card-body", "myMPDcardBodyGrid", "p-3"]});
        if (isFunction(createCardBodyCallback) === true) {
            //custom body content
            createCardBodyCallback(body, obj.result.data[i], obj.result);
        }
        else {
            //default body content
            createGridBody(body, obj.result.data[i], list);
        }
        card.appendChild(body);
        if (isFunction(createCardActionsCallback) === true) {
            //custom footer content
            const customFooter = elCreateEmpty('div', {"class": ["card-footer", "myMPDcardFooterGrid", "p-0", "d-flex", "justify-content-center"]});
            createCardActionsCallback(customFooter, obj.result.data[i], obj.result);
            card.appendChild(customFooter);
        }
        else {
            //default footer content
            card.appendChild(footer.cloneNode(true));
        }
        const col = elCreateNode('div', {"class": ["col", "px-0", "flex-grow-0"]}, card);
        if (features.featPagination === true ||
            obj.result.offset === 0)
        {
            if (i < cols.length) {
                replaceGridCol(mode, cols[i], col);
            }
            else {
                grid.append(col);
            }
        }
        else {
            grid.append(col);
        }
    }
    //remove obsolete cards
    if (features.featPagination === true ||
        obj.result.offset === 0)
    {
        cols = grid.querySelectorAll('.col');
        for (let i = cols.length - 1; i >= obj.result.returnedEntities; i--) {
            cols[i].remove();
        }
    }

    unsetUpdateView(grid);
    setPagination(obj.result.totalEntities, obj.result.returnedEntities);
    setScrollViewHeight(grid);
    restoreScrollPos(obj.result.offset, grid.parentNode, app.current.scrollPos);
}

/**
 * Returns the friendly names for type icons
 * @param {string} value tag value
 * @returns {string} friendly name
 */
function getTypeTitle(value) {
    switch(value) {
        case 'queue_music': return tn('Smart playlist');
        case 'list': return tn('Playlist');
        case 'folder_open': return tn('Folder');
        case 'music_note': return tn('Song');
        default: return value;
    }
}

/**
 * Populates the grid body
 * @param {Element} body grid body to populate
 * @param {object} data data to populate
 * @param {string} list view name
 * @returns {void}
 */
function createGridBody(body, data, list) {
    let i = 0;
    for (const tag of settings['view' + list].fields) {
        if (tag === 'Thumbnail') {
            i++;
            continue;
        }
        const value = printValue(tag, data[tag], data);
        const title = tag === 'Type'
            ? getTypeTitle(value.textContent)
            : value.textContent;
        body.appendChild(
            elCreateNode((i === 0 ? 'span' : 'small'), {"class": ["d-block"], "data-col": tag, "title": title},
                value
            )
        );
        i++;
    }
}
