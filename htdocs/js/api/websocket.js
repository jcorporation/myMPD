"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module websocket_js */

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

        // async response
        if (obj.result ||
            obj.error)
        {
            checkAPIresponse(obj, null, true);
            return;
        }

        // Save scrollpos to restore it after the refresh of a view
        // Fix issues: 1478, 1534
        app.current.scrollPos = getScrollPosY();

        // notification
        switch (obj.method) {
            case 'welcome':
                showNotification(tn('Connected to myMPD') + ': ' +
                    tn('Partition') + ' ' + localSettings.partition, 'general', 'info');
                getState();
                if (session.token !== '') {
                    validateSession();
                }
                toggleUI();
                break;
            case 'update_queue':
            case 'update_state': {
                //rename param to result
                obj.result = obj.params;
                delete obj.params;
                const previousSongId = currentState.currentSongId;
                const previousSongPos = currentState.songPos;
                const previousQueueVersion = currentState.queueVersion;
                if (app.current.view === 'PlaybackQueueCurrent' &&
                    obj.method === 'update_queue')
                {
                    handlePlaybackQueueCurrent();
                }
                parseState(obj);
                if (app.current.view === 'PlaybackOverview' &&
                    (obj.method === 'update_queue' ||
                     currentState.currentSongId !== previousSongId ||
                     currentState.songPos !== previousSongPos ||
                     currentState.queueVersion !== previousQueueVersion))
                {
                    refreshPlaybackOverviewQueue();
                }
                break;
            }
            case 'mpd_disconnected':
                if (progressTimer) {
                    clearInterval(progressTimer);
                    progressTimer = null;
                }
                settings.partition.mpdConnected = false;
                toggleUI();
                break;
            case 'mpd_connected':
                //MPD connection established get state and settings
                showNotification(tn('Connected to MPD'), 'general', 'info');
                getState();
                getSettings(parseSettings);
                break;
            case 'update_options':
                getSettings(parseSettings);
                break;
            case 'update_outputs':
                sendAPI('MYMPD_API_PLAYER_OUTPUT_LIST', {
                    "offset": 0,
                    "limit": 100
                }, parseOutputs, false);
                break;
            case 'update_started':
                showNotification(tn('Database update started'), 'database', 'info');
                toggleAlert('alertUpdateDBState', true, tn('Updating MPD database'));
                break;
            case 'update_database':
            case 'update_finished':
                updateDBfinished(obj.method);
                toggleAlert('alertUpdateDBState', false, '');
                break;
            case 'update_volume':
                //rename param to result
                obj.result = obj.params;
                delete obj.params;
                parseVolume(obj);
                break;
            case 'update_stored_playlist':
                if (app.current.view === 'LibraryPlaylistList') {
                    sendAPIview('MYMPD_API_PLAYLIST_LIST', {
                        "offset": app.current.offset,
                        "limit": app.current.limit,
                        "searchstr": app.current.search,
                        "type": 0,
                        "sort": app.current.sort.tag,
                        "sortdesc": app.current.sort.desc,
                        "fields": settings.viewLibraryPlaylistList.fields
                    }, parsePlaylistList, false);
                }
                else if (app.current.view === 'LibraryPlaylistDetail') {
                    sendAPIview('MYMPD_API_PLAYLIST_CONTENT_LIST', {
                        "offset": app.current.offset,
                        "limit": app.current.limit,
                        "expression": app.current.search,
                        "plist": app.current.tag,
                        "fields": settings.viewLibraryPlaylistDetailFetch.fields
                    }, parsePlaylistDetail, false);
                }
                break;
            case 'update_last_played':
                if (app.current.view === 'PlaybackQueueLastPlayed') {
                    sendAPIview('MYMPD_API_LAST_PLAYED_LIST', {
                        "offset": app.current.offset,
                        "limit": app.current.limit,
                        "fields": settings.viewPlaybackQueueLastPlayedFetch.fields,
                        "expression": app.current.search
                    }, parseLastPlayed, false);
                }
                else if (app.current.view === 'PlaybackOverview') {
                    refreshPlaybackOverviewLastPlayed();
                }
                break;
            case 'update_home':
                if (app.current.view === 'Home') {
                    sendAPIview("MYMPD_API_HOME_ICON_LIST", {
                        "offset": 0,
                        "limit": 100
                    }, parseHomeIcons, false);
                }
                break;
            case 'update_jukebox':
                if (app.current.view === 'PlaybackQueueJukeboxSong' ||
                    app.current.view === 'PlaybackQueueJukeboxAlbum')
                {
                    getJukeboxList(app.current.view);
                }
                else if (app.current.view === 'PlaybackOverview') {
                    refreshPlaybackOverviewJukebox();
                }
                break;
            case 'update_cache_started':
                showNotification(tn('Cache update started'), 'database', 'info');
                toggleAlert('alertUpdateCacheState', true, tn('Updating caches'));
                break;
            case 'update_cache_finished':
                if (app.current.view === 'LibraryDatabaseAlbumList') {
                    sendAPIview("MYMPD_API_DATABASE_ALBUM_LIST", {
                        "offset": app.current.offset,
                        "limit": app.current.limit,
                        "expression": app.current.search,
                        "sort": app.current.sort.tag,
                        "sortdesc": app.current.sort.desc,
                        "fields": settings.viewLibraryDatabaseAlbumListFetch.fields
                    }, parseDatabaseAlbumList, true);
                }
                toggleAlert('alertUpdateCacheState', false, '');
                break;
            case 'notify':
                showNotification(tn(obj.params.message, obj.params.data), obj.params.facility, obj.params.severity);
                break;
            case 'script_dialog':
                showScriptDialog(obj.params);
                break;
            case 'update_neighbor':
                // Do nothing
                break;
            case 'update_mount':
                // Do nothing
                break;
            default:
                logDebug('Unknown websocket notification: ' + obj.method);
                break;
        }
    };

    socket.onclose = function() {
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
 * Refreshes the home widgets if the socket is connected.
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
        // Check if home widgets should be refreshed
        if (widgetRefresh.length > 0 &&
            app.current.view === 'Home')
        {
            homeWidgetsRefresh();
        }
    }
    else {
        // websocket is not connected
        logDebug('Reconnecting websocket');
        toggleAlert('alertMympdState', true, tn('myMPD connection failed, trying to reconnect'));
        websocketReconnect();
    }
}
