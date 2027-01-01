"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module Browse_js */

/**
 * Initialization function for the browse view
 * @returns {void}
 */
function initBrowse() {
    elGetById('LibraryDatabaseTagListTagDropdown').addEventListener('click', function (event) {
        const tag = getData(event.target, 'tag');
        appGoto({view: 'LibraryDatabaseTagList', offset: 0,
            filter: tag, sort: {'tag': tag, 'desc': false}, tag: tag, search: ''});
    }, false);
}

/**
 * Builds the API parameters for a radio browse request.
 * @param {object} current Current view state.
 * @returns {object} API request parameters.
 */
function createRadioBrowseParams(current) {
    return {
        "offset": current.offset,
        "limit": current.limit,
        "expression": current.search,
        "sort": current.sort.tag,
        "sortdesc": current.sort.desc
    };
}

/**
 * Handles the shared search controls and API request for radio browse views.
 * @param {string} viewName view name
 * @param {string} method API method
 * @param {Function} callback response handler
 * @returns {void}
 */
function handleRadioBrowseSearch(viewName, method, callback) {
    handleSearchExpression(viewName);
    setCheckboxValueId(viewName + 'SortDesc', app.current.sort.desc);
    selectTag(viewName + 'SortTagsList', undefined, app.current.sort.tag);

    sendAPIview(method, createRadioBrowseParams(app.current), callback, true);

    const searchMatch = elGetById(viewName + 'SearchMatch');
    if (app.current.filter === 'Bitrate') {
        elShowId(viewName + 'SearchBitrateMatch');
        searchMatch.value = '>=';
    }
    else {
        if (getSelectValue(searchMatch) === '>=') {
            searchMatch.value = 'contains';
        }
        elHideId(viewName + 'SearchBitrateMatch');
    }
}

/**
 * Event handler for links to browse views
 * @param {event} event triggering event
 * @returns {void}
 */
function gotoBrowse(event) {
    let target = event.target;
    let tag = getData(target, 'tag');
    if (tag === 'none') {
        // String none means do not go further down the dom
        return;
    }
    let name = getData(target, 'name');
    let i = 0;
    while (tag === undefined) {
        i++;
        target = target.parentNode;
        tag = getData(target, 'tag');
        name = getData(target, 'name');
        if (i > 2) {
            break;
        }
    }
    if (tag === '' ||
        tag === undefined ||
        name === '')
    {
        return;
    }
    if (settings.albumMode === 'simple' &&
        settings.tagListAlbum.includes(tag) === false)
    {
        // The tag is not available in simple album mode
        gotoSearch(tag, name);
    }
    else if (settings.tagListBrowse.includes(tag)) {
        if (tag === 'Album') {
            let albumId = getData(target, 'AlbumId');
            if (albumId === undefined) {
                albumId = getData(target.parentNode, 'AlbumId');
            }
            if (isDefined(albumId) === true) {
                // Show album details
                gotoAlbum(albumId);
            }
            else {
                // Show filtered album list
                gotoAlbumList(tag, name);
            }
        }
        else {
            // Show filtered album list
            gotoAlbumList(tag, name);
        }
    }
    else {
        // The tag is not available for albums
        gotoSearch(tag, name);
    }
}

/**
 * Go's to the album detail view
 * @param {string} albumId the album id
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function gotoAlbum(albumId) {
    appGoto({view: 'LibraryDatabaseAlbumDetail', offset: 0, filter: albumId});
}

/**
 * Go's to a filtered album list
 * @param {string} tag tag to search
 * @param {Array} value array of values to match
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function gotoAlbumList(tag, value) {
    if (value === undefined) {
        return;
    }
    if (typeof value === 'string') {
        //convert string to array
        value = [value];
    }
    elGetById('LibraryDatabaseAlbumListSearchStr').value = '';
    let expression = '(';
    for (let i = 0, j = value.length; i < j; i++) {
        if (i > 0) {
            expression += ' AND ';
        }
        expression += '(' + tag + ' == \'' + escapeMPD(value[i]) + '\')';
    }
    expression += ')';
    appGoto({view: 'LibraryDatabaseAlbumList', offset: 0, filter: 'any',
            sort: {'tag': settings.webuiSettings.browseDatabaseAlbumListSort, 'desc': false},
            tag: 'Album', search: expression});
}

/**
 * Go's to the filesystem view
 * @param {string} uri uri to list
 * @param {string} type "dir" or "plist"
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function gotoFilesystem(uri, type) {
    elGetById('LibraryFilesystemSearchStr').value = '';
    appGoto({view: 'LibraryFilesystem', offset: 0, filter: uri,
            sort: {'tag': '', 'desc': false}, tag: type, search: ''});
}

/**
 * Go's to the search view
 * @param {string} tag tag to search
 * @param {string|Array} value value to search
 * @returns {void}
 */
function gotoSearch(tag, value) {
    const filters = [];
    if (typeof(value) === 'string') {
        filters.push(createSearchExpressionComponent(tag, '==', value));
    }
    else if (value !== undefined) {
        for (const v of value) {
            filters.push(createSearchExpressionComponent(tag, '==', v));
        }
    }
    const expression = '(' + filters.join(' AND ') + ')';
    appGoto({view: 'LibrarySearch', offset: 0, filter: tag,
            sort: {'tag': app.views.LibrarySearch.sort.tag, 'desc': false}, tag: tag, search: expression});
}
