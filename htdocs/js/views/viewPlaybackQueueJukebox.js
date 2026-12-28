"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewPlaybackQueueJukebox_js */

/**
 * PlaybackQueueJukeboxSong handler
 * @returns {void}
 */
function handlePlaybackQueueJukeboxSong() {
    handlePlaybackQueueJukebox('PlaybackQueueJukeboxSong');
}

/**
 * PlaybackQueueJukeboxAlbum handler
 * @returns {void}
 */
function handlePlaybackQueueJukeboxAlbum() {
    handlePlaybackQueueJukebox('PlaybackQueueJukeboxAlbum');
}

/**
 * PlaybackQueueJukeboxAlbum handler
 * @param {string} view jukebox view to display (song or album)
 * @returns {void}
 */
function handlePlaybackQueueJukebox(view) {
    handleSearchExpression(view);
    getJukeboxList(view);
}

/**
 * Initializes the jukebox related elements
 * @param {string} view jukebox view to display (song or album)
 * @returns {void}
 */
function initViewPlaybackQueueJukebox(view) {
    if (view === 'PlaybackQueueJukeboxSong') {
        registerWebsocketNotification('update_jukebox', handleJukeboxUpdatedNotification);
    }
    initSearchExpression(view);

    setView('PlaybackQueueJukeboxAlbum');
    setView('PlaybackQueueJukeboxSong');
}

/**
 * Refreshes the jukebox view after a jukebox notification.
 * @returns {void}
 */
function handleJukeboxUpdatedNotification() {
    if (app.current.view === 'PlaybackQueueJukeboxSong' ||
        app.current.view === 'PlaybackQueueJukeboxAlbum')
    {
        getJukeboxList(app.current.view);
    }
}

/**
 * Click event handler for jukebox list
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewPlaybackQueueJukeboxListClickHandler(event, target) {
    if (settings.partition.jukeboxMode === 'song') {
        clickSong(getData(target, 'uri'), event);
    }
    else if (settings.partition.jukeboxMode === 'album') {
        clickQuickPlay(target);
    }
}

/**
 * Gets and parses the jukebox list
 * @param {string} view jukebox view to display (song or album)
 * @returns {void}
 */
function getJukeboxList(view) {
    if (settings.partition.jukeboxMode === 'off') {
        elHideId(view + 'List');
    }
    else {
        elShowId(view + 'List');
    }
    elClearId(view + 'Status');
    const modeLink = elCreateTextTn('a', {'href': '#'}, settings.partition.jukeboxMode);
    elGetById(view + 'Status').appendChild(
        elCreateNodes('p', {}, [
            elCreateTextTn('span', {}, 'Mode'),
            elCreateText('span', {}, ': '),
            modeLink
        ])
    );
    modeLink.addEventListener('click', function(event) {
        event.preventDefault();
        openModal('modalPlayback');
    }, false);
    sendAPIview("MYMPD_API_JUKEBOX_LIST", {
        "offset": app.current.offset,
        "limit": app.current.limit,
        "fields": settings['view' + view + 'Fetch'].fields,
        "expression": app.current.search
    }, parseJukeboxList, true);
}

/**
 * Parses the response from MYMPD_API_JUKEBOX_LIST
 * @param {object} obj jsonrpc response
 * @returns {void}
 */
function parseJukeboxList(obj) {
    const view = settings.partition.jukeboxMode === 'album'
        ? 'Album'
        : 'Song';
    if (app.current.view !== 'QueueJukebox' + view) {
        appGoto({view: view === 'Album' ? 'PlaybackQueueJukeboxAlbum' : 'PlaybackQueueJukeboxSong'});
    }

    if (settings.partition.jukeboxMode === 'off') {
        elDisableId('PlaybackQueueJukeboxAlbumRefillBtn');
        elDisableId('PlaybackQueueJukeboxSongRefillBtn');
    }
    else {
        elEnableId('PlaybackQueueJukeboxAlbumRefillBtn');
        elEnableId('PlaybackQueueJukeboxSongRefillBtn');
    }

    const table = elGetById(app.current.view + 'List');
    if (checkResult(obj, table, undefined) === false) {
        const alertBox = table.querySelector('.alert.theme-secondary');
        if (alertBox) {
            alertBox.setAttribute('data-phrase', 'The jukebox list will be filled on demand.');
            alertBox.textContent = tn(alertBox.getAttribute('data-phrase'));
        }
        return;
    }

    if (settings['view' + app.current.view].mode === 'table') {
        const tfoot = table.querySelector('tfoot');
        elClear(tfoot);
        updateTable(obj, app.current.view, function(row, data) {
            parseJukeboxListUpdate(row, data);
        });
        if (obj.result.totalEntities > 0) {
            addTblFooter(tfoot,
                elCreateTextTnNr('small', {}, 'Num entries', obj.result.totalEntities)
            );
        }
        return;
    }
    if (settings['view' + app.current.view].mode === 'grid') {
        updateGrid(obj, app.current.view, function(card, data) {
            parseJukeboxListUpdate(card, data);
        });
        return;
    }
    updateList(obj, app.current.view, function(card, data) {
        parseJukeboxListUpdate(card, data);
    });
}

/**
 * Callback function for row or card
 * @param {HTMLElement} card Row or card
 * @param {object} data Data object
 * @returns {void}
 */
function parseJukeboxListUpdate(card, data) {
    const rowTitle = settings.partition.jukeboxMode === 'song' ?
        settingsWebuiFields.clickSong.validValues[settings.webuiSettings.clickSong] :
        settingsWebuiFields.clickQuickPlay.validValues[settings.webuiSettings.clickQuickPlay];
    setData(card, 'uri', data.uri);
    setData(card, 'name', data.Title);
    setData(card, 'type', data.Type);
    setData(card, 'pos', data.Pos);
    card.setAttribute('title', tn(rowTitle));
}

/**
 * Goto handler that respects the jukebox mode
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function gotoJukebox() {
    const view = settings.partition.jukeboxMode === 'album'
        ? 'Album'
        : 'Song';
    appGoto({view: view === 'Album' ? 'PlaybackQueueJukeboxAlbum' : 'PlaybackQueueJukeboxSong'});
}

/**
 * Clears the jukebox queue
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function clearJukeboxQueue() {
    sendAPI("MYMPD_API_JUKEBOX_CLEAR", {}, null, false);
}

/**
 * Refills the jukebox queue
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function refillJukeboxQueue() {
    sendAPI("MYMPD_API_JUKEBOX_REFILL", {}, null, false);
}

/**
 * Removes a song / album from the jukebox queue
 * @param {Array} pos position
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function delQueueJukeboxEntries(pos) {
    sendAPI("MYMPD_API_JUKEBOX_RM", {
        "positions": pos
    }, null, false);
}
