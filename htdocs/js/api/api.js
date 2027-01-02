"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module api_js */

/**
 * This messages are hidden from notifications.
 */
/** @type {object} */
const ignoreMessages = [
    'ok',
    'No current song',
    'No lyrics found'
];

/**
 * Sends a JSON-RPC API request to the selected partition and handles the response.
 * @param {string} method jsonrpc api method
 * @param {object} params jsonrpc parameters
 * @param {Function|null} callback callback function
 * @param {boolean} onerror true = execute callback also on error
 * @param {Function} [isCurrent] returns whether this response is still relevant
 * @returns {void}
 */
function sendAPI(method, params, callback, onerror, isCurrent) {
    sendAPIpartition(localSettings.partition, method, params, callback, onerror, isCurrent);
}

/** @type {Map<string, number>} */
const apiViewRequestIds = new Map();

/**
 * Sends a view read request and ignores responses for stale routes or queries.
 * @param {string} method jsonrpc api method
 * @param {object} params jsonrpc parameters
 * @param {Function} callback callback function
 * @param {boolean} onerror true = execute callback also on error
 * @returns {void}
 */
function sendAPIview(method, params, callback, onerror) {
    const routeGeneration = app.routeGeneration;
    const requestId = (apiViewRequestIds.get(method) ?? 0) + 1;
    apiViewRequestIds.set(method, requestId);
    const isCurrent = () => app.routeGeneration === routeGeneration &&
        apiViewRequestIds.get(method) === requestId;
    sendAPI(method, params, callback, onerror, isCurrent);
}

/**
 * Fetch options for a JSON-RPC API request.
 * @typedef {object} ApiRequestOptions
 * @property {"POST"} method HTTP method.
 * @property {"same-origin"} mode Fetch mode.
 * @property {"same-origin"} credentials Fetch credentials policy.
 * @property {"no-store"} cache Fetch cache policy.
 * @property {"follow"} redirect Fetch redirect policy.
 * @property {Record<string, string>} headers Request headers.
 * @property {string} body Serialized JSON-RPC request.
 */

/**
 * Builds fetch options for a JSON-RPC API request.
 * @param {string} sessionToken Session token, if authenticated.
 * @param {number} id JSON-RPC request ID.
 * @param {string} method API method name.
 * @param {object} params API method parameters.
 * @returns {ApiRequestOptions} Fetch options containing the serialized request.
 */
function createApiRequestOptions(sessionToken, id, method, params) {
    const headers = {'Content-Type': 'application/json'};
    if (sessionToken !== '') {
        headers['X-myMPD-Session'] = sessionToken;
    }
    return {
        method: 'POST',
        mode: 'same-origin',
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'follow',
        headers: headers,
        body: JSON.stringify(
            {"jsonrpc": "2.0", "id": id, "method": method, "params": params}
        )
    };
}

/**
 * Updates the jsonrpc error object
 * @param {number} id jsonrpc id
 * @param {string} method myMPD api method
 * @param {string} error the error message
 * @returns {void}
 */
function setJsonRpcError(id, method, error) {
    jsonRpcError.id = id;
    jsonRpcError.error.method = method;
    jsonRpcError.error.message = error;
}

/**
 * Returns the method definition for a given method name.
 * @param {string} method myMPD api method
 * @returns {object|null} The OpenRPC method definition or null if not found.
 */
function getMethod(method) {
    return openRPCschema.methods.find((m) => m.name === method) || null;
}

/**
 * Sends a JSON-RPC API request and handles the response.
 * @param {string} partition partition endpoint
 * @param {string} method jsonrpc api method
 * @param {object} params jsonrpc parameters
 * @param {Function|null} callback callback function
 * @param {boolean} onerror true = execute callback also on error
 * @param {Function} [isCurrent] returns whether this response is still relevant
 * @returns {Promise<void>}
 */
