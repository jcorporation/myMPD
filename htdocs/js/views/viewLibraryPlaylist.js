"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewLibraryPlaylists_js */

/**
 * Handles LibraryPlaylistDetail
 * @returns {void}
 */
function handleLibraryPlaylistDetail() {
    handleSearchExpression('LibraryPlaylistDetail');

    sendAPIview("MYMPD_API_PLAYLIST_CONTENT_LIST", {
        "offset": app.current.offset,
        "limit": app.current.limit,
        "expression": app.current.search,
        "plist": app.current.tag,
        "fields": settings.viewLibraryPlaylistDetailFetch.fields
    }, parsePlaylistDetail, true);
}

/**
 * Handles LibraryPlaylistList
 * @returns {void}
 */
function handleLibraryPlaylistList() {
    handleSearchSimple('LibraryPlaylistList');
    setCheckboxValueId('LibraryPlaylistListSortDesc', app.current.sort.desc);
    selectTag('LibraryPlaylistListSortTagsList', undefined, app.current.sort.tag);

    sendAPIview("MYMPD_API_PLAYLIST_LIST", {
        "offset": app.current.offset,
        "limit": app.current.limit,
        "searchstr": app.current.search,
        "type": 0,
        "sort": app.current.sort.tag,
        "sortdesc": app.current.sort.desc,
        "fields": settings.viewLibraryPlaylistList.fields
    }, parsePlaylistList, true);
    elHideId('playlistDetailAlert');
}

/**
 * Initializes the playlist elements
 * @returns {void}
 */
function initViewPlaylist() {
    registerWebsocketNotification('update_stored_playlist', handleStoredPlaylistUpdatedNotification);
    elGetById('LibraryPlaylistDetailSortDesc').addEventListener('click', function(event) {
        event.stopPropagation();
    }, false);
    elGetById('LibraryPlaylistDetailSortTagsDropdown').addEventListener('click', function(event) {
        if (event.target instanceof HTMLButtonElement) {
            event.preventDefault();
            currentPlaylistSort(getData(event.target, 'tag'), getCheckboxValueId('LibraryPlaylistDetailSortDesc'));
        }
    }, false);

    initSearchSimple('LibraryPlaylistList');
    initSearchExpression('LibraryPlaylistDetail');
    initSortBtns('LibraryPlaylistList');

    setView('LibraryPlaylistList');
    setView('LibraryPlaylistDetail');
}

/**
 * Refreshes the current playlist view after a stored playlist changes.
 * @returns {void}
 */
function handleStoredPlaylistUpdatedNotification() {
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
}

/**
 * Shows the edit sticker modal for the current playlist
 * @param {Event} event triggering click event
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function showPlaylistSticker(event) {
    event.preventDefault();
    const uri = getDataId('LibraryPlaylistDetailList', 'uri');
    showStickerModal(uri, 'playlist');
}

/**
 * Click event handler for playlist list
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewPlaylistListListClickHandler(event, target) {
    if (getData(target, 'smartpls-only') === false) {
        clickPlaylist(getData(target, 'uri'), event);
    }
    else {
        showNotification(tn('Playlist is empty'), 'playlist', 'warn');
    }
}

/**
 * Click event handler for playlist detail list
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewPlaylistDetailListClickHandler(event, target) {
    clickSong(getData(target, 'uri'), event);
}

/**
 * Parses the MYMPD_API_PLAYLIST_LIST jsonrpc response
 * @param {object} obj jsonrpc response
 * @returns {void}
 */
function parsePlaylistList(obj) {
    const table = elGetById('LibraryPlaylistListList');
    if (checkResult(obj, table, undefined) === false) {
        return;
    }

    if (settings['view' + app.current.view].mode === 'table') {
        const tfoot = table.querySelector('tfoot');
        elClear(tfoot);
        updateTable(obj, 'LibraryPlaylistList', function(row, data) {
            parsePlaylistListUpdate(row, data);
        });
        addTblFooter(tfoot,
            elCreateTextTnNr('small', {}, 'Num entries', obj.result.totalEntities)
        );
        return;
    }
    if (settings['view' + app.current.view].mode === 'grid') {
        updateGrid(obj, app.current.view, function(card, data) {
            parsePlaylistListUpdate(card, data);
        });
        return;
    }
    updateList(obj, app.current.view, function(card, data) {
        parsePlaylistListUpdate(card, data);
    });
}

