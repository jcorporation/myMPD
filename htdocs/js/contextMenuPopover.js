"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module contextMenuPopover_js */

/**
 * Shows the context menu popover
 * @param {HTMLElement} target calculated target
 * @param {string} contextMenuType type of the context menu
 * @returns {void}
 */
function showPopover(target, contextMenuType) {
    hidePopover(target);
    //context menu is shown
    if (target.getAttribute('aria-describedby') !== null ||
        target.classList.contains("myMPDnotClickable"))
    {
        return;
    }
    //check for existing popover instance
    let popoverInit = MympdBootstrap.Popover.getInstance(target);
    //create it, if no popover instance is found
    if (popoverInit === null) {
        switch (contextMenuType) {
            case 'NavbarPlayback':
            case 'NavbarQueue':
            case 'NavbarBrowse':
                popoverInit = createPopoverSimple(target, target.getAttribute('title'), addMenuItemsNavbarActions);
                break;
            case 'footer':
                popoverInit = createPopoverSimple(target, 'Playback controls', addActionsPopoverFooter);
                domCache.footer.addEventListener('updated.bs.popover', function() {
                    updatePlaybackControls();
                }, false);
                domCache.footer.addEventListener('show.bs.popover', function() {
                    elGetById('advPlaybackControlsBtn').classList.add("active");
                }, false);
                domCache.footer.addEventListener('hidden.bs.popover', function() {
                    elGetById('advPlaybackControlsBtn').classList.remove("active");
                }, false);
                break;
            // No Default
        }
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
            //do not hide popover that should be opened
            continue;
        }
        MympdBootstrap.Popover.getInstance(el).hide();
    }
    if (popoverEls.length === 0) {
        //handle popover dom nodes without a trigger element
        const popover = document.querySelector('.popover');
        if (popover !== null) {
            //simply remove the popover dom node
            popover.remove();
        }
    }
}

/**
 * Creates a new Bootstrap popover
 * @param {EventTarget} target triggering element
 * @param {string} title popover title
 * @returns {object} Bootstrap popover instance
 */
function createPopoverInit(target, title) {
    const options = {
        trigger: 'manual',
        delay: 0,
        dismissible: false,
        title: title,
        template: '<div class="popover" role="tooltip"><div class="popover-arrow"></div><h3 class="popover-header"></h3><div class="popover-body"></div></div>',
        content: 'dummy',
    };

    const popoverType = target.getAttribute('data-contextmenu');
    switch(popoverType) {
        case 'NavbarPlayback':
        case 'NavbarQueue':
        case 'NavbarBrowse':
            // @ts-expect-error
            options.placement = getXpos(target) < 100
                ? 'right'
                : 'bottom';
            break;
        // No Default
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
 * @param {EventTarget} target triggering element
 * @param {string} title popover title
 * @param {Function} contentCallback the callback to create the popover content
 * @returns {object} Bootstrap popover instance
 */
function createPopoverSimple(target, title, contentCallback) {
    const popoverInit = createPopoverInit(target, tn(title));
    //update content after the popover is inserted
    target.addEventListener('inserted.bs.popover', function() {
        const popoverBody = elCreateEmpty('div', {"class": ["popover-body", "px-0"]});
        popoverInit.tip.querySelector('.popover-body').replaceWith(popoverBody);
        contentCallback(target, popoverBody);
        createPopoverClickHandler(popoverBody);
    }, false);
    return popoverInit;
}

/**
 * Callback function to create the navbar context menu body
 * @param {EventTarget} target triggering element
 * @param {HTMLElement} popoverBody element to append the menu items
 * @returns {void}
 */
function addMenuItemsNavbarActions(target, popoverBody) {
    const type = target.getAttribute('data-contextmenu');
    switch(type) {
        case 'NavbarPlayback':
            addMenuItem(popoverBody, {"cmd": "openModal", "options": ["modalPlayback"]}, 'Playback settings');
            addDivider(popoverBody);
            addMenuItemsSingleActions(popoverBody);
            addMenuItemsConsumeActions(popoverBody);
            break;
        case 'NavbarQueue':
            addMenuItem(popoverBody, {"cmd": "sendAPI", "options": [{"cmd": "MYMPD_API_QUEUE_CLEAR"}]}, 'Clear');
            addMenuItem(popoverBody, {"cmd": "sendAPI", "options": [{"cmd": "MYMPD_API_QUEUE_CROP"}]}, 'Crop');
            addMenuItem(popoverBody, {"cmd": "sendAPI", "options": [{"cmd": "MYMPD_API_QUEUE_SHUFFLE"}]}, 'Shuffle');
            addDivider(popoverBody);
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "QueueCurrent"}]}, 'Current queue');
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "QueueLastPlayed"}]}, 'Last played');
            addMenuItem(popoverBody, {"cmd": "gotoJukebox", "options": []}, 'Jukebox queue');
            break;
        case 'NavbarBrowse':
            addMenuItem(popoverBody, {"cmd": "updateDB", "options": ["", false]}, 'Update database');
            addMenuItem(popoverBody, {"cmd": "updateDB", "options": ["", true]}, 'Rescan database');
            addDivider(popoverBody);
            if (features.featTags === true) {
                addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowseDatabaseAlbumList" }]}, 'Albums');
                addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowseDatabaseTagList"}]}, 'Tags');
            }
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowseFilesystem"}]}, 'Filesystem');
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowsePlaylistList"}]}, 'Playlists');
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowseRadioFavorites"}]}, 'Webradio favorites');
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowseRadioWebradiodb"}]}, 'WebradioDB');
            break;
        default:
            logError('Invalid type: ' + type);
    }
}

