"use strict";
/* global window, fetch, testConfig, getOpenRPCMethod, apiParamsToObject, loadOpenRPCschema */

/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Result returned by an individual JSON-RPC request.
 * @typedef {object} ApiRequestResult
 * @property {unknown} obj Parsed JSON-RPC response, or null when unavailable.
 * @property {boolean} success Whether the request and any response check succeeded.
 */

/**
 * Checks an otherwise successful JSON-RPC response.
 * @callback ApiResponseCheck
 * @param {unknown} obj Parsed JSON-RPC response.
 * @returns {boolean|void} False marks the request as failed; other values pass.
 */

/**
 * Summary returned by one registered API test.
 * @typedef {object} ApiTestCategoryResult
 * @property {boolean} rc Whether the whole test passed.
 * @property {string} msg Test summary or failure details.
 */

const subdir = typeof window === 'undefined'
    ? ''
    : window.location.pathname.replace('/test/apitest/index.html', '').replace(/\/$/, '');
const jsonrpcClientIdMin = 100000;
const jsonrpcClientIdMax = 999999;
const jsonrpcClientId = Math.floor(Math.random() * (jsonrpcClientIdMax - jsonrpcClientIdMin + 1) + jsonrpcClientIdMin);
let jsonrpcRequestId = 0;
let apiSession = '';
let currentTest = '';
let activeReporter = {};
let testRequestResults = [];
const testStats = {
    requests: 0,
    requestOk: 0,
    requestInvalid: 0,
    requestErrors: 0,
    checksPassed: 0,
    checksFailed: 0,
    caughtErrors: 0
};

/**
 * Sets the session token used for subsequent API requests.
 * @param {string} session myMPD session token.
 * @returns {void}
 */
function setApiTestSession(session) {
    apiSession = session;
}

/**
 * Records one test assertion.
 * @param {boolean} passed Whether the check passed.
 * @returns {void}
 */
function recordCheck(passed) {
    if (passed) {
        testStats.checksPassed++;
    }
    else {
        testStats.checksFailed++;
    }
    if (typeof activeReporter.onStats === 'function') {
        activeReporter.onStats(testStats);
    }
}

/**
 * Records an exception handled by a catch block.
 * @returns {void}
 */
function recordCaughtError() {
    testStats.caughtErrors++;
    if (typeof activeReporter.onStats === 'function') {
        activeReporter.onStats(testStats);
    }
}

/**
 * Builds example API parameters from the OpenRPC method definition.
 * @param {string} method API method name.
 * @returns {{[key: string]: unknown}} Parameters populated with documented examples.
 */
function apiParamsForMethod(method) {
    const methodDefinition = getOpenRPCMethod(method);
    if (methodDefinition === null) {
        throw new Error('Unknown OpenRPC method: ' + method);
    }
    return apiParamsToObject(methodDefinition.params);
}

/**
 * Creates a JSON-RPC request populated with documented example parameters.
 * @param {string} method API method name.
 * @returns {{jsonrpc: string, id: number, method: string, params: {[key: string]: unknown}}} Request object.
 */
function createRequest(method) {
    return { jsonrpc: '2.0', id: generateJsonrpcId(), method: method, params: apiParamsForMethod(method) };
}

/**
 * Checks that a response's returned entity count matches its data array length.
 * @param {{result?: {returnedEntities?: number, data?: Array<unknown>}}|null} obj JSON-RPC response.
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
    recordCheck(passed);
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
        msg: success ? 'successful' : 'failed: ' + failures.join('; ')
    };
}

/**
 * Generates a JSON-RPC request ID while keeping the client ID constant.
 * @returns {number} Generated request ID.
 */
function generateJsonrpcId() {
    jsonrpcRequestId = jsonrpcRequestId === 999 ? 0 : ++jsonrpcRequestId;
    return jsonrpcClientId * 1000 + jsonrpcRequestId;
}

/**
 * Creates, sends, and records one API test request.
 * Supplied parameters replace the documented example parameters.
 * @param {string[]} failures Failure descriptions to accumulate.
 * @param {string} method API method name.
 * @param {{[key: string]: unknown}} [params] Request parameters; omitted to use documented examples.
 * @param {string} description Human-readable test step description.
 * @param {ApiResponseCheck|null} [check_callback] Optional successful-response check.
 * @returns {Promise<ApiRequestResult>} Parsed response and success status.
 */
async function runApiTest(failures, method, params, description, check_callback = null) {
    await loadOpenRPCschema();
    const request = createRequest(method);
    if (params !== undefined) {
        request.params = params;
    }
    const result = await sendRequest(request, check_callback, description);
    recordFailure(failures, result, description || method);
    return result;
}

/**
 * Records a request result and notifies the current output adapter.
 * @param {{jsonrpc: string, id: number, method: string, params: {[key: string]: unknown}}} request JSON-RPC request.
 * @param {string} state Request state: "ok", "invalid", or "error".
 * @param {boolean|null} check Optional successful-response check.
 * @param {unknown} response Response text or error detail to display.
 * @param {string} description Human-readable test step description.
 * @param {number} duration Request duration in milliseconds.
 * @returns {void}
 */
function reportRequest(request, state, check, response, description, duration) {
    testStats.requests++;
    if (state === 'ok') {
        testStats.requestOk++;
    }
    else if (state === 'invalid') {
        testStats.requestInvalid++;
    }
    else {
        testStats.requestErrors++;
    }
    const result = {
        test: currentTest,
        request: request,
        state: state,
        check: check,
        response: response,
        description: description || request.method,
        duration: duration
    };
    testRequestResults.push(result);
    if (typeof activeReporter.onRequest === 'function') {
        activeReporter.onRequest(result, testStats);
    }
    if (typeof activeReporter.onStats === 'function') {
        activeReporter.onStats(testStats);
    }
}

