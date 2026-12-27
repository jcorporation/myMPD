"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '../../..');
const calls = [];
const context = vm.createContext({
    features: { featTags: true },
    getXpos() { return 40; },
    showPopover(...args) { calls.push(['showPopover', ...args]); },
    addMenuItem(body, command, phrase) { calls.push(['item', command, phrase]); },
    addDivider() { calls.push(['divider']); },
    addMenuItemsSingleActions() { calls.push(['single']); },
    addMenuItemsConsumeActions() { calls.push(['consume']); },
    logError(message) { calls.push(['error', message]); }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/ui/contextMenuPopover.js'), 'utf8');
vm.runInContext(source, context, { filename: 'contextMenuPopover.js' });
const showContextMenuPopover = vm.runInContext('showContextMenuPopover', context);
const addMenuItemsNavbarActions = vm.runInContext('addMenuItemsNavbarActions', context);

test('navbar context popover selects right placement near the left edge', () => {
    calls.length = 0;
    const target = { getAttribute() { return 'Browse'; } };

    showContextMenuPopover(target);

    assert.deepEqual(calls, [['showPopover', target, 'Browse', context.addMenuItemsNavbarActions, 'right']]);
});

test('browse navbar actions include database tags only when tag support is enabled', () => {
    calls.length = 0;
    const target = { getAttribute() { return 'NavbarBrowse'; } };

    addMenuItemsNavbarActions(target, {});

    assert.ok(calls.some(call => call[0] === 'item' && call[2] === 'Tags'));
    assert.ok(calls.some(call => call[0] === 'item' && call[2] === 'Filesystem'));
    context.features.featTags = false;
    calls.length = 0;
    addMenuItemsNavbarActions(target, {});
    assert.equal(calls.some(call => call[0] === 'item' && call[2] === 'Tags'), false);
});

test('queue navbar actions include queue management and queue navigation', () => {
    calls.length = 0;
    addMenuItemsNavbarActions({ getAttribute() { return 'NavbarQueue'; } }, {});

    assert.deepEqual(calls.filter(call => call[0] === 'item').map(call => call[2]), [
        'Clear', 'Crop', 'Shuffle', 'Current queue', 'Last played', 'Jukebox queue'
    ]);
});
