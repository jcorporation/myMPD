"use strict";
/* global AbortController, AbortSignal, blns, fetch, getOpenRPCSchemaExample, loadOpenRPCschema, openRPCschema, resolveOpenRPCParameterDescriptor, setTimeout */
/* exported getFuzzerMethods, runFuzzer, stopFuzzer */
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

var fuzzerConfig = { apiURL: '', session: '' };
let stopRequested = false;
let stopReason = '';
let activeRequestController = null;
let activeDelayTimeout = null;
let activeDelayResolver = null;
let randomState = 0;
let currentSeed = 0;

const fuzzerNeverRunMethods = new Set(['MYMPD_API_CONNECTION_SAVE']);

/**
 * Returns the OpenRPC methods included by the fuzzer, except permanently excluded methods.
 * @param {object} [options] Method selection options.
 * @param {Array<string>} [options.methodNames] Restrict the result to these method names.
 * @returns {Array<object>} Methods to fuzz.
 */
function getFuzzerMethods(options = {}) {
    const methodNames = options.methodNames == null || options.methodNames.length === 0
        ? null
        : new Set(options.methodNames);
    return openRPCschema.methods.filter((definition) =>
        !fuzzerNeverRunMethods.has(definition.name) &&
        (methodNames === null || methodNames.has(definition.name))
    ).map((definition) => ({
        ...definition,
        params: (definition.params || []).map(resolveOpenRPCParameterDescriptor)
    }));
}

/**
 * Sets the deterministic random seed used by request generation.
 * @param {number} seed Unsigned 32-bit seed.
 * @returns {number} The active seed.
 */
function setFuzzerSeed(seed) {
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
        throw new Error('seed must be an unsigned 32-bit integer.');
    }
    currentSeed = seed;
    randomState = seed === 0 ? 0x6d2b79f5 : seed;
    return currentSeed;
}

/**
 * Returns the next deterministic pseudo-random number in [0, 1).
 * @returns {number} Pseudo-random number.
 */
function getFuzzerRandom() {
    randomState ^= randomState << 13;
    randomState ^= randomState >>> 17;
    randomState ^= randomState << 5;
    return (randomState >>> 0) / 0x100000000;
}

/**
 * Generates a random value based on a JSON Schema type.
 * @param {string} type JSON Schema type name.
 * @returns {unknown} A random value matching or differing from the requested type.
 */
function getRandomByType(type) {
    if (getRandomBool()) {
        if (type === 'boolean') { return getRandomBool(); }
        if (type === 'integer' || type === 'number') { return getRandomInt(); }
        if (type === 'array') { return []; }
        if (type === 'object') { return {}; }
        return blns[getRandomUint(blns.length)];
    }
    const randomType = getRandomUint(4);
    if (randomType === 0) { return getRandomBool(); }
    if (randomType === 1) { return getRandomInt(); }
    if (randomType === 2) { return getRandomUint(); }
    return blns[getRandomUint(blns.length)];
}

/**
 * Returns a schema-conforming baseline value, preferring documented constraints.
 * @param {object} schema JSON Schema for a parameter.
 * @returns {unknown} Baseline value.
 */
function getSchemaBaseline(schema) {
    if (Array.isArray(schema.examples) && schema.examples.length > 0) { return schema.examples[0]; }
    if (Object.prototype.hasOwnProperty.call(schema, 'default')) { return schema.default; }
    if (Object.prototype.hasOwnProperty.call(schema, 'const')) { return schema.const; }
    if (Array.isArray(schema.enum) && schema.enum.length > 0) { return schema.enum[0]; }
    if (schema.type === 'object') {
        const value = {};
        const required = new Set(schema.required || []);
        for (const name of required) {
            if (schema.properties && Object.prototype.hasOwnProperty.call(schema.properties, name)) {
                value[name] = getSchemaBaseline(schema.properties[name]);
            }
        }
        return value;
    }
    if (schema.type === 'array') {
        const minItems = Math.min(schema.minItems || 0, 10);
        return Array.from({ length: minItems }, () => getSchemaBaseline(schema.items || {}));
    }
    if (schema.type === 'boolean') { return false; }
    if (schema.type === 'integer' || schema.type === 'number') {
        const minimum = schema.minimum === undefined ? 0 : schema.minimum;
        const value = schema.exclusiveMinimum === true ? minimum + 1 : minimum;
        return schema.type === 'integer' ? Math.ceil(value) : value;
    }
    if (schema.type === 'string') {
        return 'a'.repeat(Math.min(schema.minLength || 0, 100));
    }
    return typeof getOpenRPCSchemaExample === 'function' ? getOpenRPCSchemaExample(schema) : '';
}

