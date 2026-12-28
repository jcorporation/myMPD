"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewPlaybackQueueLastPlayed_js */

/**
 * PlaybackQueueLastPlayed handler
 * @returns {void}
 */
function handlePlaybackQueueLastPlayed() {
    handleSearchExpression('PlaybackQueueLastPlayed');
    sendAPIview("MYMPD_API_LAST_PLAYED_LIST", {
        "offset": app.current.offset,
        "limit": app.current.limit,
        "fields": settings.viewPlaybackQueueLastPlayedFetch.fields,
        "expression": app.current.search
    }, parseLastPlayed, true);
}

/**
 * Initialization function for last played elements
 * @returns {void}
 */
function initViewPlaybackQueueLastPlayed() {
    registerWebsocketNotification('update_last_played', handleLastPlayedUpdatedNotification);
    initSearchExpression('PlaybackQueueLastPlayed');

    setView('PlaybackQueueLastPlayed');
}

/**
 * Refreshes the last played view after a last played notification.
 * @returns {void}
 */
function handleLastPlayedUpdatedNotification() {
    if (app.current.view === 'PlaybackQueueLastPlayed') {
        sendAPIview('MYMPD_API_LAST_PLAYED_LIST', {
            "offset": app.current.offset,
            "limit": app.current.limit,
            "fields": settings.viewPlaybackQueueLastPlayedFetch.fields,
            "expression": app.current.search
        }, parseLastPlayed, false);
    }
}

/**
 * Click event handler for last played
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewPlaybackQueueLastPlayedListClickHandler(event, target) {
    clickSong(getData(target, 'uri'), event);
}

/**
 * Handler for the MYMPD_API_LAST_PLAYED_LIST jsonrpc response
 * @param {object} obj jsonrpc response
 * @returns {void}
 */
function parseLastPlayed(obj) {
    const table = elGetById('PlaybackQueueLastPlayedList');
    if (checkResult(obj, table, undefined) === false) {
        return;
    }

    if (settings['view' + app.current.view].mode === 'table') {
        const tfoot = table.querySelector('tfoot');
        elClear(tfoot);
        updateTable(obj, app.current.view, function(row, data) {
            parseLastPlayedUpdate(row, data);
        });
        if (obj.result.totalEntities > 0) {
            addTblFooter(tfoot,
                elCreateTextTnNr('small', {}, 'Num songs', obj.result.totalEntities)
            );
        }
        return;
    }
    if (settings['view' + app.current.view].mode === 'grid') {
        updateGrid(obj, app.current.view, function(card, data) {
            parseLastPlayedUpdate(card, data);
        });
        return;
    }
    updateList(obj, app.current.view, function(card, data) {
        parseLastPlayedUpdate(card, data);
    });
}

/**
 * Callback function for row or card
 * @param {HTMLElement} card Row or card
 * @param {object} data Data object
 * @returns {void}
 */
function parseLastPlayedUpdate(card, data) {
    const rowTitle = settingsWebuiFields.clickSong.validValues[settings.webuiSettings.clickSong];
    card.setAttribute('title', tn(rowTitle));
    setData(card, 'uri', data.uri);
    setData(card, 'name', data.Title);
    setData(card, 'type', 'song');
}
