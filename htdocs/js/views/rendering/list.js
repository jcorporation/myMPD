"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewsList_js */

/**
 * Returns the sequence item under the pointer
 * @param {HTMLElement} container List or table body
 * @param {DragEvent} event Drag event
 * @param {string} selector Item selector
 * @returns {HTMLElement | null} Target sequence item
 */
function getSequenceDropTarget(container, event, selector) {
    if (event.target instanceof Element === false) {
        return null;
    }
    const target = event.target.closest(selector);
    return target instanceof HTMLElement && target.parentElement === container
        ? target
        : null;
}

/**
 * Clears sequence drop indicators
 * @param {HTMLElement} container List or table body
 * @returns {void}
 */
function clearSequenceDropIndicator(container) {
    for (const item of container.children) {
        item.classList.remove('myMPDdragover', 'myMPDdragoverAfter');
    }
}

/**
 * Shows a before or after insertion indicator
 * @param {HTMLElement} container List or table body
 * @param {HTMLElement | null} target Target item
 * @param {boolean} after Insert after the target
 * @returns {void}
 */
function showSequenceDropIndicator(container, target, after) {
    clearSequenceDropIndicator(container);
    if (target !== null) {
        target.classList.add(after === true ? 'myMPDdragoverAfter' : 'myMPDdragover');
    }
}

/**
 * Returns true when the pointer is on the lower half of a sequence item
 * @param {HTMLElement} target Target item
 * @param {DragEvent} event Drag event
 * @returns {boolean} Insert after the target
 */
function sequenceDropAfter(target, event) {
    const rect = target.getBoundingClientRect();
    return event.clientY >= rect.top + rect.height / 2;
}

/**
 * Initializes a list for drag and drop of list-group-items
 * @param {string} listId list id
 * @returns {void}
 */
