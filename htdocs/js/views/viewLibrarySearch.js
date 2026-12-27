"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewLibrarySearch_js */

/**
 * Handler for song search
 * @returns {void}
 */
function handleSearch() {
    handleSearchExpression('LibrarySearch');
    setCheckboxValueId('LibrarySearchSortDesc', app.current.sort.desc);
    selectTag('LibrarySearchSortTagsList', undefined, app.current.sort.tag);
    const searchStrEl = elGetById(app.current.view + 'SearchStr');
    const searchCrumbEl = elGetById(app.current.view + 'SearchCrumb');
    if (searchStrEl.value.length >= 2 ||
        searchCrumbEl.children.length > 0)
    {
        if (app.current.sort.tag === '') {
            app.current.sort.tag = settings.tagList.includes('Title')
                ? 'Title'
                : '';
        }
        sendAPIview("MYMPD_API_DATABASE_SEARCH", {
            "offset": app.current.offset,
            "limit": app.current.limit,
            "sort": app.current.sort.tag,
            "sortdesc": app.current.sort.desc,
            "expression": app.current.search,
            "fields": settings.viewLibrarySearchFetch.fields
        }, parseSearch, true);
    }
    else {
        // clear list if no search is defined
        const LibrarySearchListEl = elGetById('LibrarySearchList');
        if (settings['view' + app.current.view].mode === 'table') {
            elClear(LibrarySearchListEl.querySelector('tbody'));
            elClear(LibrarySearchListEl.querySelector('tfoot'));
        }
        else {
            elClear(LibrarySearchListEl);
        }
        elDisableId('LibrarySearchAddAllSongsBtn');
        elDisableId('LibrarySearchAddAllSongsDropdownBtn');
        unsetUpdateViewId('LibrarySearchList');
        setPagination(0, 0);
    }
}

/**
 * Initialization function for the search elements
 * @returns {void}
 */
function initViewLibrarySearch() {
    initSortBtns('LibrarySearch');
    initSearchExpression('LibrarySearch');
    setView('LibrarySearch');
    elGetById('LibraryOverviewSearchForm').addEventListener('submit', function(event) {
        event.preventDefault();
        const query = elGetById('LibraryOverviewSearch').value.trim();
        const searchInput = elGetById('LibrarySearchSearchStr');
        searchInput.value = query;
        searchInput.updateBtn();
        elClear(elGetById('LibrarySearchSearchCrumb'));
        const search = query === ''
            ? ''
            : createSearchExpression(document.createElement('div'), 'any', 'contains', query);
        appGoto({
            view: 'LibrarySearch',
            filter: 'any',
            search: search
        });
    }, false);
}

/**
 * Click event handler for last played
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewLibrarySearchListClickHandler(event, target) {
    clickSong(getData(target, 'uri'), event);
}

/**
 * Parses the MYMPD_API_DATABASE_SEARCH jsonrpc response
 * @param {object} obj jsonrpc response
 * @returns {void}
 */
function parseSearch(obj) {
    const table = elGetById('LibrarySearchList');
    if (checkResult(obj, table, undefined) === false) {
        return;
    }

    if (obj.result.returnedEntities > 0) {
        elEnableId('LibrarySearchAddAllSongsBtn');
        elEnableId('LibrarySearchAddAllSongsDropdownBtn');
    }
    else {
        elDisableId('LibrarySearchAddAllSongsBtn');
        elDisableId('LibrarySearchAddAllSongsDropdownBtn');
    }

    if (settings['view' + app.current.view].mode === 'table') {
        const tfoot = table.querySelector('tfoot');
        elClear(tfoot);
        updateTable(obj, app.current.view, function(row, data) {
            parseSearchUpdate(row, data);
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
            parseSearchUpdate(card, data);
        });
        return;
    }
    updateList(obj, app.current.view, function(card, data) {
        parseSearchUpdate(card, data);
    });
}

/**
 * Callback function for row or card
 * @param {HTMLElement} card Row or card
 * @param {object} data Data object
 * @returns {void}
 */
function parseSearchUpdate(card, data) {
    const rowTitle = settingsWebuiFields.clickSong.validValues[settings.webuiSettings.clickSong];
    setData(card, 'type', data.Type);
    setData(card, 'uri', data.uri);
    setData(card, 'name', data.Title);
    card.setAttribute('title', rowTitle);
}

/**
 * Saves the current search as a smart playlist
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function saveSearchAsSmartPlaylist() {
    parseSmartPlaylist({"jsonrpc":"2.0","id":0,"result":{"method":"MYMPD_API_SMARTPLS_GET",
        "plist": "",
        "type": "search",
        "sort": app.current.sort.tag,
        "sortdesc": app.current.sort.desc,
        "maxentries": 0,
        "expression": app.current.search
    }});
}

/**
 * Appends the current search to the queue
 * @param {string} mode one of: append, appendPlay, insertAfterCurrent, insertPlayAfterCurrent, replace, replacePlay
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addAllFromSearch(mode) {
    switch(mode) {
        case 'append':
            appendQueue('search', [app.current.search, app.current.sort.tag, app.current.sort.desc]);
            break;
        case 'appendPlay':
            appendPlayQueue('search', [app.current.search, app.current.sort.tag, app.current.sort.desc]);
            break;
        case 'insertAfterCurrent':
            insertAfterCurrentQueue('search', [app.current.search, app.current.sort.tag, app.current.sort.desc]);
            break;
        case 'insertPlayAfterCurrent':
            insertPlayAfterCurrentQueue('search', [app.current.search, app.current.sort.tag, app.current.sort.desc]);
            break;
        case 'replace':
            replaceQueue('search', [app.current.search, app.current.sort.tag, app.current.sort.desc]);
            break;
        case 'replacePlay':
            replacePlayQueue('search', [app.current.search, app.current.sort.tag, app.current.sort.desc]);
            break;
        default:
            logError('Invalid mode: ' + mode);
    }
}

/**
 * Adds the current search to a playlist
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function showAddToPlaylistCurrentSearch() {
    showAddToPlaylist('search', [app.current.search, app.current.sort.tag, app.current.sort.desc]);
}