/**
 * Callback function for row or card
 * @param {HTMLElement} card Row or card
 * @param {object} data Data object
 * @returns {void}
 */
function parsePlaylistListUpdate(card, data) {
    const rowTitle = settingsWebuiFields.clickPlaylist.validValues[settings.webuiSettings.clickPlaylist];
    setData(card, 'uri', data.uri);
    setData(card, 'type', data.Type);
    setData(card, 'name', data.Name);
    setData(card, 'smartpls-only', data.smartplsOnly);
    card.setAttribute('title', tn(rowTitle));
}

/**
 * Parses the MYMPD_API_PLAYLIST_CONTENT_LIST jsonrpc response
 * @param {object} obj jsonrpc response
 * @returns {void}
 */
function parsePlaylistDetail(obj) {
    const table = elGetById('LibraryPlaylistDetailList');
    const imageEl = elGetById('LibraryPlaylistDetailImage');
    const stickerEl = elGetById('LibraryPlaylistDetailSticker');
    elClear(imageEl);
    elClear(stickerEl);
    elClearId('LibraryPlaylistDetailInfo');
    elClearId('PlaylistDetailScriptOutput');

    if (checkResult(obj, table, undefined) === false){
        return;
    }

    // set toolbar
    let rw = false;
    if (isMPDplaylist(obj.result.plist) === false) {
        // playlist in music directory
        setData(table, 'ro', true);
        elHideId('LibraryPlaylistDetailContentBtns');
        elHideId('LibraryPlaylistDetailSmartPlaylistContentBtns');
        table.setAttribute('data-rw', 'false');
    }
    else if (obj.result.smartpls === true) {
        // smart playlist
        setData(table, 'ro', true);
        elHideId('LibraryPlaylistDetailContentBtns');
        elShowId('LibraryPlaylistDetailSmartPlaylistContentBtns');
        table.setAttribute('data-rw', 'false');
    }
    else {
        // mpd playlist
        setData(table, 'ro', false);
        elShowId('LibraryPlaylistDetailContentBtns');
        elHideId('LibraryPlaylistDetailSmartPlaylistContentBtns');
        table.setAttribute('data-rw', 'true');
        rw = true;
    }

    if (obj.result.pics === true) {
        const img = elCreateEmpty('div', {});
        img.style.backgroundImage = getCssImageUri('/playlistart?type=' +
            (obj.result.smartpls === false ? 'plist' : 'smartpls') + '&playlist=' + myEncodeURIComponent(obj.result.plist));
        img.addEventListener('click', function(event) {
            if (event.target instanceof HTMLElement) {
                zoomPicture(event.target);
            }
        }, false);
        imageEl.appendChild(img);
        elShow(imageEl);
    }
    else {
        elHide(imageEl);
    }

    if (features.featStickers === true) {
        let stickerCount = 0;
        const tbl = elCreateEmpty('table', {'class':["table", "table-sm"]});
        for (const key in obj.result.sticker) {
            tbl.appendChild(
                elCreateNodes('tr', {}, [
                    elCreateText('th', {'class': ["pe-3"]}, key ),
                    elCreateText('td', {}, obj.result.sticker[key])
                ])
            );
            stickerCount++;
        }
        if (obj.result.lastPlayedSong.uri !== '') {
            stickerCount++;
            const resumeBtn = pEl.resumeBtn.cloneNode(true);
            resumeBtn.classList.add('ms-5');
            setData(resumeBtn, 'pos', obj.result.lastPlayedSong.pos);
            MympdBootstrap.Menu.getOrCreateInstance(resumeBtn.firstElementChild);
            resumeBtn.lastElementChild.firstElementChild.addEventListener('click', function(event) {
                clickResumePlist(event);
            }, false);
            tbl.appendChild(
                elCreateNodes('tr', {}, [
                    elCreateTextTn('th', {'class': ["pe-3"]}, 'Last played'),
                    elCreateNodes('td', {}, [
                        document.createTextNode(obj.result.lastPlayedSong.title),
                        resumeBtn
                    ])
                ])
            );
        }
        if (stickerCount > 0) {
            stickerEl.appendChild(elCreateTextTn('h4', {}, 'Sticker'));
            stickerEl.appendChild(tbl);
        }
    }

    setData(table, 'playlistlength', obj.result.totalEntities);
    setData(table, 'uri', obj.result.plist);
    setData(table, 'type', obj.result.smartpls === true ? 'smartpls' : 'plist');
    elGetById('LibraryPlaylistDetailTitle').textContent = obj.result.plist;
    elGetById('LibraryPlaylistDetailType').textContent = obj.result.smartpls === true ? tn('Smart playlist') : tn('Playlist');

    if (features.featStickers === true) {
        const feedbackGrp = elGetById('LibraryPlaylistDetailFeedback').firstElementChild;
        setData(feedbackGrp, 'uri', obj.result.plist);
        setFeedback(feedbackGrp, obj.result.like, obj.result.rating);
    }

    // Handle widget for playlist detail view
    if (settings.webuiSettings.scriptWidgetPlaylistDetail === '') {
        elHideId('PlaylistDetailScriptOutput');
    }
    else {
        elShowId('PlaylistDetailScriptOutput');
        updateScriptWidget(document.querySelector('#PlaylistDetailScriptOutput'), {
            'script': settings.webuiSettings.scriptWidgetPlaylistDetail,
            'arguments': {
                'plist': obj.result.plist,
                'smartpls': obj.result.smartpls
            }
        });
    }

    if (settings['view' + app.current.view].mode === 'table') {
        const tfoot = table.querySelector('tfoot');
        elClear(tfoot);
        updateTable(obj, app.current.view, function(row, data) {
            if (rw === true) {
                row.setAttribute('draggable', 'true');
                row.setAttribute('tabindex', 0);
            }
            parsePlaylistDetailUpdate(row, data);
        });
        setPlaylistDetailListInfo(obj.result.totalEntities, obj.result.totalTime);
        return;
    }
    if (settings['view' + app.current.view].mode === 'grid') {
        updateGrid(obj, app.current.view, function(card, data) {
            if (rw === true) {
                card.setAttribute('draggable', 'true');
                card.setAttribute('tabindex', '0');
            }
            parsePlaylistDetailUpdate(card, data);
        });
        setPlaylistDetailListInfo(obj.result.totalEntities, obj.result.totalTime);
        return;
    }
    updateList(obj, app.current.view, function(card, data) {
        if (rw === true) {
            card.setAttribute('draggable', 'true');
            card.setAttribute('tabindex', '0');
        }
        parsePlaylistDetailUpdate(card, data);
        setPlaylistDetailListInfo(obj.result.totalEntities, obj.result.totalTime);
    });
}

