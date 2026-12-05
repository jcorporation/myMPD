"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Result returned by an individual JSON-RPC request.
 * @typedef {Object} ApiRequestResult
 * @property {*} obj Parsed JSON-RPC response, or null when unavailable.
 * @property {boolean} success Whether the request and any response check succeeded.
 */

/**
 * Checks an otherwise successful JSON-RPC response.
 * @callback ApiResponseCheck
 * @param {*} obj Parsed JSON-RPC response.
 * @returns {boolean|void} False marks the request as failed; other values pass.
 */

/**
 * Summary returned by one registered API test.
 * @typedef {Object} ApiTestCategoryResult
 * @property {boolean} rc Whether the whole test passed.
 * @property {string} msg Test summary or failure details.
 */

const subdir = window.location.pathname.replace('/test/apitest/index.html', '').replace(/\/$/, '');
const jsonrpcClientIdMin = 100000;
const jsonrpcClientIdMax = 999999;
const jsonrpcClientId = Math.floor(Math.random() * (jsonrpcClientIdMax - jsonrpcClientIdMin + 1) + jsonrpcClientIdMin);
let jsonrpcRequestId = 0;
let counter = 0;
let error = 0;
let invalid = 0;
let ok = 0;
let time_start = 0;
let time_end = 0;
let checkOk = 0;
let checkError = 0;
let currentTest = '';
let testsRunning = false;

//escapes html characters to avoid xss
/**
 * Escapes HTML-sensitive characters in a value before rendering it as markup.
 * @param {*} x Value to escape when it is a string.
 * @returns {*} The escaped string, or the original non-string value.
 */
function e(x) {
    if (x!== undefined && isNaN(x)) {
        return x.replace(/([<>"'])/g, function(m0, m1) {
            if (m1 === '<') return '&lt;';
            else if (m1 === '>') return '&gt;';
            else if (m1 === '"') return '&quot;';
            else if (m1 === '\'') return '&apos;';
        });
    }
    return x;
}

/**
 * Toggles the request and response details for a test result row.
 * @param {HTMLElement} target Element within the clicked result row.
 * @returns {void}
 */
function showDetails(target) {
    const requestDetails = target.closest('tr').querySelector('.request');
    const responseDetails = target.closest('tr').querySelector('.response');
    if (requestDetails.classList.contains('d-none')) {
        requestDetails.classList.remove('d-none');
        responseDetails.classList.remove('responseHide');
    }
    else {
        requestDetails.classList.add('d-none');
        responseDetails.classList.add('responseHide');
    }
}

/**
 * Adds one API request result row and updates the request/check counters.
 * @param {{method: string}} cmd JSON-RPC request being reported.
 * @param {string} state Request state: "ok", "invalid", or "error".
 * @param {boolean|null} check Optional result of the response check.
 * @param {*} response Response text or error detail to display.
 * @param {string} [description] Human-readable test step description.
 * @returns {void}
 */
function setTest(cmd, state, check, response, description) {
    counter++;
    let color;
    if (state === 'ok') {
        ok++;
        color = 'green';
    }
    else if (state === 'invalid') {
        invalid++;
        color = 'yellow';
    }
    else {
        error++;
        color = 'red';
    }
    if (check === true) {
        checkOk++;
        color = 'green';
    }
    else if (check === false) {
        checkError++;
        color = 'red';
    }
    const duration = time_end - time_start;

    document.getElementById('testCount').textContent = 'Requests: ' + ok + ' ok, ' +
        invalid + ' invalid, ' +
        error + ' errors, ' +
        'Checks: ' +
        checkOk + ' ok, ' +
        checkError + ' error';
    const tr = document.createElement('tr');
    tr.innerHTML = '<td class="counter">' + counter + '</td>' +
        '<td>' + e(currentTest) + ' / ' + e(description || cmd.method) +
            '<small class="d-block">' + cmd.method + '</small><div class="request d-none">' + e(JSON.stringify(cmd)) + '</div></td>' +
        '<td class="text-end">' + duration + '&nbsp;ms</td>' +
        '<td><div class="response responseHide">' + e(response) + '</div></td>';
    tr.childNodes[2].style.backgroundColor = color;
    document.getElementsByTagName('tbody')[0].appendChild(tr);
    tr.childNodes[0].addEventListener('click', function(event) {
        showDetails(event.target);
    });
}

/**
 * Adds a heading row for an API test category.
 * @param {string} testName Name of the test function/category.
 * @returns {void}
 */
function setCatStart(testName) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td class="testCategoryStart" colspan="4"><h4>' + e(testName) + '</h4></td>';
    document.getElementsByTagName('tbody')[0].appendChild(tr);
}