/**
 * Generates one schema-aware mutation for a parameter.
 * @param {object} schema JSON Schema for a parameter.
 * @param {number} iteration Mutation index.
 * @returns {unknown} Mutated value.
 */
function getSchemaMutation(schema, iteration) {
    const type = Array.isArray(schema.type) ? schema.type[0] : schema.type;
    if (Array.isArray(schema.enum) && schema.enum.length > 0) {
        if (schema.enum.length > 1) {
            return schema.enum[(iteration + 1) % schema.enum.length];
        }
        if (iteration % 4 !== 3) {
            return schema.enum[0];
        }
    }
    if (Object.prototype.hasOwnProperty.call(schema, 'const') && iteration % 4 !== 3) {
        return schema.const;
    }
    if (type === 'string') {
        if (iteration % 4 === 3) { return getRandomByType(type); }
        return blns[getRandomUint(blns.length)];
    }
    if (type === 'integer' || type === 'number') {
        if (iteration % 4 === 3) { return getRandomByType(type); }
        const candidates = [];
        if (schema.minimum !== undefined) { candidates.push(schema.minimum, schema.minimum - 1); }
        if (schema.maximum !== undefined) { candidates.push(schema.maximum, schema.maximum + 1); }
        const candidate = candidates.length > 0
            ? candidates[iteration % candidates.length]
            : getRandomInt();
        return type === 'integer' ? Math.trunc(candidate) : candidate;
    }
    if (type === 'boolean') {
        return iteration % 4 === 3 ? getRandomByType(type) : iteration % 2 === 0;
    }
    if (type === 'array') {
        if (iteration % 4 === 3) { return getRandomByType(type); }
        return iteration % 2 === 0 ? [] : getSchemaBaseline(schema);
    }
    if (type === 'object') {
        return iteration % 2 === 0 ? getSchemaBaseline(schema) : getRandomByType(type);
    }
    return getRandomByType(type);
}

/**
 * Builds parameters from valid baselines while mutating at most one field per request.
 * @param {Array<{name: string, required?: boolean, schema: object}>} params OpenRPC parameters.
 * @param {number} iteration Mutation index.
 * @returns {{[key: string]: unknown}} Generated parameters.
 */
function fuzzApiParamsToObject(params, iteration) {
    const args = {};
    const definitions = params || [];
    const targetIndex = definitions.length === 0 ? -1 : iteration % definitions.length;
    for (let index = 0; index < definitions.length; index++) {
        const parameter = definitions[index];
        if (parameter.required === true || index === targetIndex) {
            args[parameter.name] = index === targetIndex
                ? getSchemaMutation(parameter.schema, iteration)
                : getSchemaBaseline(parameter.schema);
        }
    }
    return args;
}

/**
 * Generates a random non-negative integer below the given maximum.
 * @param {number|null} [max] Exclusive upper bound; defaults to a large range.
 * @returns {number} Random integer.
 */
function getRandomUint(max = null) {
    if (max === null) {
        max = 9999999999;
    }
    return Math.floor(getFuzzerRandom() * Math.floor(max));
}

/**
 * Generates a random integer that may be negative.
 * @returns {number} Random integer.
 */
function getRandomInt() {
    let value = getRandomUint();
    if (getRandomUint(3) === 0) {
        value = -value;
    }
    return value;
}

/**
 * Generates a random boolean.
 * @returns {boolean} Random boolean.
 */
function getRandomBool() {
    return getFuzzerRandom() >= 0.5;
}

