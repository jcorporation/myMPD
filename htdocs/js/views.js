"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module fields_js */

/**
 * Insert the view container
 * @param {string} viewName table name
 * @returns {void}
 */
function setView(viewName) {
    const mode = settings['view' + viewName].mode;
    const curContainer = elGetById(viewName + 'Container');
    const curMode = getData(curContainer, 'viewMode');
    if (curMode === mode) {
        return;
    }
    const newContainer = mode === 'table'
        ? pEl.viewTable.cloneNode(true)
        : mode === 'grid'
            ? pEl.viewGrid.cloneNode(true)
            : pEl.viewList.cloneNode(true);
    if (viewName === 'Home') {
        newContainer.firstElementChild.classList.remove("row");
    }
    if (curContainer.parentNode.classList.contains("myMPDscrollContainer")) {
        // do not insert a scrolling container in an already scrolling parent
        newContainer.classList.remove("myMPDscrollContainer", "table-responsive");
    }
    newContainer.setAttribute('id', viewName + 'Container');
    newContainer.firstElementChild.setAttribute('id', viewName + 'List');
    curContainer.replaceWith(newContainer);
    setData(newContainer, 'viewMode', mode);
    newContainer.firstElementChild.addEventListener('click', function(event) {
        viewClickHandler(event);
    }, false);
    newContainer.firstElementChild.addEventListener('contextmenu', function(event) {
        viewRightClickHandler(event);
    }, false);

    //init drag and drop
    switch(viewName) {
        case 'Home':
        case 'QueueCurrent':
        case 'BrowsePlaylistDetail':
            if (mode === 'table') {
                dragAndDropTable(viewName + 'List');
            }
            else if (mode === 'grid') {
                dragAndDropGrid(viewName + 'List');
            }
            else {
                dragAndDropList(viewName + 'List');
            }
            break;
        // No default
    }
}

/**
 * Updates a view using its configured table, grid, or list renderer.
 * @param {object} obj jsonrpc response
 * @param {string} viewName view name
 * @param {Function} perItemCallback callback for each row or card
 * @returns {void}
 */
function updateViewItems(obj, viewName, perItemCallback) {
    const mode = settings['view' + viewName].mode;
    if (mode === 'table') {
        updateTable(obj, viewName, perItemCallback);
    }
    else if (mode === 'grid') {
        updateGrid(obj, viewName, perItemCallback);
    }
    else {
        updateList(obj, viewName, perItemCallback);
    }
}

/**
 * Central click handler for views
 * @param {MouseEvent} event click event
 * @returns {void}
 */
