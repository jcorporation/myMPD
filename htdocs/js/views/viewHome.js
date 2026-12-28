"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewHome_js */

registerOverviewPage({
    "id": "Home",
    "title": "Homescreen",
    "listId": "HomeList",
    "containerId": "HomeContainer",
    "defaults": []
});

/**
 * Handles home
 * @returns {void}
 */
function handleHome() {
    loadOverviewPage('Home');
}

/**
 * Registers homescreen notification handlers.
 * @returns {void}
 */
function initViewHomeWebsocketNotifications() {
    initOverviewNotifications();
    initOverviewPage('Home');
}