/**
 * Adds the final pass/fail row for an API test category.
 * @param {string} testName Name of the test function/category.
 * @param {{rc: boolean, msg: string}} obj Test result to display.
 * @returns {void}
 */
function setCat(testName, obj) {
    let color;
    if (obj.rc === true) {
        color = 'green';
    } else {
        color = 'red';
    }

    const tr = document.createElement('tr');
    tr.innerHTML = '<td class="testCategory" colspan="4">' + e(testName) + ': ' + e(obj.msg) + '</td>';
    tr.style.backgroundColor = color;
    document.getElementsByTagName('tbody')[0].appendChild(tr);
}

/**
 * Builds example API parameters from the API documentation schema.
 * @param {Object<string, *>} p API parameter definitions.
 * @returns {Object<string, *>} Parameters populated with documented examples.
 */
function apiParamsToObject(p) {
    let args = {};
    for (const param in p) {
        if (p[param].params !== undefined) {
            args[param] = apiParamsToObject(p[param].params);
        }
        else if (p[param].type === APItypes.array ||
                 p[param].type === APItypes.object)
        {
            args[param] = JSON.parse(p[param].example);
        }
        else {
            args[param] = p[param].example;
        }
    }
    return args;
}

/**
 * Creates a JSON-RPC request populated with documented example parameters.
 * @param {string} method API method name.
 * @returns {{jsonrpc: string, id: number, method: string, params: Object<string, *>}} Request object.
 */
function createRequest(method) {
    return {"jsonrpc": "2.0", "id": generateJsonrpcId(), "method": method, "params": apiParamsToObject(APImethods[method].params)};
}

/**
 * Gets the returned entity count from an API response, defaulting to zero.
 * @param {{result?: {returnedEntities?: number}}|null} obj JSON-RPC response.
 * @returns {number} Returned entity count, or zero if unavailable.
 */
function returnedEntities(obj) {
    return obj !== null && obj.result !== undefined &&
        Number.isInteger(obj.result.returnedEntities)
        ? obj.result.returnedEntities
        : 0;
}

/**
 * Checks that a response's returned entity count matches its data array length.
 * @param {{result?: {returnedEntities?: number, data?: Array<*>}}|null} obj JSON-RPC response.
 * @returns {boolean} True when the count and data array are consistent.
 */
function checkReturnedEntities(obj) {
    return obj !== null && obj.result !== undefined &&
        Number.isInteger(obj.result.returnedEntities) &&
        Array.isArray(obj.result.data) &&
        obj.result.returnedEntities === obj.result.data.length;
}

/**
 * Adds a labeled failure when an API request result is unsuccessful.
 * @param {string[]} failures Failure descriptions to accumulate.
 * @param {{success: boolean}} result API request result.
 * @param {string} description Description of the request/test step.
 * @returns {boolean} Whether the request succeeded.
 */
function recordFailure(failures, result, description) {
    if (!result.success) {
        failures.push(description);
        return false;
    }
    return true;
}

/**
 * Adds a labeled failure when a local test assertion is false.
 * @param {string[]} failures Failure descriptions to accumulate.
 * @param {boolean} passed Whether the assertion passed.
 * @param {string} description Description of the assertion.
 * @returns {boolean} The assertion result.
 */
function recordAssertion(failures, passed, description) {
    if (!passed) {
        failures.push(description);
    }
    return passed;
}

