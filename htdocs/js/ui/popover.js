"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module popover_js */

/**
 * Shows a popover with the supplied content.
 * @param {HTMLElement} target triggering element
 * @param {string} title popover title
 * @param {Function} contentCallback callback to create the popover content
 * @param {string} [placement] Bootstrap popover placement
 * @returns {void}
 */
function showPopover(target, title, contentCallback, placement) {
    hidePopover(target);
    if (target.getAttribute('aria-describedby') !== null ||
        target.classList.contains("myMPDnotClickable"))
    {
        return;
    }
    let popoverInit = MympdBootstrap.Popover.getInstance(target);
    if (popoverInit === null) {
        popoverInit = createPopoverSimple(target, title, contentCallback, placement);
    }
    popoverInit.show();
}

/**
 * Hides all popovers
 * @param {EventTarget} [thisEl] triggering element
 * @returns {void}
 */
function hidePopover(thisEl) {
    const popoverEls = document.querySelectorAll('[aria-describedby]');
    for (const el of popoverEls) {
        if (thisEl === el) {
            continue;
        }
        MympdBootstrap.Popover.getInstance(el).hide();
    }
    if (popoverEls.length === 0) {
        const popover = document.querySelector('.popover');
        if (popover !== null) {
            popover.remove();
        }
    }
}

/**
 * Creates a new Bootstrap popover
 * @param {HTMLElement} target triggering element
 * @param {string} title popover title
 * @param {string} [placement] Bootstrap popover placement
 * @returns {object} Bootstrap popover instance
 */
function createPopoverInit(target, title, placement) {
    const options = {
        trigger: 'manual',
        delay: 0,
        dismissible: false,
        title: title,
        template: '<div class="popover" role="tooltip"><div class="popover-arrow"></div><h3 class="popover-header"></h3><div class="popover-body"></div></div>',
        content: 'dummy'
    };
    if (placement !== undefined) {
        // @ts-expect-error Bootstrap's Popover supports placement.
        options.placement = placement;
    }
    return new MympdBootstrap.Popover(target, options);
}

/**
 * Creates the click handler for the popover menu
 * @param {HTMLElement} el container of the menu items
 * @returns {void}
 */
function createPopoverClickHandler(el) {
    el.addEventListener('click', function(eventClick) {
        if (eventClick.target.nodeName === 'A') {
            const cmd = getData(eventClick.target, 'href');
            if (cmd) {
                parseCmd(eventClick, cmd);
                hidePopover();
            }
        }
        else if (eventClick.target.nodeName === 'BUTTON') {
            const cmd = getData(eventClick.target, 'href');
            if (typeof(cmd) === 'object') {
                parseCmd(eventClick, cmd);
            }
            else {
                parseCmdFromJSON(eventClick, cmd);
            }
        }
        eventClick.preventDefault();
        eventClick.stopPropagation();
    }, false);
}

/**
 * Creates a simple popover
 * @param {HTMLElement} target triggering element
 * @param {string} title popover title
 * @param {Function} contentCallback callback to create the popover content
 * @param {string} [placement] Bootstrap popover placement
 * @returns {object} Bootstrap popover instance
 */
function createPopoverSimple(target, title, contentCallback, placement) {
    const popoverInit = createPopoverInit(target, tn(title), placement);
    target.addEventListener('inserted.bs.popover', function() {
        const popoverBody = elCreateEmpty('div', {"class": ["popover-body", "px-0"]});
        popoverInit.tip.querySelector('.popover-body').replaceWith(popoverBody);
        contentCallback(target, popoverBody);
        createPopoverClickHandler(popoverBody);
    }, false);
    return popoverInit;
}