async function sendAPIpartition(partition, method, params, callback, onerror, isCurrent) {
    const responseIsCurrent = () => isCurrent === undefined || isCurrent();
    const methodDefinition = getMethod(method);
    if (methodDefinition === null) {
        logError('Method "' + method + '" is not defined');
        if (onerror === true) {
            setJsonRpcError(0, method, tn('Method %{method} is not defined', {"method": method}));
            if (isFunction(callback) === true) {
                callback(jsonRpcError);
            }
        }
        return;
    }
    if (settings.pin === true &&
        session.token === '' &&
        session.timeout < getTimestamp() &&
        methodDefinition["x-protected"] === true)
    {
        logDebug('Request must be authorized but we have no session');
        enterPin(method, params, callback, onerror, isCurrent);
        return;
    }

    logDebug('Send API request: ' + method);
    const uri = subdir + '/api/' + partition;
    // generate unique id for this request
    const id = generateJsonrpcId();
    const requestOptions = createApiRequestOptions(session.token, id, method, params);
    // fetch response
    let response;
    try {
        response = await fetch(uri, requestOptions);
    }
    catch(err) {
        if (responseIsCurrent() === false) {
            return;
        }
        showNotification(tn('API error') + '\n' +
            tn('Error accessing %{uri}', {"uri": uri}),
            'general', 'error'
        );
        logError('Error posting to ' + uri, err);
        if (onerror === true) {
            setJsonRpcError(id, method, tn("Error posting to %{uri}", {"uri": uri}));
            if (isFunction(callback) === true) {
                callback(jsonRpcError);
            }
        }
        return;
    }

    if (responseIsCurrent() === false) {
        return;
    }
    if (response.redirected === true) {
        logError('Request was redirect, reloading application');
        window.location.reload();
        return;
    }
    if (response.status === 403 &&
        method !== 'MYMPD_API_SESSION_VALIDATE')
    {
        //myMPD session authentication
        logDebug('Authorization required for ' + method);
        enterPin(method, params, callback, onerror, isCurrent);
        return;
    }
    if (response.ok === false) {
        showNotification(tn('API error') + '\n' +
            tn('Error accessing %{uri}', {"uri": uri}) + '\n' +
            tn('Response code: %{code}', {"code": response.status + ' - ' + response.statusText}),
            'general', 'error'
        );
        logError('Error accessing ' + uri + ', code ' + response.status + ' - ' + response.statusText);
        if (onerror === true) {
            setJsonRpcError(id, method, tn("Response error: %{status}", {"status": response.status + ' - ' + response.statusText}));
            if (isFunction(callback) === true) {
                callback(jsonRpcError);
            }
        }
        return;
    }

    //successful http response - extend session
    if (settings.pin === true &&
        session.token !== '' &&
        methodDefinition["x-protected"] === true)
    {
        //session was extended through request
        session.timeout = getTimestamp() + sessionLifetime;
        resetSessionTimer();
    }

    //parse response
    let obj;
    try {
        obj = await response.json();
    }
    catch(err) {
        if (responseIsCurrent() === false) {
            return;
        }
        showNotification(tn('API error') + '\n' +
            tn('Failed to parse response from %{uri}', {"uri": uri}),
            'general', 'error'
        );
        logError('Failed to parse response from ' + uri, err);
        if (onerror === true) {
            setJsonRpcError(id, method, tn("Failed to parse response from %{uri}", {"uri": uri}));
            if (isFunction(callback) === true) {
                callback(jsonRpcError);
            }
        }
        return;
    }
    checkAPIresponse(obj, callback, onerror, isCurrent);
}

/**
 * Result category from the fields inspected in a JSON-RPC response.
 * @typedef {"error" | "message" | "result" | "invalid"} ApiResponseKind
 */

/**
 * Classifies the API response shape without triggering UI or callback effects.
 * @param {object|null} obj Parsed JSON-RPC response object.
 * @returns {ApiResponseKind} The response category.
 */
function getApiResponseKind(obj) {
    if (obj === null) {
        return 'invalid';
    }
    if (obj.error &&
        typeof obj.error.message === 'string')
    {
        return 'error';
    }
    if (obj.result &&
        typeof obj.result.message === 'string')
    {
        return 'message';
    }
    if (obj.result &&
        typeof obj.result.method === 'string')
    {
        return 'result';
    }
    return 'invalid';
}

/**
 * Validates the JSON-RPC API response and calls the callback function
 * @param {object|null} obj parsed json rpc response object
 * @param {Function|null} callback callback function
 * @param {boolean} onerror true = execute callback also on error
 * @param {Function} [isCurrent] returns whether this response is still relevant
 * @returns {void}
 */
function checkAPIresponse(obj, callback, onerror, isCurrent) {
    if (isCurrent !== undefined && isCurrent() === false) {
        return;
    }
    if (settings.loglevel === 7) {
        logDebug('Got API response: ' + JSON.stringify(obj));
    }
    myMPDready = true;

    const responseKind = getApiResponseKind(obj);
    if (responseKind === 'error') {
        if (obj.error.method === 'GENERAL_API_NOT_READY') {
            myMPDready = false;
            toggleUI();
        }
        else {
            //show and log message
            showNotification(tn(obj.error.message, obj.error.data), obj.error.facility, obj.error.severity);
            logSeverity(obj.error.severity, JSON.stringify(obj));
        }
    }
    else if (responseKind === 'message') {
        //show message
        if (ignoreMessages.includes(obj.result.message) === false) {
            showNotification(tn(obj.result.message, obj.result.data), obj.result.facility, obj.result.severity);
        }
    }
    else if (responseKind === 'result') {
        //result is used in callback
    }
    else {
        //remaining results are invalid
        logError('Got invalid API response: ' + JSON.stringify(obj));
        //set generic error
        setJsonRpcError(0, "MYMPD_API_UNKNOWN", tn("Invalid response"));
        obj = jsonRpcError;
    }
    if (isFunction(callback) === true) {
        if (obj.result !== undefined ||
            onerror === true)
        {
            logDebug('Calling ' + callback.name);
            callback(obj);
        }
        else {
            logDebug('Result is undefined, skip calling ' + callback.name);
        }
    }
}


/**
 * Generates a uniq jsonrpcid, keeping the clientId the same.
 * Wraps around the requestId.
 * @returns {number} the jsonrpcid
 */
function generateJsonrpcId() {
    jsonrpcRequestId = jsonrpcRequestId === 999
        ? 0
        : ++jsonrpcRequestId;
    return jsonrpcClientId * 1000 + jsonrpcRequestId;
}
