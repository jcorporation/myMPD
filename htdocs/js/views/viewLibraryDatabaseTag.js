"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewLibraryDatabase_js */

/**
 * LibraryDatabaseTagList handler
 * @returns {void}
 */
function handleLibraryDatabaseTagList() {
    handleSearchSimple('LibraryDatabaseTag');
    elGetById('btnLibraryDatabaseTagListTag').textContent = tn(app.current.tag);
    selectTag('LibraryDatabaseTagListTagDropdown', 'btnLibraryDatabaseTagListTagDesc', app.current.tag);
    mirrorBtnId('LibraryDatabaseTagListSortDesc', app.current.sort.desc);
    sendAPIview("MYMPD_API_DATABASE_TAG_LIST", {
        "offset": app.current.offset,
        "limit": app.current.limit,
        "searchstr": app.current.search,
        "tag": app.current.tag,
        "sortdesc": app.current.sort.desc
    }, parseDatabaseTagList, true);
}

/**
 * Initializes the browse database elements
 * @returns {void}
 */
function initViewLibraryDatabaseTag() {
    initSearchSimple('LibraryDatabaseTag');

    elGetById('LibraryDatabaseTagListSortDesc').addEventListener('click', function(event) {
        event.stopPropagation();
        event.preventDefault();
        app.current.sort.desc = app.current.sort.desc === true ? false : true;
        appGoto({...app.current, offset: 0});
    }, false);

    setView('LibraryDatabaseTagList');
}

/**
 * Click event handler for database tag list
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewLibraryDatabaseTagListListClickHandler(event, target) {
    event.preventDefault();
    event.stopPropagation();
    app.current.search = '';
    const tag = getData(target, 'tag');
    if (settings.webuiSettings.clickBrowseTag === 'song' ||
        settings.tagListAlbum.includes(tag) === false)
    {
        elGetById('LibrarySearchSearchStr').value = '';
        const value = findData(event.target, 'name', 5);
        gotoSearch(tag, value);
    }
    else {
        elGetById('LibraryDatabaseTagSearchStr').value = '';
        // clear album search input
        elGetById('LibraryDatabaseAlbumListSearchStr').value = '';
        gotoBrowse(event);
    }
}

/**
 * Parsed the MYMPD_API_DATABASE_TAG_LIST response
 * @param {object} obj jsonrpc response object
 * @returns {void}
 */
 function parseDatabaseTagList(obj) {
    const cardContainer = elGetById('LibraryDatabaseTagListList');
    if (checkResult(obj, cardContainer, undefined) === false) {
        return;
    }
    elGetById('LibraryDatabaseTagListTitle').textContent = tn(obj.result.tag);

    if (settings['view' + app.current.view].mode === 'table') {
        const tfoot = cardContainer.querySelector('tfoot');
        const colspan = settings['view' + app.current.view].fields.length;
        const smallWidth = uiSmallWidthTagRows();
        const actionTd = elCreateEmpty('td', {"data-col": "Action"});
        addActionLinks(actionTd, obj.result.tag);
        elClear(tfoot);
        updateTable(obj, app.current.view, function(row, data, result) {
            parseDatabaseTagListUpdate(row, data, result);
        }, function(row, data) {
            tableRow(row, data, app.current.view, colspan, smallWidth, actionTd);
        });
        addTblFooter(tfoot,
            elCreateTextTnNr('small', {}, 'Num entries', obj.result.totalEntities)
        );
        return;
    }
    if (settings['view' + app.current.view].mode === 'grid') {
        updateGrid(obj, app.current.view, function(card, data, result) {
            parseDatabaseTagListUpdate(card, data, result);
        }, undefined, function(footer, data, result) {
            addActionLinks(footer, result.tag);
        });
        return;
    }
    updateList(obj, app.current.view, function(card, data, result) {
        parseDatabaseTagListUpdate(card, data, result);
    }, undefined, function(footer, data, result) {
        addActionLinks(footer, result.tag);
    });
}

/**
 * Callback function for row or card
 * @param {HTMLElement} card Row or card
 * @param {object} data Data object
 * @param {object} result Jsonrpc result
 * @returns {void}
 */
function parseDatabaseTagListUpdate(card, data, result) {
    if (result.pics === true) {
        data.Thumbnail = getImageUri('/tagart?tag=' + myEncodeURIComponent(result.tag) + '&value=' + myEncodeURIComponent(data.Value));
    }
    setData(card, 'tag', result.tag);
    setData(card, 'name', data.Value);
    const rowTitle = tn(settings.tagListAlbum.includes(result.tag) ? 'Show albums' : 'Show songs');
    card.setAttribute('title', rowTitle);
    card.classList.add("myMPDnoContextmenu");
}
