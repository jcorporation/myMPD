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
const messages = [];
const logs = [];
let loglevel = 4;

/**
 * Creates a table body that records rendered rows in insertion order.
 * @returns {object} Table body fixture.
 */
function createTableBody() {
    return {
        rows: [],
        get firstElementChild() {
            return this.rows.length > 0 ? this.rows[0] : null;
        },
        insertBefore(row) {
            this.rows.unshift(row);
        },
        appendChild(row) {
            this.rows.push(row);
        },
        querySelector(selector) {
            return selector === 'tr' && this.rows.length > 0 ? this.rows[0] : null;
        }
    };
}

const messagesBody = createTableBody();
const logsBody = createTableBody();
const elements = {
    modalNotificationsMessagesList: {
        querySelector() {
            return messagesBody;
        }
    },
    modalNotificationsLogsList: {
        querySelector() {
            return logsBody;
        }
    }
};
const context = vm.createContext({
    messages: messages,
    logs: logs,
    severityNames: ['emerg', 'alert', 'crit', 'error', 'warn', 'notice', 'info', 'debug'],
    facilities: { general: 'General', queue: 'Queue' },
    document: {
        createTextNode(textContent) {
            return { nodeName: '#text', textContent: textContent };
        }
    },
    elGetById(id) {
        return elements[id];
    },
    elClear(element) {
        element.rows.length = 0;
    },
    getSelectValueId() {
        return loglevel;
    },
    fmtTime(timestamp) {
        return 'time-' + timestamp;
    },
    tn(phrase) {
        return 'translated:' + phrase;
    },
    elCreateText(tagName, attributes, textContent) {
        return { nodeName: tagName.toUpperCase(), textContent: String(textContent) };
    },
    elCreateNodes(tagName, attributes, children) {
        return { nodeName: tagName.toUpperCase(), children: Array.from(children) };
    },
    createSeverityIconList(severity) {
        return { nodeName: 'SPAN', severity: severity };
    },
    emptyMsgEl(columns, type) {
        return { nodeName: 'TR', empty: true, columns: columns, type: type };
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/dialogs/modalNotifications.js'), 'utf8');
vm.runInContext(source, context, { filename: 'modalNotifications.js' });
const showMessages = vm.runInContext('showMessages', context);
const showLogs = vm.runInContext('showLogs', context);

/**
 * Clears rows and source records before each table-rendering test.
 * @returns {void}
 */
function resetFixtures() {
    messages.length = 0;
    logs.length = 0;
    messagesBody.rows.length = 0;
    logsBody.rows.length = 0;
    loglevel = 4;
}

test('showMessages filters by severity and renders an empty state when none match', () => {
    resetFixtures();
    messages.push(
        { timestamp: 10, facility: 'queue', severity: 3, occurrence: 1, message: 'Queue error' },
        { timestamp: 11, facility: 'general', severity: 4, occurrence: 2, message: 'Warning' },
        { timestamp: 12, facility: 'general', severity: 6, occurrence: 1, message: 'Information' }
    );

    showMessages();

    assert.deepEqual(messagesBody.rows.map((row) => [
        row.children[0].textContent,
        row.children[1].children[0].severity,
        row.children[1].children[1].textContent,
        row.children[2].textContent,
        row.children[3].children[0].textContent
    ]), [
        ['time-11', 4, 'translated:General', '2', 'Warning'],
        ['time-10', 3, 'translated:Queue', '1', 'Queue error']
    ]);

    loglevel = 0;
    showMessages();

    assert.equal(messagesBody.rows.length, 1);
    assert.deepEqual(messagesBody.rows[0], {
        nodeName: 'TR',
        empty: true,
        columns: 4,
        type: 'table'
    });
});

test('showLogs filters by severity and renders a three-column empty state', () => {
    resetFixtures();
    logs.push(
        { timestamp: 20, severity: 2, message: 'Critical entry' },
        { timestamp: 21, severity: 5, message: 'Notice entry' }
    );

    showLogs();

    assert.equal(logsBody.rows.length, 1);
    assert.deepEqual(logsBody.rows[0].children.map((cell) => cell.textContent), [
        'time-20',
        'translated:crit',
        'Critical entry'
    ]);

    loglevel = 0;
    showLogs();

    assert.equal(logsBody.rows.length, 1);
    assert.deepEqual(logsBody.rows[0], {
        nodeName: 'TR',
        empty: true,
        columns: 3,
        type: 'table'
    });
});
