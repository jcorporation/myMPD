"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module contextMenuPopover_js */

/**
 * Shows a navbar context menu as a popover.
 * @param {HTMLElement} target triggering element
 * @returns {void}
 */
function showContextMenuPopover(target) {
    const placement = getXpos(target) < 100 ? 'right' : 'bottom';
    showPopover(target, target.getAttribute('title'), addMenuItemsNavbarActions, placement);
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
        case 'NavbarPlaybackGroup':
            addMenuItem(popoverBody, {"cmd": "openModal", "options": ["modalPlayback"]}, 'Playback settings');
            addDivider(popoverBody);
            addMenuItemsSingleActions(popoverBody);
            addMenuItemsConsumeActions(popoverBody);
            addDivider(popoverBody);
            addMenuItem(popoverBody, {"cmd": "clearQueue", "options": []}, 'Clear');
            addMenuItem(popoverBody, {"cmd": "cropQueue", "options": []}, 'Crop');
            addMenuItem(popoverBody, {"cmd": "sendAPI", "options": [{"cmd": "MYMPD_API_QUEUE_SHUFFLE"}]}, 'Shuffle');
            break;
        case 'NavbarQueue':
            addMenuItem(popoverBody, {"cmd": "clearQueue", "options": []}, 'Clear');
            addMenuItem(popoverBody, {"cmd": "cropQueue", "options": []}, 'Crop');
            addMenuItem(popoverBody, {"cmd": "sendAPI", "options": [{"cmd": "MYMPD_API_QUEUE_SHUFFLE"}]}, 'Shuffle');
            addDivider(popoverBody);
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "QueueCurrent"}]}, 'Current queue');
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "QueueLastPlayed"}]}, 'Last played');
            addMenuItem(popoverBody, {"cmd": "gotoJukebox", "options": []}, 'Jukebox queue');
            break;
        case 'NavbarLibrary':
        case 'NavbarBrowse':
            addMenuItem(popoverBody, {"cmd": "updateDB", "options": ["", false]}, 'Update database');
            addMenuItem(popoverBody, {"cmd": "updateDB", "options": ["", true]}, 'Rescan database');
            addDivider(popoverBody);
            if (features.featTags === true) {
                addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowseDatabaseAlbumList"}]}, 'Albums');
                addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowseDatabaseTagList"}]}, 'Tags');
            }
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowseFilesystem"}]}, 'Filesystem');
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowsePlaylistList"}]}, 'Playlists');
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "Search"}]}, 'Search songs');
            break;
        case 'NavbarRadio':
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowseRadioFavorites"}]}, 'Radio favorites');
            addMenuItem(popoverBody, {"cmd": "appGoto", "options": [{"view": "BrowseRadioWebradiodb"}]}, 'WebradioDB');
            break;
        default:
            logError('Invalid type: ' + type);
    }
}
