"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewLibraryOverview_js */

registerOverviewPage({
    "id": "LibraryOverview",
    "title": "Library",
    "listId": "LibraryOverviewList",
    "containerId": "LibraryOverviewContainer",
    "defaults": []
});

/**
 * Loads the library overview layout.
 * @returns {void}
 */
function handleLibraryOverview() {
    loadOverviewPage('LibraryOverview');
}

/**
 * Initializes library overview page interactions.
 * @returns {void}
 */
function initViewLibraryOverview() {
    initOverviewPage('LibraryOverview');
}
