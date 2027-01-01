"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module websocket_js */

const websocketNotificationHandlers = new Map();

/**
 * Subscribes to a JSON-RPC notification method.
 * @param {string} method notification method
 * @param {Function} callback handler callback
 * @returns {Function} function to unsubscribe
 */
function subscribeWebsocketNotification(method, callback) {
    let handlers = websocketNotificationHandlers.get(method);
    if (handlers === undefined) {
        handlers = new Set();
        websocketNotificationHandlers.set(method, handlers);
    }
    handlers.add(callback);
    let subscribed = true;
    return function() {
        if (subscribed === false) {
            return;
        }
        subscribed = false;
        handlers.delete(callback);
        if (handlers.size === 0 &&
            websocketNotificationHandlers.get(method) === handlers)
        {
            websocketNotificationHandlers.delete(method);
        }
    };
}

/**
 * Registers a long-lived application notification handler.
 * @param {string} method notification method
 * @param {Function} callback handler callback
 * @returns {Function} function to unregister the callback
 */
function registerWebsocketNotification(method, callback) {
    return subscribeWebsocketNotification(method, callback);
}

/**
 * Returns notification methods registered by the frontend.
 * @returns {Array<string>} notification methods
 */
function getWebsocketNotificationMethods() {
    return Array.from(websocketNotificationHandlers.keys()).sort();
}

/**
 * Dispatches a JSON-RPC notification to its registered handlers.
 * @param {object} obj parsed notification
 * @returns {void}
 */
function dispatchWebsocketNotification(obj) {
    const handlers = websocketNotificationHandlers.get(obj.method);
    if (handlers === undefined) {
        logDebug('Unknown websocket notification: ' + obj.method);
        return;
    }
    for (const handler of Array.from(handlers)) {
        try {
            handler(obj);
        }
        catch(error) {
            logError('Error handling websocket notification: ' + obj.method, error);
        }
    }
}

/**
 * Checks if the websocket is connected
 * @returns {boolean} true if websocket is connected, else false
 */
function getWebsocketState() {
    if (socket !== null &&
        socket.readyState === WebSocket.OPEN)
    {
        return true;
    }
    return false;
}

/**
 * Connects to the websocket, registers the event handlers and enables the keepalive timer
 * @returns {void}
 */
function webSocketConnect() {
    if (getWebsocketState() === true) {
        logDebug('Socket already connected');
        return;
    }
    else if (socket !== null &&
        socket.readyState === WebSocket.CONNECTING)
    {
        logDebug('Socket connection in progress');
        return;
    }

    const wsUrl = getMyMPDuri('ws') + '/ws/' + localSettings.partition;
    logDebug('Connecting to ' + wsUrl);

    try {
        socket = new WebSocket(wsUrl);
    }
    catch(err) {
        logError("Error connecting to websocket", err);
        return;
    }

    if (websocketConnectTimer !== null) {
        clearTimeout(websocketConnectTimer);
    }
    websocketConnectTimer = setTimeout(function() {
        if (socket !== null &&
            socket.readyState === WebSocket.CONNECTING)
        {
            logError('Websocket connect timeout, forcing reconnect');
            websocketReconnect();
        }
    }, websocketConnectTimeout);

    socket.onopen = function() {
        logDebug('Websocket is connected');
        if (websocketConnectTimer !== null) {
            clearTimeout(websocketConnectTimer);
            websocketConnectTimer = null;
        }
        websocketReconnectDelay = websocketReconnectDelayMin;
        if (websocketKeepAliveTimer === null) {
            websocketKeepAliveTimer = setInterval(websocketKeepAlive, 5000);
        }
        socket.send('id:' + jsonrpcClientId);
        websocketLastPong = getTimestamp();
    };

    socket.onmessage = function(msg) {
        logDebug('Websocket message: ' + msg.data);
        if (msg.data === 'pong' ||
            msg.data === 'ok') {
            // websocket keepalive or jsonrpc id registration
            websocketLastPong = getTimestamp();
            return;
        }
        if (msg.data.length > 100000) {
            logError("Websocket message is too large, discarding");
            return;
        }
        let obj;
        try {
            obj = JSON.parse(msg.data);
        }
        catch(error) {
            logError('Invalid websocket notification received: ' + msg.data, error);
            return;
        }
        if (obj === null || typeof obj !== 'object') {
            logError('Invalid websocket notification received: ' + msg.data);
            return;
        }

        // async response
        if (obj.result !== undefined ||
            obj.error !== undefined)
        {
            checkAPIresponse(obj, null, true);
            return;
        }

        // Save scrollpos to restore it after the refresh of a view
        // Fix issues: 1478, 1534
        app.current.scrollPos = getScrollPosY();

        dispatchWebsocketNotification(obj);
    };

    socket.onclose = function() {
        if (socket !== null && socket !== this) {
            return;
        }
        logError('Websocket connection closed');
        if (websocketConnectTimer !== null) {
            clearTimeout(websocketConnectTimer);
            websocketConnectTimer = null;
        }
        if (appInited === true) {
            toggleUI();
            if (progressTimer) {
                clearInterval(progressTimer);
                progressTimer = null;
            }
        }
        else {
            showAppInitAlert(tn('myMPD connection closed'));
        }
        socket = null;
        websocketReconnect();
    };

    socket.onerror = function() {
        if (socket !== null && socket !== this) {
            return;
        }
        logError('Websocket error occurred, closing connection');
        if (websocketConnectTimer !== null) {
            clearTimeout(websocketConnectTimer);
            websocketConnectTimer = null;
        }
        if (socket !== null) {
            try {
                socket.close();
            }
            catch(err) {
                logError("Error closing websocket", err);
            }
        }
        socket = null;
        websocketReconnect();
    };
}