function dragAndDropList(listId) {
    const listBody = document.querySelector('#' + listId);
    const itemSelector = '.list-group-item';

    listBody.addEventListener('dragstart', function(event) {
        const target = getSequenceDropTarget(listBody, event, itemSelector);
        if (target === null) {
            return;
        }
        clearSequenceDropIndicator(listBody);
        target.classList.add('myMPDopacity05');
        if (event.dataTransfer !== null) {
            event.dataTransfer.setDragImage(target, 0, 0);
            event.dataTransfer.effectAllowed = 'move';
        }
        dragEl = target;
    }, false);

    listBody.addEventListener('dragover', function(event) {
        event.preventDefault();
        if (event.dataTransfer !== null) {
            event.dataTransfer.dropEffect = 'move';
        }
        if (dragEl === undefined) {
            return;
        }
        const target = getSequenceDropTarget(listBody, event, itemSelector);
        if (target === dragEl) {
            clearSequenceDropIndicator(listBody);
            return;
        }
        if (target === null) {
            const lastItem = Array.from(listBody.querySelectorAll(':scope > ' + itemSelector))
                .filter(item => item !== dragEl)
                .pop();
            showSequenceDropIndicator(listBody, lastItem ?? null, true);
            return;
        }
        showSequenceDropIndicator(listBody, target, sequenceDropAfter(target, event));
    }, false);

    listBody.addEventListener('drop', function(event) {
        event.stopPropagation();
        event.preventDefault();
        if (dragEl === undefined ||
            dragEl.classList.contains('list-group-item') === false)
        {
            return;
        }

        const oldPos = Number(getData(dragEl, 'pos'));
        const target = getSequenceDropTarget(listBody, event, itemSelector);
        let newPos;
        if (target === null) {
            newPos = listBody.querySelectorAll(':scope > ' + itemSelector).length;
        }
        else {
            if (target === dragEl) {
                clearSequenceDropIndicator(listBody);
                return;
            }
            const targetPos = Number(getData(target, 'pos'));
            newPos = targetPos + (sequenceDropAfter(target, event) === true ? 1 : 0);
        }

        const destination = oldPos < newPos ? newPos - 1 : newPos;
        clearSequenceDropIndicator(listBody);
        if (destination === oldPos) {
            return;
        }
        setData(dragEl, 'uri', undefined);
        elHide(dragEl);
        setUpdateViewId(listId);
        switch(app.current.view) {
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

    listBody.addEventListener('dragend', function() {
        dragEl?.classList.remove('myMPDopacity05');
        clearSequenceDropIndicator(listBody);
        dragEl = undefined;
    }, false);
}

/**
 * Replaces a list item and tries to keep the selection state
 * @param {boolean} inSelectMode the selection mode
 * @param {HTMLElement} item item to replace
 * @param {HTMLElement} el replacement col
 * @returns {void}
 */
function replaceListItem(inSelectMode, item, el) {
    if (inSelectMode === true) {
        const prevItem = item.previousElementSibling;
        const prevUri = prevItem !== null
            ? getData(prevItem, 'uri')
            : null;

        const nextItem = item.nextElementSibling;
        const nextUri = nextItem !== null
            ? getData(nextItem, 'uri')
            : null;

        const newUri = getData(el, 'uri');
        if (getData(item, 'uri') === newUri) {
            copyListSelection(item, el);
        }
        else if (nextUri === newUri) {
            copyListSelection(nextItem, el);
        }
        else if (prevUri === newUri) {
            copyListSelection(prevItem, el);
        }
    }
    item.replaceWith(el);
}

/**
 * Copy the selection state
 * @param {HTMLElement} item item to replace
 * @param {HTMLElement} el replacement col
 * @returns {void}
 */
function copyListSelection(item, el) {
    if (item.firstElementChild.lastElementChild.lastElementChild.classList.contains('bi-' + iconNames.checked)) {
        setIconClass(el.firstElementChild.lastElementChild.lastElementChild, iconNames.checked);
        el.classList.add("selected");
    }
}

/**
 * Returns the text and tag name for the badge
 * @param {object} data Song data
 * @returns {object} [Tag value, Tag name]
 */
function getBadgeText(data) {
    // A badge is only displayed if a thumbnail is shown
    if (settings['view' + app.current.view].fields.includes('Thumbnail') === false ||
        data.Thumbnail === undefined)
    {
        return [null, null];
    }
    if (settings['view' + app.current.view].fields.includes('Pos')) {
        return [data.Pos + 1, 'Pos'];
    }
    if (settings['view' + app.current.view].fields.includes('Track')) {
        return [data.Track, 'Track'];
    }
    return [null, null];
}

/**
 * Updates the list from the jsonrpc response
 * @param {object} obj jsonrpc response
 * @param {string} list list name to populate
 * @param {Function} [perCardCallback] callback per card
 * @param {Function} [createCardBodyCallback] callback to create the body
 * @param {Function} [createCardActionsCallback] callback to create the footer
 * @returns {void}
 */
function updateList(obj, list, perCardCallback, createCardBodyCallback, createCardActionsCallback) {
    if (obj.result.returnedEntities === 0) {
        return;
    }
    const grid = elGetById(list + 'List');
    let cols = grid.querySelectorAll('.list-group-item');
    const mode = grid.getAttribute('data-mode') === 'select'
        ? true
        : false;

    const footer = elCreateEmpty('div', {"class": ["myMPDlistActions", "col", "col-auto", "text-end", "px-0"]});
    addActionLinks(footer);

    for (let i = 0; i < obj.result.returnedEntities; i++) {
        const card = elCreateEmpty('div', {"class": ["list-group-item", "list-group-item-action", "myMPDclickable", "myMPDviewListItem"]});
        const row = elCreateEmpty('div', {'class': ["row", "p-1"]});
        if (isFunction(perCardCallback) === true) {
            perCardCallback(card, obj.result.data[i], obj.result);
        }
        setEntryData(card, obj.result.data[i]);
        if (settings['view' + app.current.view].fields.includes('Thumbnail') &&
            obj.result.data[i].Thumbnail !== undefined)
        {
            const badgeText = getBadgeText(obj.result.data[i])[0];
            const els = [];
            els.push(elCreateEmpty('img', {"loading": "lazy", "src": obj.result.data[i].Thumbnail}));
            if (badgeText !== null) {
                els.push(elCreateText('span', {"class": ["badge", "bg-secondary", "fg-contrast-secondary", "myMPDlistThumbnailBadge"], 'data-col': 'Pos'}, badgeText));
            }
            row.appendChild(
                elCreateNodes('div', {"class": ["col", "myMPDlistImage"]}, els)
            );
        }
        const body = elCreateEmpty('div', {"class": ["col", "ps-5"]});
        if (isFunction(createCardBodyCallback) === true) {
            //custom body content
            createCardBodyCallback(body, obj.result.data[i], obj.result);
        }
        else {
            //default body content
            createListBody(body, obj.result.data[i], list);
        }
        row.appendChild(body);
        if (isFunction(createCardActionsCallback) === true) {
            //custom footer content
            const customFooter = elCreateEmpty('div', {"class": ["myMPDlistActions", "col", "col-auto", "text-end", "px-0"]});
            createCardActionsCallback(customFooter, obj.result.data[i], obj.result);
            row.appendChild(customFooter);
        }
        else {
            //default footer content
            row.appendChild(footer.cloneNode(true));
        }
        card.appendChild(row);
        if (features.featPagination === true ||
            obj.result.offset === 0)
        {
            if (i < cols.length) {
                replaceListItem(mode, cols[i], card);
            }
            else {
                grid.append(card);
            }
        }
        else {
            grid.append(card);
        }
    }
    //remove obsolete list items
    if (features.featPagination === true ||
        obj.result.offset === 0)
    {
        cols = grid.querySelectorAll('.list-group-item');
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
 * Populates the list body
 * @param {Element} body list element body to populate
 * @param {object} data data to populate
 * @param {string} list view name
 * @returns {void}
 */
function createListBody(body, data, list) {
    let i = 0;
    const fieldCount = settings['view' + list].fields.length;
    if (fieldCount === 1) {
        const tag = settings['view' + list].fields[0];
        body.appendChild(
            elCreateNode('div', {"data-col": tag},
                printValue(tag, data[tag], data)
            )
        );
        return;
    }
    for (const tag of settings['view' + list].fields) {
        if (tag === 'Thumbnail' ||
            getBadgeText(data)[1] === tag)
        {
            continue;
        }
        if (i === 0) {
            body.appendChild(
                elCreateNode('h5', {"class": ["d-block"], "data-col": tag},
                    printValue(tag, data[tag], data)
                )
            );
        }
        else if (isEmptyTag(data[tag]) === false ||
                 tag === 'userDefinedSticker')
        {
            if (uiSmallWidthTagRows() === true) {
                body.appendChild(
                    elCreateNode('div', {"class": ["row"]},
                        elCreateNodes('div', {"class": ["col"]},[
                            elCreateTextTn('small', {}, tag),
                            elCreateEmpty('br', {}),
                            elCreateNode('span', {"data-col": tag, "class": ["col-8"]},
                                printValue(tag, data[tag], data)
                            )
                        ])
                    )
                );
            }
            else {
                body.appendChild(
                    elCreateNodes('div', {"class": ["row"]}, [
                        elCreateTextTn('small', {"class": ["col-4"]}, tag),
                        elCreateNode('span', {"data-col": tag, "class": ["col-8"]},
                            printValue(tag, data[tag], data)
                        )
                    ])
                );
            }
        }
        i++;
    }
}
