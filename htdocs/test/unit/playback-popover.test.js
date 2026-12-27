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
const listeners = Object.create(null);
const calls = [];
const footer = {
    describedBy: null,
    getAttribute(name) { return name === 'aria-describedby' ? this.describedBy : null; },
    addEventListener(type, handler) { listeners[type] = handler; }
};
const button = {
    classList: {
        values: new Set(),
        add(value) { this.values.add(value); },
        remove(value) { this.values.delete(value); }
    }
};
const context = vm.createContext({
    currentState: { elapsedTime: 3661 },
    lastSeekStep: 15,
    domCache: { footer: footer },
    MympdBootstrap: { Popover: { getInstance() { return null; } } },
    elGetById(id) { return id === 'advPlaybackControlsBtn' ? button : null; },
    updatePlaybackControls() { calls.push(['update']); },
    showPopover(...args) { calls.push(['show', ...args]); },
    hidePopover() { calls.push(['hide']); },
    fmtSongDuration(seconds) { return 'duration:' + seconds; },
    tn(phrase) { return phrase; },
    elCreateNodes(tag, attributes, children) { return { tag, attributes, children }; },
    elCreateIcon(tag, attributes, icon) { return { tag, attributes, icon }; },
    elCreateTextTn(tag, attributes, text) { return { tag, attributes, text }; },
    elCreateEmpty(tag, attributes) { return { tag, attributes }; }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/ui/playbackPopover.js'), 'utf8');
vm.runInContext(source, context, { filename: 'playbackPopover.js' });
const toggleAdvPlaycontrolsPopover = vm.runInContext('toggleAdvPlaycontrolsPopover', context);
const addActionsPopoverFooter = vm.runInContext('addActionsPopoverFooter', context);

test('playback popover builds controls from current playback state', () => {
    const body = { children: [], appendChild(child) { this.children.push(child); } };
    addActionsPopoverFooter({}, body);

    const nodes = [];
    const visit = node => {
        if (node === null || typeof node !== 'object') return;
        nodes.push(node);
        for (const child of node.children ?? []) visit(child);
    };
    visit(body.children[0]);

    const byId = id => nodes.find(node => node.attributes?.id === id);
    assert.equal(byId('popoverFooterPlayBtn').attributes['data-href'], '{"cmd": "togglePlay", "options": []}');
    assert.equal(byId('popoverFooterSeekInput').attributes.value, '15');
    assert.equal(byId('popoverFooterGotoInput').attributes.value, 'duration:3661');
});

test('playback popover ignores menu clicks without cancelling them', () => {
    calls.length = 0;
    let prevented = false;
    toggleAdvPlaycontrolsPopover({
        target: { closest() { return {}; } },
        preventDefault() { prevented = true; },
        stopPropagation() {}
    });

    assert.equal(prevented, false);
    assert.deepEqual(calls, []);
});

test('playback popover installs controls once and toggles visibility', () => {
    calls.length = 0;
    let prevented = false;
    let stopped = false;
    const event = {
        target: { closest() { return null; } },
        preventDefault() { prevented = true; },
        stopPropagation() { stopped = true; }
    };

    toggleAdvPlaycontrolsPopover(event);
    assert.equal(prevented, true);
    assert.equal(stopped, true);
    assert.equal(typeof listeners['updated.bs.popover'], 'function');
    assert.equal(typeof listeners['show.bs.popover'], 'function');
    assert.equal(typeof listeners['hidden.bs.popover'], 'function');
    assert.equal(calls[0][0], 'show');

    listeners['show.bs.popover']();
    assert.equal(button.classList.values.has('active'), true);
    listeners['updated.bs.popover']();
    listeners['hidden.bs.popover']();
    assert.equal(button.classList.values.has('active'), false);
    assert.ok(calls.some(call => call[0] === 'update'));

    footer.describedBy = 'popover';
    toggleAdvPlaycontrolsPopover(event);
    assert.equal(calls.at(-1)[0], 'hide');
});