/**
 * Stops the current run and aborts its in-flight request, if possible.
 * @returns {void}
 */
function stopFuzzer() {
    stopRequested = true;
    stopReason = 'Stop requested.';
    if (activeRequestController !== null) {
        activeRequestController.abort();
    }
    if (activeDelayTimeout !== null) {
        clearTimeout(activeDelayTimeout);
        activeDelayTimeout = null;
    }
    if (activeDelayResolver !== null) {
        const resolveDelay = activeDelayResolver;
        activeDelayResolver = null;
        resolveDelay();
    }
}

/**
 * Sends a fuzz request and returns the response classification.
 * @param {object} request JSON-RPC request to send.
 * @param {string} apiURL API endpoint URL.
 * @param {string} session Optional session token.
 * @param {AbortSignal} signal Request cancellation signal.
 * @returns {Promise<{state: string, response: string}>} Classified response.
 */
async function sendFuzzRequest(request, apiURL, session, signal) {
    let response;
    const init = {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'follow',
        headers: {
            'Content-Type': 'application/json',
            'X-myMPD-Session': session
        },
        body: JSON.stringify(request)
    };
    if (signal !== undefined) {
        init.signal = signal;
    }
    else if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
        init.signal = AbortSignal.timeout(30000);
    }
    try {
        response = await fetch(apiURL, init);
    }
    catch(error) {
        return {
            state: stopRequested ? 'stopped' : 'error',
            response: stopRequested ? 'Request aborted by user.' : 'Request failed: ' + error
        };
    }

    let text;
    try {
        text = await response.text();
    }
    catch(error) {
        return {
            state: stopRequested ? 'stopped' : 'error',
            response: stopRequested ? 'Request aborted by user.' : 'Could not read response: ' + error
        };
    }
    if (response.ok === false) {
        return { state: 'error', response: 'HTTP ' + response.status + ': ' + text };
    }

    let obj;
    try {
        obj = JSON.parse(text);
    }
    catch(error) {
        return { state: 'invalid', response: 'JSON parse error: ' + error + ' (' + text + ')' };
    }
    const hasResult = obj !== null && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, 'result');
    const hasError = obj !== null && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, 'error');
    if (obj === null || typeof obj !== 'object' || obj.jsonrpc !== '2.0' || obj.id !== request.id ||
        (!hasResult && !hasError))
    {
        return { state: 'invalid', response: 'Invalid JSON-RPC response: ' + JSON.stringify(obj) };
    }
    return {
        state: hasError ? 'rpcError' : 'ok',
        response: JSON.stringify(obj)
    };
}

/**
 * Runs the fuzzer and reports request results through an optional adapter.
 * @param {object} [options] Run options.
 * @param {number|null} [options.maxRequests] Maximum requests; null uses all methods times BLNS entries.
 * @param {number} [options.delayMs] Delay between requests in milliseconds.
 * @param {number} [options.seed] Unsigned 32-bit seed for deterministic generation.
 * @param {Array<string>} [options.methodNames] Restrict the methods to fuzz.
 * @param {Array<object>} [options.requests] Replay these JSON-RPC requests instead of generating requests.
 * @param {object} [options.reporter] Optional progress and result callbacks.
 * @returns {Promise<{success: boolean, methods: number, stats: object}>} Run summary.
 */
