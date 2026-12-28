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
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/app/init.js'), 'utf8');
const startupMarker = source.lastIndexOf('\n//Start app');
assert.notEqual(startupMarker, -1, 'init.js startup marker must be present');
const routed = [];
const context = vm.createContext({
    window: {},
    Element: class Element {
        constructor(link) {
            this.link = link;
        }

        closest(selector) {
            return selector === 'a' ? this.link : null;
        }
    },
    getData(link, attribute) {
        return attribute === 'href' ? link.href : undefined;
    },
    parseCmd(event, href) {
        routed.push({event: event, href: href});
    }
});
vm.runInContext(source.slice(0, startupMarker), context, {filename: 'init.js'});
const handleNavbarMainClick = vm.runInContext('handleNavbarMainClick', context);
const Element = vm.runInContext('Element', context);

test('main navigation resolves links from nested icon targets', () => {
    routed.length = 0;
    const href = {cmd: 'appGoto', options: [{view: 'Home'}]};
    let prevented = false;
    const event = {
        target: new Element({href: href}),
        preventDefault() {
            prevented = true;
        }
    };

    handleNavbarMainClick(event);

    assert.equal(prevented, true);
    assert.deepEqual(routed, [{event: event, href: href}]);
});

test('main navigation leaves non-link clicks alone', () => {
    let prevented = false;
    const event = {
        target: new Element(null),
        preventDefault() {
            prevented = true;
        }
    };

    handleNavbarMainClick(event);

    assert.equal(prevented, false);
    assert.equal(routed.length, 1);
});
