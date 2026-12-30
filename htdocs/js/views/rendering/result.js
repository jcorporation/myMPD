"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module result_js */

/**
 * Creates an empty-state message for a view mode.
 * @param {number} colspan column count
 * @param {string} mode table, grid, list, or modalTable
 * @param {HTMLElement} [content] custom empty-state content
 * @returns {HTMLElement} created empty-state element
 */
function emptyMsgEl(colspan, mode, content) {
    const message = content ?? elCreateTextTn('span', {}, 'Empty list');
    if (mode === 'grid') {
        return elCreateNodes('div', {"class": ["col", "myMPDnotClickable", "alert", "theme-secondary", "bi", "bi-info-circle"]}, [message]);
    }
    const alert = elCreateNode('div', {"class": ["alert", "theme-secondary", "bi", "bi-info-circle"]}, message);
    if (mode === 'list') {
        return elCreateNode('div', {"class": ["list-group-item", "myMPDnotClickable"]}, alert);
    }
    return elCreateNode('tr', {"class": ["myMPDnotClickable"]},
        elCreateNode('td', {"colspan": colspan}, alert)
    );
}


/**
 * Creates an element with the error message
 * @param {object} obj jsonrpc error object
 * @param {number} colspan column count
 * @param {string} mode table, grid, list, or modalTable
 * @returns {HTMLElement} created error message element
 */
function errorMsgEl(obj, colspan, mode) {
    if (mode === 'grid') {
        return elCreateTextTn('div', {"class": ["col", "myMPDnotClickable", "alert", "theme-danger", "bi", "bi-exclamation-circle"]}, obj.error.message, obj.error.data);
    }
    const alert = elCreateTextTn('div', {"class": ["alert", "theme-danger", "bi", "bi-exclamation-circle"]}, obj.error.message, obj.error.data);
    if (mode === 'list') {
        return elCreateNode('div', {"class": ["list-group-item", "myMPDnotClickable"]}, alert);
    }
    return elCreateNode('tr', {"class": ["myMPDnotClickable"]},
        elCreateNode('td', {"colspan": colspan}, alert)
    );
}


/**
 * Wrapper for checkResult with id selector
 * @param {object} obj jsonrpc object to check
 * @param {string} parentid parent id of element to add the result message
 * @param {string|undefined} mode table, grid, list, or modalTable
 * @returns {boolean} true = result is not an error, else false
 */
function checkResultId(obj, parentid, mode) {
    if (mode === undefined) {
        mode = settings['view' + app.current.view].mode;
    }
    return checkResult(obj, document.querySelector('#' + parentid), mode);
}

/**
 * Checks the json response for an error or empty result and renders the appropriate message.
 * @param {object} obj jsonrpc object to check
 * @param {HTMLElement} parent element to add the result message
 * @param {string|undefined} mode table, grid, list, or modalTable
 * @param {Function} [emptyContentCallback] creates custom empty-state content
 * @returns {boolean} false = result is an error, else true
 */
function checkResult(obj, parent, mode, emptyContentCallback) {
    const viewMode = mode ?? settings['view' + app.current.view].mode;
    //remove old alert
    const alert = parent.querySelector('.alert');
    let colspan = 0;
    if (alert) {
        if (viewMode === 'table' ||
            viewMode === 'modalTable')
        {
            alert.parentNode.parentNode.remove();
        }
        else if (viewMode === 'list') {
            alert.parentNode.remove();
        }
        else {
            alert.remove();
        }
    }
    if (obj.error ||
        obj.result.returnedEntities === 0)
    {
        if (viewMode === 'table' ||
            viewMode === 'modalTable')
        {
            const thead = parent.querySelector('tr');
            colspan = thead !== null
                ? thead.querySelectorAll('th').length
                : 0;
            const tfoot = parent.querySelector('tfoot');
            if (tfoot !== null) {
                elClear(tfoot);
            }
            parent = parent.querySelector('tbody');
        }

        if (obj.error) {
            elClear(parent);
            parent.appendChild(errorMsgEl(obj, colspan, viewMode));
        }
        else if (features.featPagination === true ||
                 viewMode === 'modalTable' ||
                 obj.result.offset === 0)
        {
            elClear(parent);
            const emptyContent = typeof emptyContentCallback === 'function'
                ? emptyContentCallback()
                : undefined;
            parent.appendChild(emptyMsgEl(colspan, viewMode, emptyContent));
        }
        if (viewMode === 'table' ||
            viewMode === 'modalTable')
        {
            if (parent.parentNode !== null) {
                unsetUpdateView(parent.parentNode);
            }
        }
        else {
            unsetUpdateView(parent);
        }
        setPagination(0, 0);
        // Return false only if is an error
        return obj.error ? false : true;
    }
    return true;
}