/**
 * Callback function for row or card
 * @param {HTMLElement} card Row or card
 * @param {object} data Data object
 * @returns {void}
 */
function parsePlaylistDetailUpdate(card, data) {
    const rowTitle = settingsWebuiFields.clickSong.validValues[settings.webuiSettings.clickSong];
    card.setAttribute('id', 'playlistSongId' + data.Pos);
    setData(card, 'type', data.Type);
    setData(card, 'uri', data.uri);
    setData(card, 'name', data.Title);
    setData(card, 'pos', data.Pos);
    card.setAttribute('title', tn(rowTitle));
}

/**
 * Sets the info text for the playlist content view
 * @param {number} entities entity count
 * @param {number} playtime total playtime
 * @returns {void}
 */
function setPlaylistDetailListInfo(entities, playtime) {
    const playlistLengthEl = entities === -1
        ? elCreateNode('small', {},
              elCreateIcon('button', {"data-title-phrase": "Enumerate", "title": "Enumerate", "id": "LibraryPlaylistDetailEnumerateBtn", "class": ["btn-solid", "btn-sm", "theme-secondary", "myMPDicon"]}, 'graph-up')
          )
        : elCreateNodes('small', {}, [
              elCreateTextTnNr('span', {}, 'Num songs', entities),
              elCreateText('span', {}, smallSpace + nDash + smallSpace + fmtDuration(playtime))
          ]);

    elReplaceChildId('LibraryPlaylistDetailInfo', playlistLengthEl);

    if (entities === -1) {
        playlistLengthEl.addEventListener('click', function() {
            currentPlaylistEnumerate();
        }, false);
    }
}

/**
 * Enumerates the current displayed playlist
 * @returns {void}
 */
