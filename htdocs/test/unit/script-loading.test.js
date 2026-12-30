"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const projectRoot = path.resolve(__dirname, '../../..');
const generatedOrOptionalScripts = new Set([
    'custom.js',
    'js/bootstrap.js',
    'js/defines.js',
    'js/i18n.js'
]);
const html = fs.readFileSync(path.join(projectRoot, 'htdocs/index.html.in'), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '');
const scripts = Array.from(html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/g), match => match[1]);

test('application script references resolve to source or documented generated assets', () => {
    assert.ok(scripts.length > 0, 'Expected application script references');

    for (const src of scripts) {
        assert.equal(path.isAbsolute(src), false, 'Expected a relative script path: ' + src);
        const resolved = path.resolve(projectRoot, 'htdocs', src);
        assert.ok(resolved.startsWith(path.join(projectRoot, 'htdocs') + path.sep), 'Script escapes htdocs: ' + src);
        if (generatedOrOptionalScripts.has(src) === false) {
            assert.ok(fs.existsSync(resolved), 'Missing application script source: ' + src);
        }
    }
});

test('scripts use responsibility-based paths and app initialization is last', () => {
    const index = src => scripts.indexOf(src);

    assert.equal(scripts.some(src => /^js\/(features|ui|utils)\//.test(src)), false);
    assert.equal(scripts.some(src => /(?:^|\/)(?:popover|contextMenuPopover|playbackPopover)\.js$/.test(src)), false);
    assert.ok(index('js/api/api.js') < index('js/api/http.js'));
    assert.ok(index('js/app/data.js') < index('js/app/commands.js'));
    assert.ok(index('js/app/commands.js') < index('js/views/interactions/helpers.js'));
    assert.equal(scripts.at(-1), 'js/app/init.js');
});