/**
 * Builds the standard category result consumed by the test runner.
 * @param {string[]} failures Failure descriptions accumulated by a test.
 * @returns {{rc: boolean, msg: string}} Category pass/fail result.
 */
function testResult(failures) {
    const success = failures.length === 0;
    return {
        rc: success,
        msg: success
            ? 'successful'
            : 'failed: ' + failures.join('; ')
    };
}

/**
 * Generates a JSON-RPC request ID while keeping the client ID constant.
 * The request ID wraps after reaching 999.
 * @returns {number} Generated request ID.
 */
function generateJsonrpcId() {
    jsonrpcRequestId = jsonrpcRequestId === 999
        ? 0
        : ++jsonrpcRequestId;
    return jsonrpcClientId * 1000 + jsonrpcRequestId;
}

/**
 * Creates, sends, and records one API test request.
 * Supplied parameters replace the documented example parameters.
 * @param {string[]} failures Failure descriptions to accumulate.
 * @param {string} method API method name.
 * @param {Object<string, *>} [params] Request parameters; omitted to use documented examples.
 * @param {string} description Human-readable test step description.
 * @param {ApiResponseCheck|null} [check_callback] Optional successful-response check.
 * @returns {Promise<ApiRequestResult>} Parsed response and success status.
 */
async function runApiTest(failures, method, params, description, check_callback = null) {
    const request = createRequest(method);
    if (params !== undefined) {
        request.params = params;
    }
    const result = await sendRequest(request, check_callback, description);
    recordFailure(failures, result, description || method);
    return result;
}

/**
 * Records a failed API request and returns the standard failed result object.
 * @param {{method: string}} request JSON-RPC request that failed.
 * @param {string} state Failure state: "invalid" or "error".
 * @param {string} message Failure detail to display.
 * @param {string} [description] Human-readable test step description.
 * @param {*} [obj] Parsed response, when one was received.
 * @param {boolean|null} [check] Optional failed check result.
 * @returns {ApiRequestResult} Failed request result.
 */
function requestFailure(request, state, message, description, obj, check) {
    setTest(request, state, check, message, description);
    return { obj: obj === undefined ? null : obj, success: false };
}

/**
 * Sends one JSON-RPC request, validates its response, and renders the result.
 * @param {{jsonrpc: string, id: number, method: string, params: Object<string, *>}} request JSON-RPC request.
 * @param {ApiResponseCheck|null} check_callback Optional successful-response check.
 * @param {string} [description] Human-readable test step description.
 * @returns {Promise<ApiRequestResult>} Parsed response and success status.
 */
async function sendRequest(request, check_callback, description) {
    document.getElementById('testProgress').textContent = 'Running ' + JSON.stringify(request);
    time_start = new Date().getTime();
    const uri = subdir + '/api/default';
    let response;
    try {
        response = await fetch(uri, {
            method: 'POST',
            mode: 'same-origin',
            credentials: 'same-origin',
            cache: 'no-store',
            redirect: 'follow',
            headers: {
                'Content-Type': 'application/json',
                'X-myMPD-Session': myMPDsession
            },
            body: JSON.stringify(request)
        });
    }
    catch(error) {
        time_end = new Date().getTime();
        return requestFailure(request, 'error', 'Request failed: ' + error, description);
    }
    time_end = new Date().getTime();

    if (response.ok === false) {
        let responseText;
        try {
            responseText = await response.text();
        }
        catch(error) {
            responseText = 'Could not read response: ' + error;
        }
        return requestFailure(request, 'error', 'HTTP ' + response.status + ': ' + responseText, description);
    }

    let obj;
    try {
        obj = await response.json();
    }
    catch(error) {
        return requestFailure(request, 'invalid', 'JSON parse error: ' + error, description);
    }

    let success = false;
    if (obj === null || typeof obj !== 'object' ||
        obj.jsonrpc !== '2.0' || obj.id !== request.id ||
        (!Object.prototype.hasOwnProperty.call(obj, 'result') &&
         !Object.prototype.hasOwnProperty.call(obj, 'error')))
    {
        return requestFailure(request, 'invalid', 'Invalid response: ' + JSON.stringify(obj), description, obj);
    }
    else if (Object.prototype.hasOwnProperty.call(obj, 'error')) {
        return requestFailure(request, 'error', JSON.stringify(obj), description, obj);
    }
    else {
        let checkResult = null;
        try {
            if (check_callback !== null) {
                checkResult = check_callback(obj);
            }
            success = checkResult !== false;
            setTest(request, 'ok', checkResult, JSON.stringify(obj), description);
        }
        catch(error) {
            return requestFailure(request, 'invalid', 'Check failed: ' + error, description, obj, false);
        }
    }
    return { obj: obj, success: success };
}