/**
 * Sends one JSON-RPC request, validates its response, and reports the result.
 * @param {{jsonrpc: string, id: number, method: string, params: {[key: string]: unknown}}} request JSON-RPC request.
 * @param {ApiResponseCheck|null} check_callback Optional successful-response check.
 * @param {string} [description] Human-readable test step description.
 * @returns {Promise<ApiRequestResult>} Parsed response and success status.
 */
async function sendRequest(request, check_callback, description) {
    const startedAt = Date.now();
    if (typeof activeReporter.onRequestStart === 'function') {
        activeReporter.onRequestStart(request, currentTest);
    }
    const uri = testConfig.apiURL || subdir + '/api/default';
    let response;
    try {
        response = await fetch(uri, {
            method: 'POST',
            credentials: 'same-origin',
            cache: 'no-store',
            redirect: 'follow',
            headers: {
                'Content-Type': 'application/json',
                'X-myMPD-Session': apiSession
            },
            body: JSON.stringify(request)
        });
    }
    catch(error) {
        recordCaughtError();
        reportRequest(request, 'error', null, 'Request failed: ' + error, description, Date.now() - startedAt);
        return { obj: null, success: false };
    }

    if (response.ok === false) {
        let responseText;
        try {
            responseText = await response.text();
        }
        catch(error) {
            recordCaughtError();
            responseText = 'Could not read response: ' + error;
        }
        reportRequest(request, 'error', null, 'HTTP ' + response.status + ': ' + responseText,
            description, Date.now() - startedAt);
        return { obj: null, success: false };
    }

    let obj;
    try {
        obj = await response.json();
    }
    catch(error) {
        recordCaughtError();
        reportRequest(request, 'invalid', null, 'JSON parse error: ' + error,
            description, Date.now() - startedAt);
        return { obj: null, success: false };
    }

    const hasResult = obj !== null && typeof obj === 'object' &&
        Object.prototype.hasOwnProperty.call(obj, 'result');
    const hasError = obj !== null && typeof obj === 'object' &&
        Object.prototype.hasOwnProperty.call(obj, 'error');
    if (obj === null || typeof obj !== 'object' ||
        obj.jsonrpc !== '2.0' || obj.id !== request.id ||
        (hasResult && (obj.result === null || typeof obj.result !== 'object' || obj.result.method !== request.method)) ||
        (!hasResult && !hasError))
    {
        reportRequest(request, 'invalid', null, 'Invalid response: ' + JSON.stringify(obj),
            description, Date.now() - startedAt);
        return { obj: obj, success: false };
    }
    if (hasError) {
        reportRequest(request, 'error', null, JSON.stringify(obj), description, Date.now() - startedAt);
        return { obj: obj, success: false };
    }

    let checkResult = null;
    if (check_callback !== null) {
        try {
            checkResult = check_callback(obj) !== false;
            recordCheck(checkResult);
        }
        catch(error) {
            recordCaughtError();
            recordCheck(false);
            reportRequest(request, 'invalid', false, 'Check failed: ' + error,
                description, Date.now() - startedAt);
            return { obj: obj, success: false };
        }
    }
    reportRequest(request, 'ok', checkResult, JSON.stringify(obj), description, Date.now() - startedAt);
    return { obj: obj, success: checkResult !== false };
}

/**
 * Runs the selected API test categories and returns a machine-readable summary.
 * @param {Array<() => Promise<ApiTestCategoryResult>>} selectedTests Test category functions to run.
 * @param {object} [reporter] Optional browser/UI event callbacks.
 * @returns {Promise<{success: boolean, categories: Array<object>, stats: object, requests: Array<object>}>} Run summary.
 */
async function runApiTests(selectedTests, reporter = {}) {
    activeReporter = reporter;
    apiSession = '';
    testRequestResults = [];
    for (const key of Object.keys(testStats)) {
        testStats[key] = 0;
    }

    const categories = [];
    for (const test of selectedTests) {
        currentTest = test.name;
        if (typeof reporter.onCategoryStart === 'function') {
            reporter.onCategoryStart(test.name);
        }
        let result;
        try {
            result = await test();
        }
        catch(error) {
            recordCaughtError();
            result = { rc: false, msg: 'Unhandled exception: ' + error };
        }
        const category = { name: test.name, rc: result.rc === true, msg: result.msg };
        categories.push(category);
        if (typeof reporter.onCategoryComplete === 'function') {
            reporter.onCategoryComplete(category);
        }
    }
    currentTest = '';
    const stats = { ...testStats };
    const requests = testRequestResults.slice();
    const success = categories.length > 0 && categories.every((category) => category.rc) &&
        stats.requestInvalid === 0 && stats.requestErrors === 0 && stats.checksFailed === 0 &&
        stats.caughtErrors === 0;
    const summary = { success: success, categories: categories, stats: stats, requests: requests };
    if (typeof reporter.onComplete === 'function') {
        reporter.onComplete(summary);
    }
    activeReporter = {};
    return summary;
}

Object.assign(globalThis, {
    checkReturnedEntities: checkReturnedEntities,
    recordAssertion: recordAssertion,
    runApiTest: runApiTest,
    runApiTests: runApiTests,
    setApiTestSession: setApiTestSession,
    testResult: testResult,
    testStats: testStats
});