function currentPlaylistEnumerate() {
    btnWaitingId('LibraryPlaylistDetailEnumerateBtn', true);
    sendAPIview("MYMPD_API_PLAYLIST_CONTENT_ENUMERATE", {
        "plist": getDataId('LibraryPlaylistDetailList', 'uri')
    }, function(obj) {
        if (obj.result) {
            setPlaylistDetailListInfo(obj.result.entities, obj.result.playtime);
        }
        else {
            setPlaylistDetailListInfo(-1, 0);
        }
    }, true);
}

/**
 * Opens the playlist detail view
 * @param {string} uri shows the playlist detail view
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function gotoPlaylist(uri) {
    setUpdateViewId('LibraryPlaylistDetailList');
    appGoto({view: 'LibraryPlaylistDetail', offset: 0,
            sort: {'tag': '', 'desc': false}, tag: uri, search: ''});
}

/**
 * Shuffles the playlist
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function currentPlaylistShuffle() {
    setUpdateViewId('LibraryPlaylistDetailList');
    sendAPI("MYMPD_API_PLAYLIST_CONTENT_SHUFFLE", {
        "plist": getDataId('LibraryPlaylistDetailList', 'uri')
    }, function() {
        unsetUpdateViewId('LibraryPlaylistDetailList');
    }, true);
}

/**
 * Validates the currently displayed playlist
 * @param {boolean} remove true = remove invalid entries, false = count number of invalid entries
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function currentPlaylistValidate(remove) {
    const plist = getDataId('LibraryPlaylistDetailList', 'uri');
    setUpdateViewId('LibraryPlaylistDetailList');
    playlistValidate(plist, remove);
}

/**
 * Deduplicates the currently displayed playlist
 * @param {boolean} remove true = remove invalid entries, false = count number of invalid entries
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function currentPlaylistDedup(remove) {
    setUpdateViewId('LibraryPlaylistDetailList');
    const plist = getDataId('LibraryPlaylistDetailList', 'uri');
    playlistDedup(plist, remove);
}

/**
 * Validates and deduplicates the currently displayed playlist
 * @param {boolean} remove true = remove invalid entries, false = count number of invalid entries
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function currentPlaylistValidateDedup(remove) {
    setUpdateViewId('LibraryPlaylistDetailList');
    const plist = getDataId('LibraryPlaylistDetailList', 'uri');
    playlistValidateDedup(plist, remove);
}

/**
 * Sorts the playlist by tag
 * @param {string} tag sort tag
 * @param {boolean} sortdesc sort descending
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function currentPlaylistSort(tag, sortdesc) {
    setUpdateViewId('LibraryPlaylistDetailList');
    sendAPI("MYMPD_API_PLAYLIST_CONTENT_SORT", {
        "plist": getDataId('LibraryPlaylistDetailList', 'uri'),
        "tag": tag,
        "sortdesc": sortdesc
    }, function() {
        unsetUpdateViewId('LibraryPlaylistDetailList');
    }, true);
}

/**
 * Moves a song in the current displayed playlist
 * @param {number} from from position
 * @param {number} to to position
 * @returns {void}
 */
function currentPlaylistMoveSong(from, to) {
    sendAPI("MYMPD_API_PLAYLIST_CONTENT_MOVE_POSITION", {
        "plist": getDataId('LibraryPlaylistDetailList', 'uri'),
        "from": from,
        "to": to
    }, null, false);
}

/**
 * Adds the currently displayed playlist to the queue or home screen
 * @param {string} action one of appendQueue, appendPlayQueue,
 *                               insertAfterCurrentQueue, replaceQueue,
 *                               replacePlayQueue, addToOverview
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function currentPlaylistAddTo(action) {
    const uri = getDataId('LibraryPlaylistDetailList', 'uri');
    const type = getDataId('LibraryPlaylistDetailList', 'type');
    switch(action) {
        case 'appendQueue':
            appendQueue(type, [uri]);
            break;
        case 'appendPlayQueue':
            appendPlayQueue(type, [uri]);
            break;
        case 'insertAfterCurrentQueue':
            insertAfterCurrentQueue(type, [uri], null);
            break;
        case 'replaceQueue':
            replaceQueue(type, [uri]);
            break;
        case 'replacePlayQueue':
            replacePlayQueue(type, [uri]);
            break;
        case 'addToOverview':
            addPlaylistShortcut(uri, type, uri);
            break;
        default:
            logError('Invalid action: ' + action);
    }
}
