"use strict";
/* global window, fetch, testConfig, loadOpenRPCschema, getOpenRPCMethod, resolveOpenRPCParameterDescriptor */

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
 * Builds request parameters from a method's OpenRPC parameter descriptors.
 * @param {Array<object>} params OpenRPC method parameters.
 * @returns {Record<string, unknown>} Parameters populated with documented examples.
 */
function apiParamsToObject(params) {
    /** @type {Record<string, unknown>} */
    const args = {};
    for (const parameter of params) {
        const descriptor = resolveOpenRPCParameterDescriptor(parameter);
        args[descriptor.name] = getOpenRPCSchemaExample(descriptor.schema);
    }
    return args;
}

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
 * Compares JSON values recursively, independent of object property order.
 * @param {unknown} left First value.
 * @param {unknown} right Second value.
 * @returns {boolean} Whether the values are structurally equal.
 */
function jsonValuesEqual(left, right) {
    if (Object.is(left, right)) {
        return true;
    }
    if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') {
        return false;
    }
    if (Array.isArray(left) !== Array.isArray(right)) {
        return false;
    }
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    return leftKeys.length === rightKeys.length &&
        leftKeys.every((key) => Object.prototype.hasOwnProperty.call(right, key) &&
            jsonValuesEqual(left[key], right[key]));
}

/**
 * Tests whether a value matches one JSON Schema type.
 * @param {unknown} value Value to test.
 * @param {string} type JSON Schema type.
 * @returns {boolean} Whether the value has the requested type.
 */
function matchesJsonSchemaType(value, type) {
    switch (type) {
        case 'null': return value === null;
        case 'object': return value !== null && typeof value === 'object' && Array.isArray(value) === false;
        case 'array': return Array.isArray(value);
        case 'string': return typeof value === 'string';
        case 'boolean': return typeof value === 'boolean';
        case 'integer': return typeof value === 'number' && Number.isInteger(value);
        case 'number': return typeof value === 'number' && Number.isFinite(value);
        default: return false;
    }
}

/**
 * Resolves a local JSON Pointer used by the OpenRPC component schemas.
 * @param {string} ref Local JSON Pointer.
 * @returns {object|null} Resolved schema, or null if the pointer is unsupported.
 */
function resolveOpenRPCSchemaRef(ref) {
    const prefix = '#/components/schemas/';
    if (typeof ref !== 'string' || ref.startsWith(prefix) === false) {
        return null;
    }
    const name = ref.slice(prefix.length).replace(/~1/g, '/').replace(/~0/g, '~');
    return openRPCschema.components?.schemas?.[name] || null;
}

/**
 * Validates a JSON value against the JSON Schema keywords used by the OpenRPC result schemas.
 * @param {unknown} value Value to validate.
 * @param {object} schema JSON Schema.
 * @param {string} path JSON path used in diagnostics.
 * @param {Set<string>} [refTrail] References currently being resolved.
 * @returns {string[]} Validation errors.
 */
