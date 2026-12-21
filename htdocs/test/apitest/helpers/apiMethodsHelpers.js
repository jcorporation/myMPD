"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/
/* exported runApiMethodTests */

/**
 * Calls API methods with their documented example parameters.
 * @param {string[]} failures Failure descriptions to accumulate.
 * @param {string[]} methods API method names to call.
 * @returns {Promise<void>}
 */
async function runApiMethodTests(failures, methods) {
    for (const method of methods) {
        await runApiTest(failures, method, undefined, 'Call API method with documented examples');
    }
}
