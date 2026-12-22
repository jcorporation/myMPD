"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewBrowseDatabase_js */

/**
 * BrowseDatabaseAlbumList handler
 * @returns {void}
 */
function handleBrowseDatabaseAlbumList() {
    handleSearchExpression('BrowseDatabaseAlbumList');

    selectTag('BrowseDatabaseAlbumListTagDropdown', 'btnBrowseDatabaseAlbumListTagDesc', app.current.tag);
    setCheckboxValueId('BrowseDatabaseAlbumListSortDesc', app.current.sort.desc);
    selectTag('BrowseDatabaseAlbumListSortTags', undefined, app.current.sort.tag);

    sendAPIview("MYMPD_API_DATABASE_ALBUM_LIST", {
        "offset": app.current.offset,
        "limit": app.current.limit,
        "expression": app.current.search,
        "sort": app.current.sort.tag,
        "sortdesc": app.current.sort.desc,
        "fields": settings.viewBrowseDatabaseAlbumListFetch.fields
    }, parseDatabaseAlbumList, true);
}

/**
 * BrowseDatabaseTagList handler
 * @returns {void}
 */
function handleBrowseDatabaseTagList() {
    handleSearchSimple('BrowseDatabaseTag');
    selectTag('BrowseDatabaseTagListTagDropdown', 'btnBrowseDatabaseTagListTagDesc', app.current.tag);
    mirrorBtnId('BrowseDatabaseTagListSortDesc', app.current.sort.desc);
    sendAPIview("MYMPD_API_DATABASE_TAG_LIST", {
        "offset": app.current.offset,
        "limit": app.current.limit,
        "searchstr": app.current.search,
        "tag": app.current.tag,
        "sortdesc": app.current.sort.desc
    }, parseDatabaseTagList, true);
}

/**
 * Handles BrowseDatabaseAlbumDetail
 * @returns {void}
 */
function handleBrowseDatabaseAlbumDetail() {
    sendAPIview("MYMPD_API_DATABASE_ALBUM_DETAIL", {
        "albumid": app.current.filter,
        "sort": app.current.sort.tag,
        "sortdesc": app.current.sort.desc,
        "fields": settings.viewBrowseDatabaseAlbumDetailFetch.fields
    }, parseAlbumDetails, true);
}

/**
 * Initializes the browse database elements
 * @returns {void}
 */
function initViewBrowseDatabase() {
    initSearchSimple('BrowseDatabaseTag');

    elGetById('BrowseDatabaseTagListSortDesc').addEventListener('click', function(event) {
        event.stopPropagation();
        event.preventDefault();
        app.current.sort.desc = app.current.sort.desc === true ? false : true;
        appGoto({...app.current, offset: 0});
    }, false);

    initSortBtns('BrowseDatabaseAlbumList');
    initSearchExpression('BrowseDatabaseAlbumList');

    setView('BrowseDatabaseAlbumList');
    setView('BrowseDatabaseAlbumDetail');
    setView('BrowseDatabaseTagList');
}

/**
 * Click event handler for database tag list
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewBrowseDatabaseTagListListClickHandler(event, target) {
    event.preventDefault();
    event.stopPropagation();
    app.current.search = '';
    const tag = getData(target, 'tag');
    if (settings.webuiSettings.clickBrowseTag === 'song' ||
        settings.tagListAlbum.includes(tag) === false)
    {
        elGetById('SearchSearchStr').value = '';
        const value = findData(event.target, 'name', 5);
        gotoSearch(tag, value);
    }
    else {
        elGetById('BrowseDatabaseTagSearchStr').value = '';
        // clear album search input
        elGetById('BrowseDatabaseAlbumListSearchStr').value = '';
        gotoBrowse(event);
    }
}

/**
 * Click event handler for database album list
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewBrowseDatabaseAlbumListListClickHandler(event, target) {
    appGoto({view: 'BrowseDatabaseAlbumDetail',
            offset: 0, filter: getData(target, 'AlbumId')});
}

/**
 * Click event handler for database album detail song list
 * @param {MouseEvent} event click event
 * @param {HTMLElement} target calculated target
 * @returns {void}
 */
function viewBrowseDatabaseAlbumDetailListClickHandler(event, target) {
    clickSong(getData(target, 'uri'), event);
}

/**
 * Parses the MYMPD_API_DATABASE_ALBUM_LIST response
 * @param {object} obj jsonrpc response object
 * @returns {void}
 */
function parseDatabaseAlbumList(obj) {
    const cardContainer = elGetById('BrowseDatabaseAlbumListList');
    if (checkResult(obj, cardContainer, undefined) === false) {
        return;
    }
    if (settings['view' + app.current.view].mode === 'table') {
        const tfoot = cardContainer.querySelector('tfoot');
        elClear(tfoot);
        updateTable(obj, app.current.view, function(row, data) {
            parseDatabaseAlbumListUpdate(row, data);
        });
        addTblFooter(tfoot,
            elCreateTextTnNr('span', {}, 'Num entries', obj.result.totalEntities)
        );
        return;
    }
    if (settings['view' + app.current.view].mode === 'grid') {
        updateGrid(obj, app.current.view, function(card, data) {
            parseDatabaseAlbumListUpdate(card, data);
        });
        return;
    }
    updateList(obj, app.current.view, function(card, data) {
        parseDatabaseAlbumListUpdate(card, data);
    });
}