/**
 * Enables or disables the test category selection controls.
 * @param {boolean} enabled Whether the controls should be enabled.
 * @returns {void}
 */
function setTestSelectionEnabled(enabled) {
    document.querySelectorAll('#testCategories input[type="checkbox"]').forEach(function(input) {
        input.disabled = !enabled;
    });
    document.getElementById('runSelectedTests').disabled = !enabled;
    document.getElementById('selectAllTests').disabled = !enabled;
    document.getElementById('clearTestSelection').disabled = !enabled;
}

/**
 * Populates the category selector and wires its controls.
 * @returns {void}
 */
function initializeTestSelection() {
    const container = document.getElementById('testCategories');
    for (let i = 0; i < apiTests.length; i++) {
        const checkbox = document.createElement('input');
        checkbox.className = 'form-check-input';
        checkbox.type = 'checkbox';
        checkbox.value = i;

        const name = document.createElement('span');
        name.className = 'form-check-label';
        name.textContent = apiTests[i].name;

        const label = document.createElement('label');
        label.className = 'form-check form-check-inline';
        label.append(checkbox, name);

        const col = document.createElement('div');
        col.className = 'col-6 col-sm-4 col-md-3 col-lg-2';
        col.appendChild(label);
        container.appendChild(col);
    }

    document.getElementById('selectAllTests').addEventListener('click', function() {
        container.querySelectorAll('input[type="checkbox"]').forEach(function(checkbox) {
            checkbox.checked = true;
        });
    });
    document.getElementById('clearTestSelection').addEventListener('click', function() {
        container.querySelectorAll('input[type="checkbox"]').forEach(function(checkbox) {
            checkbox.checked = false;
        });
    });
    document.getElementById('runSelectedTests').addEventListener('click', main);
}

/**
 * Runs the selected API test categories sequentially and renders their results.
 * @returns {Promise<void>}
 */
async function main() {
    if (testsRunning) {
        return;
    }

    const selectedTests = Array.from(document.querySelectorAll('#testCategories input[type="checkbox"]'))
        .filter(function(checkbox) {
            return checkbox.checked;
        })
        .map(function(checkbox) {
            return apiTests[Number(checkbox.value)];
        });
    if (selectedTests.length === 0) {
        document.getElementById('testRunStatus').textContent = 'Select at least one test category.';
        return;
    }

    testsRunning = true;
    setTestSelectionEnabled(false);
    document.querySelector('tbody').innerHTML = '';
    counter = 0;
    error = 0;
    invalid = 0;
    ok = 0;
    checkOk = 0;
    checkError = 0;
    document.getElementById('testCount').textContent = '';
    document.getElementById('testRunStatus').textContent = 'Running selected test categories...';

    for (const test of selectedTests) {
        currentTest = test.name;
        try {
            setCatStart(test.name);
            const result = await test();
            setCat(test.name, result);
        }
        catch(error) {
            setCat(test.name, {
                rc: false,
                msg: 'Unhandled exception: ' + error
            });
        }
    }

    document.getElementById('testProgress').textContent = '';
    document.getElementById('testRunStatus').textContent = 'Finished running selected test categories.';
    setTestSelectionEnabled(true);
    testsRunning = false;
}

initializeTestSelection();
