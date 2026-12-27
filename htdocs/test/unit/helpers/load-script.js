"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sourceDirectory = path.resolve(__dirname, '../../../js');

/**
 * Loads a production script into a test's VM context.
 * @param {object} context VM context configured by the test.
 * @param {string} filename Path relative to htdocs/js.
 */
function loadScript(context, filename) {
    const sourcePath = path.join(sourceDirectory, filename);
    const source = fs.readFileSync(sourcePath, 'utf8');
    vm.runInContext(source, context, { filename: filename });
}

module.exports = { loadScript };
