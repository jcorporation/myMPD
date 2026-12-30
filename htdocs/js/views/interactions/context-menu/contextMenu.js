"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module contextMenu_js */

/**
 * Shows a context menu in the offcanvas drawer
 * @param {Event} event triggering event
 * @returns {void}
 */
function showContextMenu(event) {
    event.preventDefault();
    event.stopPropagation();
    //get the correct dom node with data for the triggering event
    let target = event.target instanceof Element
        ? event.target.closest('[data-contextmenu]')
        : null;
    if (target === null) {
        target = event.target.nodeName === 'SPAN'
            ? event.target.parentNode
            : event.target;
        if (target.nodeName === 'SMALL') {
            target = target.parentNode;
        }
        if (target.nodeName === 'TD') {
            target = target.closest('tr');
        }
        else if (target.parentNode.classList.contains("card")) {
            target = target.parentNode;
        }
        else if (target.parentNode.parentNode.classList.contains("card")) {
            target = target.parentNode.parentNode;
        }
        else if (target.parentNode.parentNode.parentNode.classList.contains("list-group-item")) {
            target = target.parentNode.parentNode.parentNode;
        }
        else if (target.parentNode.parentNode.classList.contains("list-group-item")) {
            target = target.parentNode.parentNode;
        }
        else if (target.parentNode.classList.contains("list-group-item")) {
            target = target.parentNode;
        }
    }

    const contextMenuType = target.getAttribute('data-contextmenu');
    logDebug('Create new context menu of type ' + contextMenuType);
    showContextMenuOffcanvas(target, contextMenuType);
}
