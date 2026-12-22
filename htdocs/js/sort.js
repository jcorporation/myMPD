"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module sort_js */

/**
 * Initializes the buttons in the sort dropdown
 * @param {string} appid app id 
 * @returns {void}
 */
function initSortBtns(appid) {
    const sortDesc = elGetById(appid + 'SortDesc');
    sortDesc.addEventListener('click', function(event) {
        event.stopPropagation();
    }, false);
    sortDesc.addEventListener('change', function(event) {
        event.stopPropagation();
        app.current.sort.desc = this.checked;
        appGoto({...app.current, offset: 0});
    }, false);

    elGetById(appid + 'SortTags').addEventListener('click', function(event) {
        if (event.target instanceof HTMLButtonElement) {
            event.preventDefault();
            event.stopPropagation();
            app.current.sort.tag = getData(event.target, 'tag');
            appGoto({...app.current, offset: 0});
        }
    }, false);
}