/**
 * Closes the websocket and terminates the keepalive timer
 * @returns {void}
 */
function webSocketClose() {
    logDebug('Closing websocket');
    if (websocketConnectTimer !== null) {
        clearTimeout(websocketConnectTimer);
        websocketConnectTimer = null;
    }
    if (websocketKeepAliveTimer !== null) {
        clearInterval(websocketKeepAliveTimer);
        websocketKeepAliveTimer = null;
    }
    if (socket !== null) {
        //disable onclose handler first
        try {
            socket.onclose = function() {};
            socket.close();
        }
        catch(err) {
            logError("Error closing websocket", err);
        }
    }
    socket = null;
}

/**
 * Reconnects to the websocket.
 * We use a timer with a increasing delay to prevent concurrent connections attempts.
 * @returns {void}
 */
function websocketReconnect() {
    if (websocketReconnectTimer !== null) {
        logDebug('Websocket reconnect already started');
        return;
    }
    webSocketClose();
    websocketReconnectTimer = setTimeout(function() {
        webSocketConnect();
        websocketReconnectTimer = null;
    }, websocketReconnectDelay);
    websocketReconnectDelay = Math.min(websocketReconnectDelay * 2, websocketReconnectDelayMax);
}

/**
 * Sends a ping keepalive message to the websocket endpoint
 * or reconnects the socket if the socket is disconnected or stale.
 * Refreshes the overview widgets if the socket is connected.
 * @returns {void}
 */
function websocketKeepAlive() {
    const awaitedTime = getTimestamp() - 7;
    if (websocketLastPong <  awaitedTime) {
        // stale websocket connection
        logError('Stale websocket connection, reconnecting');
        toggleAlert('alertMympdState', true, tn('myMPD connection failed, trying to reconnect'));
        websocketReconnect();
    }
    else if (getWebsocketState() === true) {
        // websocket is connected
        try {
            socket.send('ping');
        }
        catch(err) {
            toggleAlert('alertMympdState', true, tn('myMPD connection failed, trying to reconnect'));
            logError("Error sending websocket ping", err);
            websocketReconnect();
            return;
        }
        overviewWidgetsRefresh();
    }
    else {
        // websocket is not connected
        logDebug('Reconnecting websocket');
        toggleAlert('alertMympdState', true, tn('myMPD connection failed, trying to reconnect'));
        websocketReconnect();
    }
}
