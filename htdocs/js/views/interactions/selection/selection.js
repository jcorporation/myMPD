"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module selection_js */

/**
 * Switches the select mode of current displayed list
 * @param {EventTarget} target triggering button
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function switchListMode(target) {
    const list = elGetById(app.current.view + 'List');
    const mode = list.getAttribute('data-mode');

    if (mode === null) {
        list.setAttribute('data-mode', 'select');
        target.classList.add("myMPDselected");
        target.classList.remove("rounded-end");
        target.nextElementSibling.classList.remove("d-none");
    }
    else {
        list.removeAttribute('data-mode');
        target.classList.remove("myMPDselected");
        target.classList.add("rounded-end");
        target.nextElementSibling.classList.add("d-none");
        selectAllEntries(list, false);
    }
}

/**
 * Select or unselect all entries
 * @param {HTMLElement} list table element
 * @param {boolean} select true = select all rows, false = clear selection
 * @returns {void}
 */
function selectAllEntries(list, select) {
    const viewMode = settings['view' + app.current.view].mode;
    const entries = viewMode === 'table'
        ? list.querySelectorAll('tbody > tr')
        : viewMode === 'grid'
            ? list.querySelectorAll('.col')
            : list.querySelectorAll('.list-group-item');
    let firstType = undefined;
    for (const entry of entries) {
        if (entry.classList.contains("myMPDnotClickable") === false &&
            entry.lastElementChild.lastElementChild !== null)
        {
            firstType = getData(entry, 'type');
            break;
        }
    }
    for (const entry of entries) {
        const check = viewMode === 'table'
            ? entry.lastElementChild.lastElementChild
            : viewMode === 'grid'
                ? entry.querySelector('.card-footer > .myMPDselect')
                : entry.querySelector('.myMPDlistActions > .myMPDselect');
        if (check === null ||
            entry.classList.contains("myMPDnotClickable") ||
            (getData(entry, 'type') !== firstType && select === true))
        {
            // Skip entries with no select link and entries with different types
            continue;
        }
        if (select === true) {
            if (viewMode === 'table' ||
                viewMode === 'list')
            {
                entry.classList.add("myMPDselected");
            }
            else {
                entry.firstElementChild.classList.add("myMPDselected");
            }
            setIconClass(check, iconNames.checked);
        }
        else {
            if (viewMode === 'table' ||
                viewMode === 'list')
            {
                entry.classList.remove("myMPDselected");
            }
            else {
                entry.firstElementChild.classList.remove("myMPDselected");
            }
            setIconClass(check, iconNames.unchecked);
        }
    }
    showSelectionCount();
}

/**
 * Checks if list is in select mode and selects the entries
 * @param {Event} event triggering event
 * @returns {boolean} true if list is in select mode, else false
 */
function selectEntry(event) {
    const list = settings['view' + app.current.view].mode === 'table'
        ? event.target.closest('TABLE')
        : settings['view' + app.current.view].mode === 'grid'
            ? event.target.closest('.myMPDgrid')
            : event.target.closest('.list-group');
    if (list === null) {
        return false;
    }
    const mode = list.getAttribute('data-mode');
    if (event.ctrlKey &&
        mode === null)
    {
        //enable select mode
        switchListMode(elGetById(app.current.view + 'SelectModeBtn'));
    }
    else if (mode === null) {
        return false;
    }
    //in list select mode
    const entry = settings['view' + app.current.view].mode === 'table'
        ? event.target.closest('TR')
        : settings['view' + app.current.view].mode === 'grid'
            ? event.target.closest('.card')
            : event.target.closest('.list-group-item');
    if (entry.classList.contains("myMPDnotClickable") &&
        event.target.parentNode.nodeName !== 'TH') {
        return true;
    }
    if (event.target.parentNode.nodeName === 'TH') {
        const select = event.target.classList.contains('bi-' + iconNames.unchecked);
        setIconClass(/** @type {HTMLElement} */ (event.target), select === true
            ? iconNames.checked
            : iconNames.unchecked);
        selectAllEntries(list, select);
    }
    else if (event.shiftKey) {
        let lastPos = getData(list, 'last-selected');
        if (lastPos === undefined) {
            lastPos = 0;
        }
        const pos = settings['view' + app.current.view].mode === 'table'
            ? elGetIndex(entry)
            : elGetIndex(entry.parentNode);
        setData(list, 'last-selected', pos);
        let first;
        let last;
        if (lastPos < pos) {
            first = lastPos;
            last = pos;
        }
        else {
            first = pos;
            last = lastPos;
        }
        const viewMode = settings['view' + app.current.view].mode;
        const entries = viewMode === 'table'
            ? list.querySelector('tbody').querySelectorAll('tr')
            : viewMode === 'grid'
                ? list.querySelectorAll('.col')
                : list.querySelectorAll('.list-group-item');
        const firstType = getData(entries[first], 'type');
        for (let i = first; i <= Math.min(last, entries.length - 1); i++) {
            if (getData(entries[i], 'type') !== firstType) {
                continue;
            }
            if (viewMode === 'table' || viewMode === 'list') {
                selectSingleEntry(entries[i], true);
            }
            else {
                selectSingleEntry(entries[i].firstElementChild, true);
            }
        }
    }
    else {
        selectSingleEntry(entry, null);
        if (settings['view' + app.current.view].mode === 'table') {
            setData(list, 'last-selected', elGetIndex(entry));
        }
        else {
            setData(list, 'last-selected', elGetIndex(entry.parentNode));
        }
    }
    showSelectionCount();
    event.preventDefault();
    event.stopPropagation();
    return true;
}

/**
 * Selects / unselects a single row
 * @param {HTMLElement} entry entry to select or unselect
 * @param {boolean} [select] true = select, false = unselect, null = toggle
 * @returns {void}
 */
function selectSingleEntry(entry, select) {
    const check = settings['view' + app.current.view].mode === 'table'
        ? entry.lastElementChild.lastElementChild
        : settings['view' + app.current.view].mode === 'grid'
            ? entry.querySelector('.card-footer > .myMPDselect')
            : entry.querySelector('.myMPDlistActions > .myMPDselect');
    if (check === null) {
        return;
    }
    if ((select === null && entry.classList.contains("myMPDselected")) ||
        select === false)
    {
        setIconClass(check, iconNames.unchecked);
        entry.classList.remove("myMPDselected");
    }
    else {
        setIconClass(check, iconNames.checked);
        entry.classList.add("myMPDselected");
    }
}

/**
 * Shows the number of selections in the dropdown
 * @returns {void}
 */
function showSelectionCount() {
    const list = elGetById(app.current.view + 'List');
    const dropdown = document.querySelector('#' + app.current.view + 'SelectionDropdown');
    const entries = settings['view' + app.current.view].mode === 'table'
        ? list.querySelectorAll('tbody > tr.myMPDselected')
        : list.querySelectorAll('div > div.myMPDselected');
    const count = entries.length;
    let validSelection = true;
    if (count > 1) {
        const firstType = getData(entries[0], 'type');
        for (const entry of entries) {
            if (getData(entry, 'type') !== firstType) {
                validSelection = false;
                break;
            }
        }
    }
    if (validSelection === true) {
        dropdown.querySelector('small').textContent = count + ' ' + tn('selected');
    }
    else {
        dropdown.querySelector('small').textContent = tn('Invalid selection');
    }
    const btns = dropdown.querySelectorAll('button');
    for (const btn of btns) {
        if (count === 0 ||
            validSelection === false)
        {
            btn.setAttribute('disabled', 'disabled');
        }
        else {
            btn.removeAttribute('disabled');
        }
    }
}