function viewClickHandler(event) {
    if (event.target.classList.contains("row") ||
        event.target.nodeName === 'CAPTION' ||
        event.target.nodeName === 'TH')
    {
        return;
    }
    //select mode
    if (selectEntry(event) === true) {
        return;
    }
    let target;
    const mode = settings['view' + app.current.view].mode;
    if (mode === 'table') {
        // Links
        if (event.target.nodeName === 'A') {
            if (event.target.parentNode.getAttribute('data-col') === 'Action') {
                handleViewActionClick(event);
            }
            else {
                // allow default link action
            }
            return;
        }
        //table body
        target = event.target.closest('TR');
        if (target === null) {
            return;
        }
        if (target.parentNode.nodeName !== 'TBODY' ||
            checkTargetClick(target) === false)
        {
            return;
        }
    }
    else if (mode === 'grid') {
        if (event.target.nodeName === 'A') {
            if (event.target.getAttribute('href') !== '#') {
                // allow default link action
                return;
            }
            handleViewActionClick(event);
            return;
        }
        // set target to card
        target = event.target.closest('.card');
    }
    else {
        //list view
        if (event.target.nodeName === 'A') {
            if (event.target.getAttribute('href') !== '#') {
                // allow default link action
                return;
            }
            handleViewActionClick(event);
            return;
        }
        // set target to list-group-item
        target = event.target.closest('.list-group-item');
    }
    if (event.target.classList.contains("progress")) {
        if (event.target.getAttribute('disabled') === 'disabled') {
            return;
        }
        clickQuickResumeSong(target);
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    switch(app.current.view) {
        case 'BrowseDatabaseTagList':
            viewBrowseDatabaseTagListListClickHandler(event, target);
            break;
        case 'BrowseDatabaseAlbumList':
            viewBrowseDatabaseAlbumListListClickHandler(event, target);
            break;
        case 'BrowseDatabaseAlbumDetail':
            viewBrowseDatabaseAlbumDetailListClickHandler(event, target);
            break;
        case 'BrowseFilesystem':
            viewBrowseFilesystemListClickHandler(event, target);
            break;
        case 'BrowsePlaylistList':
            viewPlaylistListListClickHandler(event, target);
            break;
        case 'BrowsePlaylistDetail':
            viewPlaylistDetailListClickHandler(event, target);
            break;
        case 'BrowseRadioFavorites':
            viewBrowseRadioFavoritesListClickHandler(event, target);
            break;
        case 'BrowseRadioWebradiodb':
            viewBrowseRadioWebradiodbListClickHandler(event, target);
            break;
        case 'Home':
            viewHomeClickHandler(event, target);
            break;
        case 'QueueCurrent':
            viewQueueCurrentListClickHandler(event, target);
            break;
        case 'QueueJukeboxAlbum':
        case 'QueueJukeboxSong':
            viewQueueJukeboxListClickHandler(event, target);
            break;
        case 'QueueLastPlayed':
            viewQueueLastPlayedListClickHandler(event, target);
            break;
        case 'Search':
            viewSearchListClickHandler(event, target);
            break;
        // No default
    }
}

/**
 * Central right click handler for views
 * @param {MouseEvent} event click event
 * @returns {void}
 */
function viewRightClickHandler(event) {
    const mode = settings['view' + app.current.view].mode;
    if (mode === 'table') {
        if (event.target.parentNode.classList.contains("myMPDnotClickable") ||
            event.target.parentNode.parentNode.classList.contains("myMPDnotClickable") ||
            event.target.nodeName === 'TH')
        {
            return;
        }
        showContextMenu(event);
    }
    else if (mode === 'grid') {
        const card = event.target.closest('.card');
        if (card === null ||
            card.classList.contains("myMPDnoContextmenu"))
        {
            return;
        }
        if (event.target.classList.contains("card-title") ||
            event.target.classList.contains("card-body") ||
            event.target.parentNode.classList.contains("card-body") ||
            event.target.classList.contains("card-footer"))
        {
            showContextMenu(event);
        }
    }
    else {
        const listItem = event.target.closest('.list-group-item');
        if (listItem === null ||
            listItem.classList.contains("myMPDnoContextmenu"))
        {
            return;
        }
        showContextMenu(event);
    }
}

/**
 * Handles the click on the actions column
 * @param {MouseEvent} event click event
 * @returns {void}
 */
function handleViewActionClick(event) {
    event.preventDefault();
    const action = event.target.getAttribute('data-action');
    switch(action) {
        case 'popover':
            showContextMenu(event);
            break;
        case 'quickPlay':
            clickQuickPlay(event.target);
            break;
        case 'quickRemove':
            clickQuickRemove(event.target);
            break;
        case 'showSongsByTag': {
            elGetById('SearchSearchStr').value = '';
            const tag = findData(event.target, 'tag', 3);
            const value = findData(event.target, 'name', 3);
            gotoSearch(tag, value);
            break;
        }
        case 'showAlbumsByTag':
            elGetById('BrowseDatabaseTagSearchStr').value = '';
            // clear album search input
            elGetById('BrowseDatabaseAlbumListSearchStr').value = '';
            gotoBrowse(event);
            break;
        case 'showStickersByTag': {
            const tag = findData(event.target, 'tag', 3);
            const value = findData(event.target, 'name', 3);
            showStickerModal(value, tag);
            break;
        }
        case 'refreshWidget':
            updateHomeWidget(event.target.closest('.card'));
            break;
        default:
            logError('Invalid action: ' + action);
    }
}

/**
 * Return an array of pre-generated action links
 * @param {*} [userData] custom user data
 * @returns {Array} array of dom nodes
 */
function getActionLinks(userData) {
    switch(app.current.view) {
        case 'BrowsePlaylistDetail':
            return pEl.actionPlaylistDetailIcons;
        case 'QueueCurrent':
            return pEl.actionQueueIcons;
        case 'QueueJukeboxSong':
        case 'QueueJukeboxAlbum':
            return pEl.actionJukeboxIcons;
        case 'BrowseDatabaseTagList':
            if (settings.tagListAlbum.includes(userData)) {
                return features.featStickerAdv === true
                    ? pEl.actionMenuBrowseDatabaseTagSongsAlbumsStickers
                    : pEl.actionMenuBrowseDatabaseTagSongsAlbums;
            }
            return features.featStickerAdv === true
                ? pEl.actionMenuBrowseDatabaseTagSongsStickers
                : pEl.actionMenuBrowseDatabaseTagSongs;
        case 'BrowseDatabaseAlbumDetail':
            if (userData === 'disc') {
                return pEl.actionDiscIcons;
            }
            else if (userData === 'work') {
                return pEl.actionWorkIcons;
            }
            else {
                return pEl.actionIcons;
            }
        default:
            return pEl.actionIcons;
    }
}

/**
 * Appends action links as child nodes by app.current.view
 * @param {Element} container container to append the action links as child nodes
 * @param {*} [userData] custom user data
 * @returns {void}
 */
function addActionLinks(container, userData) {
    const links = getActionLinks(userData);
    for (const link of links) {
        container.appendChild(link.cloneNode(true));
    }
}

/**
 * Sets the data from the jsonrpc object to the dom node and
 * updates the jsonrpc object
 * @param {Element} entry Dom node representing the entry
 * @param {object} data Object data from jsonrpc response
 * @returns {void}
 */
function setEntryData(entry, data) {
    //set album info
    if (data.AlbumId !== undefined) {
        setData(entry, 'AlbumId', data.AlbumId);
    }
    if (data.Album !== undefined) {
        setData(entry, 'Album', data.Album);
    }
    //and browse tags
    for (const tag of settings.tagListBrowse) {
        if (albumFilters.includes(tag) &&
            isEmptyTag(data[tag]) === false)
        {
            setData(entry, tag, data[tag]);
        }
    }
    //set Title to name if not defined - for folders and playlists
    if (data.Title === undefined) {
        data.Title = data.name;
    }

    //set Filetype
    if (data.Filetype === undefined) {
        data.Filetype = filetype(data.uri, false);
    }
    //set Thumbnail
    switch(data.Type) {
        case 'album':
            data.Thumbnail = getImageUri(data.FirstSongUri !== 'albumid'
                ? '/albumart-thumb?offset=0&uri=' + myEncodeURIComponent(data.FirstSongUri)
                : '/albumart-thumb/' + data.AlbumId);
            break;
        case 'song':
        case 'stream':
        case 'webradio':
            data.Thumbnail = getImageUri('/albumart?offset=0&uri=' + myEncodeURIComponent(data.uri));
            break;
        case 'dir':
            data.Thumbnail = getImageUri('/folderart?path=' + myEncodeURIComponent(data.uri));
            break;
        case 'plist':
        case 'smartpls':
            data.Thumbnail = getImageUri('/playlistart?type=' + data.Type + '&playlist=' + myEncodeURIComponent(data.uri));
            break;
        case 'webradiodb':
            data.Thumbnail = getImageUri(data.Image);
            break;
        // No Default
    }
    if (data.Thumbnail !== undefined) {
        setData(entry, 'imageUrl', data.Thumbnail);
    }
    else {
        setData(entry, 'imageUrl', getImageUri('/assets/coverimage-notavailable'));
    }
}

const scriptWidgetBodiesWithClickHandler = new WeakSet();
const scriptWidgetRequestIds = new WeakMap();

/**
 * Handles clicks on script widget content.
 * @param {MouseEvent} event click event
 * @returns {void}
 */
function scriptWidgetClickHandler(event) {
    const target = event.target;
    if (target === null) {
        return;
    }
    if (target.nodeName === 'A' &&
        target.getAttribute('href') !== null)
    {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    const href = getData(target, 'href');
    if (href === undefined) {
        return;
    }
    parseCmd(event, JSON.parse(href));
}

/**
 * Updates the script widget
 * @param {HTMLElement | ChildNode} card Widget to refresh
 * @param {object} data Widget data
 * @returns {void}
 */
function updateScriptWidget(card, data) {
    const requestId = (scriptWidgetRequestIds.get(card) ?? 0) + 1;
    scriptWidgetRequestIds.set(card, requestId);
    const query = [];
    for (const key in data.arguments) {
        query.push(myEncodeURIComponent(key) + '=' + myEncodeURIComponent(data.arguments[key]));
    }
    setData(card, 'lastUpdate', getTimestamp());
    httpGet(getMyMPDuri('http') + '/script/' +  localSettings.partition + '/' + myEncodeURIComponent(data.script) + '?' + query.join('&'),
        function (response) {
            if (scriptWidgetRequestIds.get(card) !== requestId) {
                return;
            }
            const refreshLink = card.querySelector('.card-title a');
            if (refreshLink !== null) {
                setTimeout(function () {
                    if (scriptWidgetRequestIds.get(card) === requestId) {
                        setIconClass(refreshLink, 'arrow-clockwise');
                    }
                }, 200);
            }
            let body = card.querySelector('.card-body');
            if (body === null) {
                body = card;
            }
            elClear(body);
            if (response === null) {
                body.appendChild(elCreateTextTn('div', {'class': ["alert", "theme-danger", "m-5"]}, 'Error executing script'));
                return;
            }
            const parser = new DOMParser();
            const html = parser.parseFromString(response, "text/html");
            html.querySelectorAll('a').forEach(el => {
                const href = el.getAttribute('href');
                if (href !== null && href.indexOf('http') === 0) {
                    el.setAttribute('target', '_blank');
                    el.classList.add("myMPDexternal", "myMPDhighlight", "bi", "bi-box-arrow-up-right");
                }
            });
            body.appendChild(... html.body.childNodes);
            if (scriptWidgetBodiesWithClickHandler.has(body) === false) {
                body.addEventListener('click', scriptWidgetClickHandler, false);
                scriptWidgetBodiesWithClickHandler.add(body);
            }
        },
        false);
}
