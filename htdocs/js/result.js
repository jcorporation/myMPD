"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module result_js */

/**
 * Creates an empty list hint
 * @param {number} colspan column count
 * @param {string} mode table or grid
 * @returns {HTMLElement} created row
 */
function emptyMsgEl(colspan, mode) {
    if (mode === 'grid') {
        return elCreateTextTn('div', {"class": ["col", "myMPDnotClickable", "alert", "theme-secondary", "bi", "bi-info-circle"]}, 'Empty list');
    }
    return elCreateNode('tr', {"class": ["myMPDnotClickable"]},
        elCreateNode('td', {"colspan": colspan},
            elCreateTextTn('div', {"class": ["alert", "theme-secondary", "bi", "bi-info-circle"]}, 'Empty list')
        )
    );
}

/**
 * Creates a loading list hint
 * @param {number} colspan column count
 * @param {string} mode table or grid
 * @returns {HTMLElement} created row
 */
//eslint-disable-next-line no-unused-vars
function loadingMsgEl(colspan, mode) {
    if (mode === 'grid') {
        return elCreateTextTn('div', {"class": ["col", "myMPDnotClickable", "alert", "theme-secondary", "bi", "bi-info-circle"]}, 'Loading...');
    }
    return elCreateNode('tr', {"class": ["myMPDnotClickable"]},
        elCreateNode('td', {"colspan": colspan},
            elCreateTextTn('div', {"class": ["alert", "theme-secondary", "bi", "bi-info-circle"]}, 'Loading...')
        )
    );
}

/**
 * Creates an element with the error message
 * @param {object} obj jsonrpc error object
 * @param {number} colspan column count
 * @param {string} mode table or grid
 * @returns {HTMLElement} created row
 */
function errorMsgEl(obj, colspan, mode) {
    if (mode === 'grid') {
        return elCreateTextTn('div', {"class": ["col", "myMPDnotClickable", "alert", "theme-danger", "bi", "bi-exclamation-circle"]}, obj.error.message, obj.error.data);
    }
    return elCreateNode('tr', {"class": ["myMPDnotClickable"]},
        elCreateNode('td', {"colspan": colspan},
            elCreateTextTn('div', {"class": ["alert", "theme-danger", "bi", "bi-exclamation-circle"]}, obj.error.message, obj.error.data)
        )
    );
}

/**
 * Creates an element with the warning message
 * @param {string} message phrase to display
 * @param {number} colspan column count
 * @param {string} mode table or grid
 * @returns {HTMLElement} created row
 */
//eslint-disable-next-line no-unused-vars
function warningMsgEl(message, colspan, mode) {
    if (mode === 'grid') {
        return elCreateTextTn('div', {"class": ["col", "myMPDnotClickable", "alert", "theme-warning", "bi", "bi-exclamation-triangle"]}, message);
    }
    return elCreateNode('tr', {"class": ["myMPDnotClickable"]},
        elCreateNode('td', {"colspan": colspan},
            elCreateTextTn('div', {"class": ["alert", "theme-warning", "bi", "bi-exclamation-triangle"]}, message)
        )
    );
}

/**
 * Wrapper for checkResult with id selector
 * @param {object} obj jsonrpc object to check
 * @param {string} parentid parent id of element to add the result message
 * @param {string|undefined} mode table or grid
 * @returns {boolean} true = result is not an error, else false
 */
function checkResultId(obj, parentid, mode) {
    if (mode === undefined) {
        mode = settings['view' + app.current.view].mode;
    }
    return checkResult(obj, document.querySelector('#' + parentid), mode);
}

/**
 * Checks the json response for an error object or empty result
 * and displays the error in the table body.
 * @param {object} obj jsonrpc object to check
 * @param {HTMLElement} parent element to add the result message
 * @param {string|undefined} mode One off table, grid, list or modalTable
 * @returns {boolean} false = result is  empty or an error, else true
 */
function checkResult(obj, parent, mode) {
    if (mode === undefined) {
        /** @type {string} */
        mode = settings['view' + app.current.view].mode;
    }
    //remove old alert
    const alert = parent.querySelector('.alert');
    let colspan = 0;
    if (alert) {
        if (mode === 'table') {
            alert.parentNode.parentNode.remove();
        }
        else {
            alert.remove();
        }
    }
    if (obj.error ||
        obj.result.returnedEntities === 0)
    {
        if (mode === 'table' ||
            mode === 'modalTable')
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
            parent.appendChild(errorMsgEl(obj, colspan, mode));
        }
        else if (features.featPagination === true ||
                 mode === 'modalTable' ||
                 obj.result.offset === 0)
        {
            elClear(parent);
            parent.appendChild(emptyMsgEl(colspan, mode));
        }
        if (mode === 'table' ||
            mode === 'modalTable')
        {
            unsetUpdateView(parent.parentNode);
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
