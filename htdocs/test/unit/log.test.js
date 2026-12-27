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
const consoleCalls = [];
const logs = [];
let timestamp = 100;
const context = vm.createContext({
    settings: { loglevel: 7 },
    severityNames: ['emerg', 'alert', 'crit', 'error', 'warn', 'notice', 'info', 'debug'],
    logs: logs,
    logsMax: 20,
    getTimestamp() {
        return timestamp++;
    },
    console: {
        error(message) {
            consoleCalls.push(['error', message]);
        },
        warn(message) {
            consoleCalls.push(['warn', message]);
        },
        log(message) {
            consoleCalls.push(['log', message]);
        },
        debug(message) {
            consoleCalls.push(['debug', message]);
        }
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/app/log.js'), 'utf8');
vm.runInContext(source, context, { filename: 'log.js' });
const logger = vm.runInContext('({ logLog, logSeverity, logError, logWarn, logInfo, logDebug })', context);

test('severity logging selects console methods and stores timestamped records', () => {
    timestamp = 100;
    consoleCalls.length = 0;
    logs.length = 0;
    const cases = [
        ['emerg', 'error'],
        ['alert', 'error'],
        ['crit', 'error'],
        ['error', 'error'],
        ['warn', 'warn'],
        ['notice', 'log'],
        ['info', 'log'],
        ['debug', 'debug']
    ];

    for (const [severity, consoleMethod] of cases) {
        logger.logSeverity(severity, severity + ' message');
        assert.deepEqual(consoleCalls.at(-1), [consoleMethod, severity + ': ' + severity + ' message']);
    }
    logger.logSeverity('unknown', 'ignored');

    assert.equal(consoleCalls.length, cases.length);
    assert.deepEqual(logs.map((entry) => ({ ...entry })), cases.map(([severity], index) => ({
        timestamp: 100 + index,
        severity: index,
        message: severity + ' message'
    })));
});

test('severity threshold suppresses console and buffer output', () => {
    timestamp = 100;
    consoleCalls.length = 0;
    logs.length = 0;
    context.settings.loglevel = 4;

    logger.logWarn('visible warning');
    logger.logInfo('hidden information');
    logger.logDebug('hidden debug');

    assert.deepEqual(consoleCalls, [['warn', 'warn: visible warning']]);
    assert.deepEqual(logs.map((entry) => ({ ...entry })), [{
        timestamp: 100,
        severity: 4,
        message: 'visible warning'
    }]);
    context.settings.loglevel = 7;
});

test('logLog formats Error values and keeps the configured buffer size', () => {
    timestamp = 100;
    consoleCalls.length = 0;
    logs.length = 0;
    context.logsMax = 2;
    const message = vm.runInContext('new Error("primary failure")', context);
    const detail = vm.runInContext('new Error("underlying cause")', context);

    logger.logError(message, detail);
    assert.deepEqual({ ...logs[0] }, {
        timestamp: 100,
        severity: 3,
        message: 'primary failure: underlying cause'
    });
    logger.logInfo('second');
    logger.logInfo('third');

    assert.equal(consoleCalls[0][1], 'error: primary failure: underlying cause');
    assert.deepEqual(logs.map((entry) => ({ ...entry })), [
        { timestamp: 101, severity: 6, message: 'second' },
        { timestamp: 102, severity: 6, message: 'third' }
    ]);
    context.logsMax = 20;
});