function validateJsonSchema(value, schema, path = '$', refTrail = new Set()) {
    if (schema === null || typeof schema !== 'object' || Array.isArray(schema)) {
        return [path + ': invalid schema definition'];
    }
    const errors = [];
    if (typeof schema.$ref === 'string') {
        if (refTrail.has(schema.$ref)) {
            errors.push(path + ': recursive schema reference ' + schema.$ref);
        }
        else {
            const referencedSchema = resolveOpenRPCSchemaRef(schema.$ref);
            if (referencedSchema === null) {
                errors.push(path + ': unresolved schema reference ' + schema.$ref);
            }
            else {
                const nextRefTrail = new Set(refTrail);
                nextRefTrail.add(schema.$ref);
                errors.push(...validateJsonSchema(value, referencedSchema, path, nextRefTrail));
            }
        }
    }

    if (schema.type !== undefined) {
        const types = Array.isArray(schema.type) ? schema.type : [schema.type];
        if (types.some((type) => matchesJsonSchemaType(value, type)) === false) {
            errors.push(path + ': expected type ' + types.join(' or '));
            return errors;
        }
    }
    if (Object.prototype.hasOwnProperty.call(schema, 'const') && jsonValuesEqual(value, schema.const) === false) {
        errors.push(path + ': expected constant ' + JSON.stringify(schema.const));
    }
    if (Array.isArray(schema.enum) && schema.enum.some((item) => jsonValuesEqual(value, item)) === false) {
        errors.push(path + ': value is not in the allowed enum');
    }
    if (typeof value === 'number') {
        if (typeof schema.minimum === 'number' && value < schema.minimum) {
            errors.push(path + ': value is below minimum ' + schema.minimum);
        }
        if (typeof schema.maximum === 'number' && value > schema.maximum) {
            errors.push(path + ': value exceeds maximum ' + schema.maximum);
        }
    }
    if (Array.isArray(value)) {
        if (typeof schema.minItems === 'number' && value.length < schema.minItems) {
            errors.push(path + ': array has fewer than ' + schema.minItems + ' items');
        }
        if (typeof schema.maxItems === 'number' && value.length > schema.maxItems) {
            errors.push(path + ': array has more than ' + schema.maxItems + ' items');
        }
        if (schema.items !== undefined && !Array.isArray(schema.items)) {
            value.forEach((item, index) => {
                errors.push(...validateJsonSchema(item, schema.items, path + '[' + index + ']', refTrail));
            });
        }
    }
    if (value !== null && typeof value === 'object' && Array.isArray(value) === false) {
        const properties = schema.properties || {};
        if (Array.isArray(schema.required)) {
            for (const property of schema.required) {
                if (Object.prototype.hasOwnProperty.call(value, property) === false) {
                    errors.push(path + ': missing required property ' + property);
                }
            }
        }
        for (const [property, propertySchema] of Object.entries(properties)) {
            if (Object.prototype.hasOwnProperty.call(value, property)) {
                errors.push(...validateJsonSchema(value[property], propertySchema,
                    path + '.' + property, refTrail));
            }
        }
        if (schema.additionalProperties === false) {
            for (const property of Object.keys(value)) {
                if (Object.prototype.hasOwnProperty.call(properties, property) === false) {
                    errors.push(path + ': unexpected property ' + property);
                }
            }
        }
        else if (schema.additionalProperties !== undefined && schema.additionalProperties !== true &&
            typeof schema.additionalProperties === 'object' && schema.additionalProperties !== null)
        {
            for (const property of Object.keys(value)) {
                if (Object.prototype.hasOwnProperty.call(properties, property) === false) {
                    errors.push(...validateJsonSchema(value[property], schema.additionalProperties,
                        path + '.' + property, refTrail));
                }
            }
        }
    }
    for (const subSchema of schema.allOf || []) {
        errors.push(...validateJsonSchema(value, subSchema, path, refTrail));
    }
    for (const keyword of ['anyOf', 'oneOf']) {
        if (!Array.isArray(schema[keyword])) {
            continue;
        }
        const matches = schema[keyword].filter((subSchema) =>
            validateJsonSchema(value, subSchema, path, refTrail).length === 0).length;
        if ((keyword === 'anyOf' && matches === 0) || (keyword === 'oneOf' && matches !== 1)) {
            errors.push(path + ': matched ' + matches + ' branches of ' + keyword);
        }
    }
    return errors;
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
        recordCheck(false);
        reportRequest(request, 'invalid', false, 'JSON parse error: ' + error,
            description, Date.now() - startedAt);
        return { obj: null, success: false };
    }

    const isResponseObject = obj !== null && typeof obj === 'object' && Array.isArray(obj) === false;
    const hasResult = isResponseObject && Object.prototype.hasOwnProperty.call(obj, 'result');
    const hasError = isResponseObject && Object.prototype.hasOwnProperty.call(obj, 'error');
    const validError = hasError && !hasResult && obj.error !== null && typeof obj.error === 'object' &&
        Number.isInteger(obj.error.code) && typeof obj.error.message === 'string';
    const validEnvelope = isResponseObject && obj.jsonrpc === '2.0' && obj.id === request.id &&
        ((hasResult && !hasError && obj.result !== null && typeof obj.result === 'object' &&
            Array.isArray(obj.result) === false) || validError);
    recordCheck(validEnvelope);
    if (validEnvelope === false) {
        reportRequest(request, 'invalid', false, 'Invalid JSON-RPC response envelope: ' + JSON.stringify(obj),
            description, Date.now() - startedAt);
        return { obj: obj, success: false };
    }
    if (hasError) {
        reportRequest(request, 'error', true, JSON.stringify(obj), description, Date.now() - startedAt);
        return { obj: obj, success: false };
    }

    let schemaErrors;
    try {
        const methodDefinition = getOpenRPCMethod(request.method);
        schemaErrors = methodDefinition === null
            ? ['No OpenRPC method definition for ' + request.method]
            : validateJsonSchema(obj.result, methodDefinition.result.schema);
    }
    catch(error) {
        recordCaughtError();
        schemaErrors = ['Schema validation error: ' + error];
    }
    recordCheck(schemaErrors.length === 0);
    if (schemaErrors.length > 0) {
        reportRequest(request, 'invalid', false,
            'OpenRPC response schema validation failed: ' + schemaErrors.slice(0, 10).join('; '),
            description, Date.now() - startedAt);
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
 * @returns {Promise<{success: boolean, categories: Array<object>, stats: object}>} Run summary.
 */
async function runApiTests(selectedTests, reporter = {}) {
    activeReporter = reporter;
    apiSession = '';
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
    const success = categories.length > 0 && categories.every((category) => category.rc) &&
        stats.requestInvalid === 0 && stats.requestErrors === 0 && stats.checksFailed === 0 &&
        stats.caughtErrors === 0;
    const summary = { success: success, categories: categories, stats: stats };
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