/**
 * Callback function for row or card
 * @param {HTMLElement} card Row or card
 * @param {object} data Data object
 * @returns {void}
 */
function parseDatabaseAlbumListUpdate(card, data) {
    setData(card, 'uri', data.FirstSongUri.replace(/\/[^/]+$/, ''));
    setData(card, 'type', 'album');
    setData(card, 'name', data.Album);
    setData(card, 'Album', data.Album);
    setData(card, tagAlbumArtist, data[tagAlbumArtist]);
    setData(card, 'AlbumId', data.AlbumId);
    card.setAttribute('title', tn('Show album'));
}

/**
 * Parsed the MYMPD_API_DATABASE_TAG_LIST response
 * @param {object} obj jsonrpc response object
 * @returns {void}
 */
 function parseDatabaseTagList(obj) {
    const cardContainer = elGetById('BrowseDatabaseTagListList');
    if (checkResult(obj, cardContainer, undefined) === false) {
        return;
    }
    elGetById('BrowseDatabaseTagListTitle').textContent = tn(obj.result.tag);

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
            elCreateTextTnNr('span', {}, 'Num entries', obj.result.totalEntities)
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

/**
 * Shows the edit sticker modal for the current album
 * @param {Event} event triggering click event
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function showAlbumSticker(event) {
    event.preventDefault();
    const uri = getDataId('viewDatabaseAlbumDetailCover', 'AlbumId');
    showStickerModal(uri, 'mympd_album');
}

/**
 * Parses the MYMPD_API_DATABASE_ALBUM_DETAIL response
 * @param {object} obj jsonrpc response object
 * @returns {void}
 */
function parseAlbumDetails(obj) {
    const table = elGetById('BrowseDatabaseAlbumDetailList');
    const tfoot = table.querySelector('tfoot');
    const colspan = settings.viewBrowseDatabaseAlbumDetail.fields.length;
    const infoEl = elGetById('viewDatabaseAlbumDetailInfoTags');
    const coverEl = elGetById('viewDatabaseAlbumDetailCover');

    elClear(infoEl);
    elClearId('AlbumDetailScriptOutput');

    if (obj.error) {
        infoEl.appendChild(errorMsgEl(obj, 0, 'grid'));
        elCreateText('h1', {}, tn('Error'));
        coverEl.style.backgroundImage = getCssImageUri('/assets/coverimage-notavailable.svg');
        setData(coverEl, 'images', []);
        setData(coverEl, 'embeddedImageCount', 0);
        setData(coverEl, 'uri', '');
        setData(coverEl, 'AlbumId', '');
        // Handle song list
        checkResultId(obj, 'BrowseDatabaseAlbumDetailList', 'table');
        return;
    }

    if (obj.result.data.length === 0) {
        coverEl.style.backgroundImage = getCssImageUri('/assets/coverimage-notavailable.svg');
        setData(coverEl, 'images', []);
        setData(coverEl, 'embeddedImageCount', 0);
        setData(coverEl, 'uri', '');
        setData(coverEl, 'AlbumId', obj.result.AlbumId);
    }
    else {
        coverEl.style.backgroundImage = getCssImageUri('/albumart?offset=0&uri=' + myEncodeURIComponent(obj.result.data[0].uri));
        setData(coverEl, 'images', obj.result.images);
        setData(coverEl, 'embeddedImageCount', obj.result.embeddedImageCount);
        setData(coverEl, 'uri', obj.result.data[0].uri);
        setData(coverEl, 'AlbumId', obj.result.AlbumId);
    }

    if (features.featStickers === true) {
        const feedbackGrp = elGetById('BrowseDatabaseAlbumDetailFeedback').firstElementChild;
        setData(feedbackGrp, 'uri', obj.result.AlbumId);
        setFeedback(feedbackGrp, obj.result.like, obj.result.rating);
    }

    infoEl.appendChild(
        elCreateText('h1', {}, obj.result.Album)
    );
    for (const col of settings.viewBrowseDatabaseAlbumDetailInfo.fields) {
        infoEl.appendChild(
            elCreateNodes('div', {"class": ["xl:col-6"]}, [
                elCreateTextTn('small', {}, col),
                elCreateNode('p', {},
                    printValue(col, obj.result[col])
                )
            ])
        );
    }

    if (obj.result.bookletPath !== '') {
        infoEl.appendChild(
            elCreateNodes('div', {"class": ["xl:col-6"]}, [
                elCreateIcon('span', {"class": ["myMPDicon", "me-3"]}, 'file-text'),
                elCreateTextTn('a', {"target": "_blank", "href": subdir + myEncodeURI(obj.result.bookletPath)}, 'Download booklet')
            ])
        );
    }

    if (obj.result.infoTxtPath !== '') {
        const infoTxtEl = elCreateNodes('div', {"class": ["xl:col-6"]}, [
            elCreateIcon('span', {"class": ["myMPDicon", "me-3"]}, 'file-text'),
            elCreateTextTn('span', {"class": ["myMPDclickable"]}, 'Album info')
        ]);
        setData(infoTxtEl, 'uri', obj.result.infoTxtPath);
        infoTxtEl.addEventListener('click', function(event) {
            showInfoTxt(event.target);
        }, false);
        infoEl.appendChild(infoTxtEl);
    }

    const mbField = addMusicbrainzFields(obj.result, false);
    if (mbField !== null) {
        infoEl.appendChild(mbField);
    }

    if (obj.result.lastPlayedSong.uri !== '' &&
        obj.result.lastPlayedSong.pos < obj.result.totalEntities - 1)
    {
        const resumeBtn = pEl.resumeBtn.cloneNode(true);
        resumeBtn.classList.add('ms-5');
        setData(resumeBtn, 'pos', obj.result.lastPlayedSong.pos);
        MympdBootstrap.Menu.getOrCreateInstance(resumeBtn.firstElementChild);
        resumeBtn.lastElementChild.firstElementChild.addEventListener('click', function(event) {
            clickResumeAlbum(event);
        }, false);
        infoEl.appendChild(
            elCreateNodes('div', {"class": ["xl:col-6"]}, [
                elCreateTextTn('small', {}, 'Last played'),
                elCreateNodes('p', {}, [
                    document.createTextNode(obj.result.lastPlayedSong.title),
                    resumeBtn
                ])
            ])
        );
    }

    if (checkResultId(obj, 'BrowseDatabaseAlbumDetailList', 'table') === false) {
        return;
    }

    const rowTitle = tn(settingsWebuiFields.clickSong.validValues[settings.webuiSettings.clickSong]);
    updateTable(obj, 'BrowseDatabaseAlbumDetail', function(row, data) {
        setData(row, 'type', 'song');
        setData(row, 'name', data.Title);
        setData(row, 'uri', data.uri);
        row.setAttribute('title', rowTitle);
    });

    elReplaceChild(tfoot,
        elCreateNode('tr', {"class": ["myMPDnotClickable"]},
            elCreateNode('td', {"colspan": colspan + 1},
                elCreateNodes('small', {}, [
                    elCreateTextTnNr('span', {}, 'Num songs', obj.result.returnedEntities),
                    elCreateText('span', {}, smallSpace + nDash + smallSpace + fmtDuration(obj.result.Duration))
                ])
            )
        )
    );

    // Handle widget for album detail view
    if (settings.webuiSettings.scriptWidgetAlbumDetail === '') {
        elHideId('AlbumDetailScriptOutput');
    }
    else {
        elShowId('AlbumDetailScriptOutput');
        updateScriptWidget(document.querySelector('#AlbumDetailScriptOutput'), {
            'script': settings.webuiSettings.scriptWidgetAlbumDetail,
            'arguments': {
                'AlbumId': obj.result.AlbumId,
                'Album': obj.result.Album,
                'AlbumArtist': obj.result[tagAlbumArtist],
                'MUSICBRAINZ_RELEASEGROUPID': obj.result.MUSICBRAINZ_RELEASEGROUPID,
                'MUSICBRAINZ_ALBUMID': obj.result.MUSICBRAINZ_ALBUMID
            }
        });
    }
}

/**
 * Go's to the last browse database grid view
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function backToAlbumGrid() {
    appGoto({view: 'BrowseDatabaseAlbumList'});
}

/**
 * Wrapper for add buttons in the album detail view
 * @param {string} action action to perform
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function currentAlbumAdd(action) {
    switch(action) {
        case 'appendQueue':
            appendQueue('album', [app.current.filter]);
            break;
        case 'appendPlayQueue':
            appendPlayQueue('album', [app.current.filter]);
            break;
        case 'insertAfterCurrentQueue':
            insertAfterCurrentQueue('album', [app.current.filter]);
            break;
        case 'replaceQueue':
            replaceQueue('album', [app.current.filter]);
            break;
        case 'replacePlayQueue':
            replacePlayQueue('album', [app.current.filter]);
            break;
        case 'addPlaylist':
            showAddToPlaylist('album', [app.current.filter]);
            break;
        case 'addAlbumToHome': {
            const name = document.querySelector('#viewDatabaseAlbumDetailInfoTags > h1').textContent;
            const images = getDataId('viewDatabaseAlbumDetailCover', 'images');
            addAlbumToHome(app.current.filter, name, (images.length > 0 ? images[0]: ''));
            break;
        }
        default:
            logError('Invalid action: ' + action);
    }
}
