"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/
/* exported loadOpenRPCschema */

/** @type {object|null} */
let openRPCschema = null;
/** @type {Promise<object>|null} */
let openRPCschemaPromise = null;

/**
 * Loads the OpenRPC document for standalone API tooling pages.
 * @returns {Promise<object>} OpenRPC document.
 */
function loadOpenRPCschema() {
    if (openRPCschema !== null) {
        return Promise.resolve(openRPCschema);
    }
    if (openRPCschemaPromise === null) {
        openRPCschemaPromise = fetch('../../assets/openrpc.json').then(function(response) {
            if (response.ok === false) {
                throw new Error('Unable to load the OpenRPC document: ' + response.status);
            }
            return response.json();
        }).then(function(document) {
            openRPCschema = document;
            return document;
        });
    }
    return openRPCschemaPromise;
}
