"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

test('custom overview widgets refresh on their configured notification while mounted and active', () => {
    let refreshes = 0;
    const item = {
        type: 'widget_script',
        refreshEvent: 'update_database'
    };
    const card = {
        isConnected: true,
        querySelector() {
            return null;
        }
    };
    const context = vm.createContext({
        app: { current: { view: 'OtherView' } },
        getData(target, key) {
            if (key === 'item' || key === 'data') {
                return item;
            }
            if (key === 'pageId') {
                return 'Home';
            }
            return undefined;
        },
        logDebug() {},
        setIconClass() {},
        updateScriptWidget() {
            refreshes++;
        }
    });
    context.card = card;
    context.item = item;
    loadScript(context, 'api/websocket.js');
    loadScript(context, 'views/screens/overview/overview.js');
    loadScript(context, 'views/screens/overview/items.js');

    vm.runInContext('mountOverviewWidget(card, item)', context);
    vm.runInContext('dispatchWebsocketNotification({"method": "update_database"})', context);
    assert.equal(refreshes, 0);

    context.app.current.view = 'Home';
    vm.runInContext('dispatchWebsocketNotification({"method": "update_database"})', context);
    assert.equal(refreshes, 1);

    vm.runInContext('unmountOverviewWidget(card)', context);
    vm.runInContext('dispatchWebsocketNotification({"method": "update_database"})', context);
    assert.equal(refreshes, 1);
});