async function runFuzzer(options = {}) {
    if (typeof fuzzerConfig.apiURL !== 'string' || fuzzerConfig.apiURL === '') {
        throw new Error('No API endpoint configured.');
    }
    if (blns.length === 0) {
        throw new Error('The naughty-string corpus is empty.');
    }
    await loadOpenRPCschema();
    const methods = getFuzzerMethods({ methodNames: options.methodNames });
    if (methods.length === 0) {
        throw new Error('No OpenRPC methods are available in the selected fuzzer profile.');
    }

    const replayRequests = Array.isArray(options.requests) ? options.requests : null;
    if (replayRequests !== null && replayRequests.length === 0) {
        throw new Error('No replay requests were provided.');
    }
    if (replayRequests !== null && replayRequests.some((request) =>
        request && fuzzerNeverRunMethods.has(request.method)))
    {
        throw new Error('MYMPD_API_CONNECTION_SAVE is explicitly excluded from fuzzing and replay.');
    }
    const defaultRequestCount = methods.length * blns.length;
    const maxRequests = replayRequests === null
        ? (options.maxRequests == null ? defaultRequestCount : options.maxRequests)
        : replayRequests.length;
    if (!Number.isSafeInteger(maxRequests) || maxRequests < 0 || maxRequests > 100000) {
        throw new Error('maxRequests must be a non-negative safe integer up to 100000.');
    }
    const delayMs = options.delayMs === undefined ? 100 : options.delayMs;
    if (!Number.isSafeInteger(delayMs) || delayMs < 0) {
        throw new Error('delayMs must be a non-negative safe integer.');
    }
    const reporter = options.reporter || {};
    const session = options.session === undefined ? fuzzerConfig.session : options.session;
    const apiURL = options.apiURL || fuzzerConfig.apiURL;
    const seed = options.seed === undefined
        ? Math.floor(Math.random() * 0x100000000)
        : options.seed;
    setFuzzerSeed(seed);
    const stats = { requests: 0, validResponses: 0, jsonRpcErrors: 0, invalidResponses: 0, requestErrors: 0 };
    stopRequested = false;
    stopReason = '';

    for (let index = 0; index < maxRequests && stopRequested === false; index++) {
        const method = methods[index % methods.length];
        const request = replayRequests === null
            ? {
                jsonrpc: '2.0',
                id: index + 1,
                method: method.name,
                params: fuzzApiParamsToObject(method.params, Math.floor(index / methods.length))
            }
            : replayRequests[index];
        if (typeof reporter.onRequestStart === 'function') {
            await reporter.onRequestStart(request, index + 1, maxRequests);
        }
        if (stopRequested === true) {
            break;
        }
        const requestController = typeof AbortController === 'function' ? new AbortController() : null;
        activeRequestController = requestController;
        const timeoutId = requestController === null
            ? null
            : setTimeout(() => requestController.abort(), 200000);
        const startedAt = Date.now();
        let result;
        try {
            result = await sendFuzzRequest(request, apiURL, session,
                requestController === null ? undefined : requestController.signal);
        }
        finally {
            if (timeoutId !== null) {
                clearTimeout(timeoutId);
            }
            activeRequestController = null;
        }
        const duration = Date.now() - startedAt;
        stats.requests++;
        if (result.state === 'ok') {
            stats.validResponses++;
        }
        else if (result.state === 'rpcError') {
            stats.validResponses++;
            stats.jsonRpcErrors++;
        }
        else if (result.state === 'invalid') {
            stats.invalidResponses++;
        }
        else if (result.state !== 'stopped') {
            stats.requestErrors++;
            stopRequested = true;
            stopReason = 'Transport error; stopping to avoid further load.';
        }
        const requestResult = {
            index: index + 1,
            total: maxRequests,
            request: request,
            state: result.state,
            response: result.response,
            duration: duration
        };
        if (typeof reporter.onRequest === 'function') {
            await reporter.onRequest(requestResult);
        }
        if (typeof reporter.onStats === 'function') {
            await reporter.onStats(stats);
        }
        if (delayMs > 0 && index + 1 < maxRequests && stopRequested === false) {
            await new Promise((resolve) => {
                activeDelayResolver = resolve;
                activeDelayTimeout = setTimeout(() => {
                    activeDelayTimeout = null;
                    activeDelayResolver = null;
                    resolve();
                }, delayMs);
            });
        }
    }

    const summary = {
        success: stats.invalidResponses === 0 && stats.requestErrors === 0,
        stopped: stopRequested,
        stopReason: stopReason,
        seed: replayRequests === null ? seed : null,
        methods: methods.length,
        stats: stats
    };
    if (typeof reporter.onComplete === 'function') {
        await reporter.onComplete(summary);
    }
    return summary;
}

Object.assign(globalThis, {
    getFuzzerMethods: getFuzzerMethods,

    runFuzzer: runFuzzer,
    stopFuzzer: stopFuzzer
});
