"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewRadioFavorites_js */

/**
 * Browse RadioFavorites handler
 * @returns {void}
 */
function handleRadioFavorites() {
    handleRadioBrowseSearch('RadioFavorites',
        'MYMPD_API_WEBRADIO_FAVORITE_SEARCH', parseRadioFavoritesList);
}

/**
 * Initialization function for radio favorites elements
 * @returns {void}
 */
function initViewRadioFavorites() {
    initSearchExpression('RadioFavorites');
    setView('RadioFavorites');
}

/**
 * Click event handler for radio favorites list
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewRadioFavoritesListClickHandler(event, target) {
    const uri = getData(target, 'uri');
    clickRadioFavorites(uri, event);
}

/**
 * Parses the jsonrpc response from MYMPD_API_WEBRADIO_FAVORITE_LIST
 * @param {object} obj jsonrpc response
 * @returns {void}
 */
function parseRadioFavoritesList(obj) {
    const table = elGetById('RadioFavoritesList');
    if (checkResult(obj, table, undefined, createRadioFavoritesEmptyMessage) === false) {
        return;
    }
    updateViewItems(obj, app.current.view, parseRadioFavoritesListUpdate);
}

/**
 * Creates the empty-state link to the webradio database.
 * @returns {HTMLElement} empty-state content
 */
function createRadioFavoritesEmptyMessage() {
    const link = elCreateTextTn('a', {"href": "#", "class": ["myMPDhighlight", "myMPDlink", "bi", "bi-globe"]}, 'WebradioDB');
    link.addEventListener('click', function(event) {
        event.preventDefault();
        event.stopPropagation();
        appGoto({view: 'RadioWebradiodb'});
    }, false);
    return elCreateNodes('span', {}, [
        elCreateTextTn('span', {}, 'Empty list, add from'),
        elCreateText('span', {}, smallSpace),
        link
    ]);
}

/**
 * Callback function for row or card
 * @param {HTMLElement} card Row or card
 * @param {object} data Data object
 * @returns {void}
 */
function parseRadioFavoritesListUpdate(card, data) {
    const rowTitle = tn(settingsWebuiFields.clickRadioFavorites.validValues[settings.webuiSettings.clickRadioFavorites]);
    if (data.Image === '') {
        data.Image = '/assets/coverimage-stream';
    }
    data.Thumbnail = getImageUri(data.Image);
    setData(card, 'uri', data.StreamUri);
    setData(card, 'name', data.Name);
    setData(card, 'image', data.Image);
    setData(card, 'type', 'webradio');
    card.setAttribute('title', rowTitle);
}
