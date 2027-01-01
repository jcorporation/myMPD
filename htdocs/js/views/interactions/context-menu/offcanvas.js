"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module contextMenuOffcanvas_js */

/**
 * Initializes the offcanvas contextmenu
 * @returns {void}
 */
function initContextMenuOffcanvas() {
    document.querySelector('#offcanvasContext > .drawer-body').addEventListener('click', function(event) {
        const link = event.target.closest('a');
        if (link === null) {
            return;
        }
        const cmd = getData(link, 'href');
        if (cmd) {
            parseCmd(event, cmd);
        }
        event.preventDefault();
        const contextMenuEl = elGetById('offcanvasContext');
        MympdBootstrap.Drawer.getOrCreateInstance(contextMenuEl).hide();
    }, false);
}

/**
 * Shows the context menu offcanvas
 * @param {HTMLElement} target calculated target
 * @param {string} contextMenuType type of the context menu
 * @returns {void}
 */
function showContextMenuOffcanvas(target, contextMenuType) {
    const contextMenuEl = elGetById('offcanvasContext');
    const contextMenu = MympdBootstrap.Drawer.getOrCreateInstance(contextMenuEl);

    switch (contextMenuType) {
        case 'viewSettings':
            //view settings
            createContextMenuOffcanvas(target, contextMenuEl, contextMenuType, createMenuViewSettings, undefined);
            break;
        case 'disc':
        case 'work':
            //disc and work actions in album details view
            createContextMenuOffcanvas(target, contextMenuEl, contextMenuType, addMenuItemsAlbumTagActions, undefined);
            break;
        case 'overviewShortcut':
            //home card icon actions
            createContextMenuOffcanvas(target, contextMenuEl, '', createMenuOverviewShortcut, createMenuOverviewShortcutSecondary);
            break;
        case 'overviewWidget':
            //home card widgets actions
            createContextMenuOffcanvas(target, contextMenuEl, '', createMenuOverviewWidget, undefined);
            break;
        default:
            createContextMenuOffcanvas(target, contextMenuEl, '', createMenuLists, createMenuListsSecondary);
    }
    contextMenu.show();
}

/**
 * Populates the offcanvas contextmenu
 * @param {HTMLElement} contextMenuEl contextmenu element
 * @param {string} type type of contextmenu
 * @returns {void}
 */
function createContextMenuOffcanvasInit(contextMenuEl, type) {
    const contextMenuHeader = contextMenuEl.querySelector('.drawer-header');
    const contextMenuBody = contextMenuEl.querySelector('.drawer-body');
    const contextMenuFooter = contextMenuEl.querySelector('.drawer-footer');
    contextMenuBody.removeAttribute('id');
    contextMenuBody.classList.remove("px-5");
    contextMenuBody.scrollTop = 0;
    elClear(contextMenuHeader);
    elClear(contextMenuBody);
    elClear(contextMenuFooter);
    //title
    if (type !== '') {
        const title = elCreateTextTn('h3', {"class": ["drawer-title"]}, typeFriendly[type]);
        setIconClass(title, contextMenuIconNames[type] ?? 'question-circle');
        title.textContent = tn(typeFriendly[type]);
        contextMenuHeader.appendChild(title);
    }
    else {
        contextMenuHeader.appendChild(
            elCreateTextTn('h3', {"class": ["drawer-title"]}, '')
        );
    }
    contextMenuHeader.style.borderBottom = '';
    //close button
    const closeBtn = elCreateEmpty('button', {"class": ["btn", "btn-sm", "ms-auto", "rounded-circle", "bi", "bi-x-lg", "myMPDdialogHeaderButton"], "data-title-phrase": "Close", "aria-label": tn('Close')});
    closeBtn.addEventListener('click', function() {
        MympdBootstrap.Drawer.getOrCreateInstance(contextMenuEl).hide();
    }, false);
    contextMenuHeader.appendChild(closeBtn);
}

/**
 * Creates the contextmenu
 * @param {EventTarget} target triggering element
 * @param {HTMLElement} contextMenuEl contextmenu element
 * @param {string} type contextmenu type
 * @param {Function} contentCallback1 first callback to create the content
 * @param {Function} contentCallback2 second callback to create the content
 * @returns {void}
 */
function createContextMenuOffcanvas(target, contextMenuEl, type, contentCallback1, contentCallback2) {
    createContextMenuOffcanvasInit(contextMenuEl, type);
    const contextMenuTitle = contextMenuEl.querySelector('.drawer-title');
    const contextMenuBody = contextMenuEl.querySelector('.drawer-body');
    const contextMenuFooter = contextMenuEl.querySelector('.drawer-footer');
    contentCallback1(target, contextMenuTitle, contextMenuBody, contextMenuFooter);
    if (isFunction(contentCallback2) === true) {
        /*
        contextMenuBody.appendChild(
            elCreateEmpty('hr', {"class": ["menu-divider"]})
        );
         */
        const contextMenuSubtitle = elCreateEmpty('h3', {"class": ["drawer-title", "mt-7", "mb-3"]});
        contextMenuBody.appendChild(contextMenuSubtitle);
        contentCallback2(target, contextMenuSubtitle, contextMenuBody, contextMenuFooter);
        //remove empty secondary menu
        let lastChild = contextMenuBody.lastElementChild;
        while (lastChild !== null && lastChild.nodeName !== 'A') {
            lastChild.remove();
            lastChild = contextMenuBody.lastElementChild;
        }
    }
    if (contextMenuFooter.children.length === 0) {
        contextMenuFooter.classList.add('d-none');
    }
    else {
        contextMenuFooter.classList.remove('d-none');
    }
}
