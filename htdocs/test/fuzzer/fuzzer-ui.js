"use strict";
/* global blns, fuzzerConfig, getFuzzerMethods, loadOpenRPCschema, runFuzzer, stopFuzzer */
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

let resultCount = 0;
let fuzzerRunning = false;
let maxRequestCount = 0;
const fuzzerStatusColors = ['text-info', 'text-success', 'text-warning', 'text-danger', 'text-body-secondary'];

/**
 * Sets status text and its Bootstrap contextual color.
 * @param {string} message Status message.
 * @param {string} color Bootstrap text color class.
 * @returns {void}
 */
function setFuzzerStatus(message, color) {
    const status = document.getElementById('fuzzerStatus');
    status.textContent = message;
    status.classList.remove(...fuzzerStatusColors);
    status.classList.add(color);
}

/**
 * Renders one fuzz request and its response without inserting untrusted HTML.
 * @param {object} result Fuzz request result.
 * @returns {void}
 */
function renderFuzzResult(result) {
    resultCount++;
    const row = document.createElement('tr');
    const countCell = document.createElement('td');
    countCell.textContent = String(resultCount);
    const requestCell = document.createElement('td');
    requestCell.textContent = JSON.stringify(result.request);
    const statusCell = document.createElement('td');
    const statusBadge = document.createElement('span');
    statusBadge.classList.add('badge');
    const stateStyles = {
        ok: { label: 'OK', badge: 'text-bg-success', row: 'table-success' },
        rpcError: { label: 'JSON-RPC error', badge: 'text-bg-warning', row: 'table-warning' },
        invalid: { label: 'Invalid response', badge: 'text-bg-danger', row: 'table-danger' },
        error: { label: 'Transport error', badge: 'text-bg-danger', row: 'table-danger' }
    };
    const stateStyle = stateStyles[result.state] || { label: 'Unknown', badge: 'text-bg-secondary', row: 'table-secondary' };
    statusBadge.classList.add(stateStyle.badge);
    statusBadge.textContent = stateStyle.label;
    statusCell.appendChild(statusBadge);
    const responseCell = document.createElement('td');
    responseCell.textContent = result.response;
    row.append(countCell, statusCell, requestCell, responseCell);
    row.classList.add(stateStyle.row);
    const tbody = document.querySelector('tbody');
    tbody.appendChild(row);
    if (tbody.rows.length > 20) {
        tbody.deleteRow(0);
    }
}

/**
 * Updates the visible request summary.
 * @param {object} stats Fuzzer counters.
 * @returns {void}
 */
function updateFuzzStats(stats) {
    const summary = document.getElementById('testCount');
    summary.replaceChildren();
    const counters = [
        ['Requests: ' + stats.requests, 'text-bg-secondary'],
        ['Valid: ' + stats.validResponses, 'text-bg-success'],
        ['JSON-RPC errors: ' + stats.jsonRpcErrors, 'text-bg-warning'],
        ['Invalid: ' + stats.invalidResponses, 'text-bg-danger'],
        ['Transport errors: ' + stats.requestErrors, 'text-bg-danger']
    ];
    for (const [label, color] of counters) {
        const badge = document.createElement('span');
        badge.classList.add('badge', color, 'me-1');
        badge.textContent = label;
        summary.appendChild(badge);
    }
}

/**
 * Starts the browser fuzzer against the current myMPD instance.
 * @returns {Promise<void>} Resolves when the run ends.
 */
async function startFuzzer() {
    if (fuzzerRunning) {
        return;
    }
    const requestLimit = Number(document.getElementById('requestLimit').value);
    const seedInput = document.getElementById('fuzzerSeed').value;
    const seed = seedInput === '' ? undefined : Number(seedInput);
    if (!Number.isSafeInteger(requestLimit) || requestLimit < 1 || requestLimit > maxRequestCount) {
        setFuzzerStatus('Enter a request limit from 1 to ' + maxRequestCount + '.', 'text-danger');
        return;
    }
    if (seed !== undefined && (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff)) {
        setFuzzerStatus('Seed must be an unsigned 32-bit integer.', 'text-danger');
        return;
    }
    fuzzerRunning = true;
    resultCount = 0;
    document.querySelector('tbody').replaceChildren();
    document.getElementById('startFuzzer').disabled = true;
    document.getElementById('stopFuzzer').disabled = false;
    setFuzzerStatus('Loading API schema...', 'text-info');
    const reporter = {
        onRequestStart: (request, index, total) => {
            setFuzzerStatus('Fuzzing ' + request.method + ' (' + index + '/' + total + ')', 'text-info');
        },
        onRequest: renderFuzzResult,
        onStats: updateFuzzStats,
        onComplete: (summary) => {
            const message = summary.stopped
                ? 'Stopped after ' + summary.stats.requests + ' requests. ' + summary.stopReason
                : 'Finished ' + summary.stats.requests + ' requests.';
            const color = summary.success ? (summary.stopped ? 'text-warning' : 'text-success') : 'text-danger';
            setFuzzerStatus(message + ' Seed: ' + summary.seed + '.', color);
        }
    };
    try {
        await runFuzzer({
            maxRequests: requestLimit,
            delayMs: 100,
            seed: seed,
            reporter: reporter
        });
    }
    catch(error) {
        setFuzzerStatus('Fuzzer failed: ' + error.message, 'text-danger');
    }
    finally {
        fuzzerRunning = false;
        document.getElementById('startFuzzer').disabled = false;
        document.getElementById('stopFuzzer').disabled = true;
    }
}

/**
 * Stops the current browser fuzz run after its in-flight request.
 * @returns {void}
 */
function requestFuzzerStop() {
    stopFuzzer();
}

/**
 * Updates request limits and the server-state warning.
 * @returns {void}
 */
function updateFuzzerLimit() {
    const methods = getFuzzerMethods();
    const totalRequests = methods.length * blns.length;
    maxRequestCount = Math.min(totalRequests, 10000);
    const requestLimit = document.getElementById('requestLimit');
    requestLimit.max = maxRequestCount;
    if (Number(requestLimit.value) > maxRequestCount) {
        requestLimit.value = maxRequestCount;
    }
    const info = document.getElementById('fuzzerInfo');
    info.textContent = 'All API methods except MYMPD_API_CONNECTION_SAVE are eligible. Fuzzing may modify server state; use only a disposable instance. Requests are spaced 100 ms apart and capped at 10000.';
    info.classList.remove('text-info');
    info.classList.add('text-warning');
}

/**
 * Configures the browser endpoint and starts the UI event handlers.
 * @returns {Promise<void>} Resolves after the OpenRPC schema has loaded.
 */
async function initializeFuzzer() {
    const subdir = window.location.pathname.replace('/test/fuzzer/index.html', '').replace(/\/$/, '');
    fuzzerConfig.apiURL = subdir + '/api/default';
    try {
        await loadOpenRPCschema();
        updateFuzzerLimit();
    }
    catch(error) {
        setFuzzerStatus('Unable to load API schema: ' + error.message, 'text-danger');
        document.getElementById('startFuzzer').disabled = true;
    }
    document.getElementById('startFuzzer').addEventListener('click', startFuzzer);
    document.getElementById('stopFuzzer').addEventListener('click', requestFuzzerStop);
}

initializeFuzzer();