/**
 * Populates the footer popover
 * @param {EventTarget} target the triggering target
 * @param {Element} popoverBody the popover body
 * @returns {void}
 */
function addActionsPopoverFooter(target, popoverBody) {
    const elapsed = currentState !== null
        ? fmtSongDuration(currentState.elapsedTime)
        : '0:00';
    popoverBody.appendChild(
        elCreateNodes('form', {"class": ["px-5"]}, [
            elCreateNodes('div', {"class": ["btn-group-vertical", "myMPDplaybackPopoverBtns"]}, [
                elCreateNodes('div', {"class": ["btn-group"]}, [
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon", "rounded-start"], "id": "popoverFooterPrevBtn", "data-title-phrase": "Previous", "data-href": '{"cmd": "clickPrev", "options": []}'}, 'skip-start'),
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon"], "id": "popoverFooterPlayBtn", "data-title-phrase": "Play", "data-href": '{"cmd": "togglePlay", "options": []}'}, 'play-fill'),
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon"], "id": "popoverFooterStopBtn", "data-title-phrase": "Stop", "data-href": '{"cmd": "clickStop", "options": []}'}, 'stop'),
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon", "rounded-end"], "id": "popoverFooterNextBtn", "data-title-phrase": "Next", "data-href": '{"cmd": "clickNext", "options": []}'}, 'skip-end')
                ]),
                elCreateTextTn('div', {"class": ["w-100", "text-center", "p-3"]}, 'Seek seconds'),
                elCreateNodes('div', {"class": ["btn-group"]}, [
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon", "rounded-start"], "id": "popoverFooterFastRewindBtn", "data-title-phrase": "Fast rewind", "data-href": '{"cmd": "clickFastRewindValue", "options": []}'}, 'rewind'),
                    elCreateEmpty('input', {"class": ["form-control", "rounded-0", "text-center"], "id": "popoverFooterSeekInput", "aria-label": tn('Seek seconds'), "value": lastSeekStep.toString()}),
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon", "rounded-end"], "id": "popoverFooterFastForwardBtn", "data-title-phrase": "Fast forward", "data-href": '{"cmd": "clickFastForwardValue", "options": []}'}, 'fast-forward')
                ]),
                elCreateTextTn('div', {"class": ["w-100", "text-center", "p-3"]}, 'Goto position'),
                elCreateNodes('div', {"class": ["btn-group"]}, [
                    elCreateEmpty('input', {"class": ["form-control", "rounded-start", "rounded-end-0"], "id": "popoverFooterGotoInput", "aria-label": tn('Goto position'), "value": elapsed}),
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon", "rounded-end"], "id": "popoverFooterGotoBtn", "data-title-phrase": "Goto position", "data-href": '{"cmd": "clickGotoPos", "options": []}'}, 'file-play')
                ])
            ])
        ])
    );
}
