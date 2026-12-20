"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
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
 * Returns view settings that are edited and saved as one profile.
 * @param {string} viewName route view ID
 * @returns {Array<string>} setting view IDs
 */
function getViewProfileTargets(viewName) {
    return viewName === 'BrowseDatabaseAlbumDetail'
        ? ['BrowseDatabaseAlbumDetailInfo', viewName]
        : [viewName];
}

/**
 * Copies a view settings object for use as a profile draft.
 * @param {object} config view settings
 * @returns {object} copied settings
 */
function cloneViewSettings(config) {
    return {
        ...config,
        fields: config.fields.slice(),
        ...(config.sort === undefined ? {} : {sort: {...config.sort}})
    };
}

/**
 * Loads the settings draft for a profile without applying it to the current view.
 * @param {string} viewName route view ID
 * @param {string} profileName selected profile name
 * @returns {object} draft settings keyed by settings view ID
 */
function createViewProfileDraft(viewName, profileName) {
    const owner = 'view' + viewName;
    const name = profileName === '' ? 'Default' : profileName;
    const profile = settings.viewProfiles.find(item => item.view === owner && item.name === name);
    const draft = {};
    for (const target of getViewProfileTargets(viewName)) {
        const key = 'view' + target;
        const defaults = settings.viewDefaults[key];
        const stored = profile?.settings?.[key];
        draft[key] = {
            ...cloneViewSettings(defaults),
            ...(stored ?? {}),
            fields: stored?.fields?.slice() ?? defaults.fields.slice()
        };
        if (target === viewName) {
            draft[key].sort = stored?.sort?.tag
                ? {...stored.sort}
                : {...app.defaultViews[viewName].sort};
        }
    }
    return draft;
}

/**
 * Collects view settings from the drawer editor.
 * @param {string} viewName route view ID
 * @returns {object} profile settings object
 */
function collectViewProfileSettings(viewName) {
    const profileSettings = {};
    for (const target of getViewProfileTargets(viewName)) {
        const key = 'view' + target;
        const config = cloneViewSettings(app.viewProfileDraft[key]);
        config.fields = Array.from(elGetById(target + 'FieldsSelect').querySelectorAll('.myMPDfieldsEnabled > li'), field =>
            field.getAttribute('data-field')
        );
        if (target === viewName) {
            const mode = elGetById('viewSettingsMode');
            if (mode !== null) {
                config.mode = getBtnGroupValueId('viewSettingsMode');
            }
            if (viewName === 'BrowseDatabaseAlbumDetail') {
                config.sort = {
                    tag: elGetById('viewSettingsSort').value,
                    desc: getBtnChkValueId('viewSettingsSortDesc')
                };
            }
        }
        profileSettings[key] = config;
    }
    return profileSettings;
}

/**
 * Saves view settings or a named profile, then applies it.
 * @param {string} viewName route view ID
 * @param {string} [profileName] profile name, or empty for the reserved default profile
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function saveView(viewName, profileName) {
    const settingsByView = collectViewProfileSettings(viewName);
    const applySavedView = function() {
        getSettings(function(obj) {
            if (parseSettings(obj) === true) {
                const route = {
                    ...app.current,
                    profile: profileName === 'Default' ? '' : profileName ?? ''
                };
                if (viewName === 'BrowseDatabaseAlbumDetail') {
                    route.sort = settingsByView['view' + viewName].sort;
                }
                appGoto(route);
                MympdBootstrap.Drawer.getOrCreateInstance(elGetById('offcanvasContext')).hide();
            }
        });
    };
    sendAPI('MYMPD_API_VIEW_SAVE', {
        "view": 'view' + viewName,
        "name": profileName === undefined || profileName === '' ? 'Default' : profileName,
        "settings": settingsByView
    }, applySavedView, true);
}

/**
 * Filters the selected fields by available fields
 * @param {string} tableName the table name
 * @returns {void}
 */
function filterFields(tableName) {
    //set available tags
    const fields = setFields(tableName);
    //column name
    const set = "view" + tableName;
    settings[set].fields = settings[set].fields.filter(function(value) {
        return fields.includes(value);
    });
}

/**
 * Creates the list element for fields
 * @param {string} field field name
 * @returns {HTMLElement} li element
 */
function createFieldItem(field) {
    return elCreateNodes('li', {"class": ["list-group-item", "myMPDclickable"], "draggable": "true", "data-field": field}, [
        document.createTextNode(tn(field)),
        elCreateNodes('div', {'class': ["btn-group", "float-end", "myMPDfieldsEnabledBtns"]}, [
            elCreateText('button', {"class": ["btn-solid", "btn-sm", "myMPDmi", "myMPDmiSm", "pt-0", "pb-0"], 'data-action':'remove', 'title': tn('Remove')}, 'close'),
            elCreateText('button', {"class": ["btn-solid", "btn-sm", "myMPDmi", "myMPDmiSm", "pt-0", "pb-0"], 'data-action':'up', 'title': tn('Move up')}, 'arrow_upward'),
            elCreateText('button', {"class": ["btn-solid", "btn-sm", "myMPDmi", "myMPDmiSm", "pt-0", "pb-0"], 'data-action':'down', 'title': tn('Move down')}, 'arrow_downward'),
        ]),
        elCreateNodes('div', {'class': ["btn-group", "float-end", "myMPDfieldsAvailableBtns"]}, [
            elCreateText('button', {"class": ["btn-solid", "btn-sm", "myMPDmi", "myMPDmiSm", "pt-0", "pb-0"], 'data-action':'add', 'title': tn('Add')}, 'add')
        ])
    ]);
}

/**
 * Handles click events for fields
 * @param {Event} event click event
 * @returns {void}
 */
function fieldClick(event) {
    event.stopPropagation();
    event.preventDefault();
    const target = event.target;
    const ul = target.closest('ul');
    const li = target.closest('li');
    if (target.nodeName === 'LI') {
        if (ul.classList.contains("myMPDfieldsEnabled")) {
            ul.parentNode.querySelectorAll('ul')[1].appendChild(li);
        }
        else {
            ul.parentNode.querySelector('ul').appendChild(li);
        }
    }
    else if (target.nodeName === 'BUTTON') {
        const action = target.getAttribute('data-action');
        switch(action) {
            case 'remove':
                ul.parentNode.querySelectorAll('ul')[1].appendChild(li);
                break;
            case 'add':
                ul.parentNode.querySelector('ul').appendChild(li);
                break;
            case 'up':
                ul.insertBefore(li, li.previousSibling);
                break;
            case 'down':
                li.nextSibling.after(li);
                break;
            //No Default
        }
    }
}

/**
 * Creates the view settings offcanvas body
 * @param {string} tableName table name
 * @param {HTMLElement} menu element to populate
 * @param {object} config view settings
 * @returns {void}
 */
function setViewOptions(tableName, menu, config = settings['view' + tableName]) {
    menu.appendChild(
        elCreateTextTn('h6', {"class": ["menu-header"]}, 'Selected')
    );
    const enabledList = elCreateEmpty('ul', {"class": ["list-group", "myMPDfieldsEnabled"]});
    for (const field of config.fields) {
        enabledList.appendChild(
            createFieldItem(field)
        );
    }
    menu.appendChild(enabledList);
    enabledList.addEventListener('click', function(event) {
        fieldClick(event);
    }, false);
    dragAndDropFieldList(enabledList);
    menu.appendChild(
        elCreateTextTn('h6', {"class": ["menu-header", "mt-3"]}, 'Available')
    );
    const allFields = setFields(tableName);
    const availableList = elCreateEmpty('ul', {"class": ["list-group", "myMPDfieldsAvailable"]});
    for (const field of allFields) {
        if (config.fields.includes(field) === true) {
            continue;
        }
        availableList.appendChild(
            createFieldItem(field)
        );
    }
    menu.appendChild(availableList);
    availableList.addEventListener('click', function(event) {
        fieldClick(event);
    }, false);
    dragFieldList(availableList);
}

/**
 * Initializes a list-group for drag of list-items
 * @param {object} list list to enable drag and drop
 * @returns {void}
 */
function dragFieldList(list) {
    list.addEventListener('dragstart', function(event) {
        const target = event.target.nodeName === 'LI'
            ? event.target
            : event.target.closest('li');
        if (target.nodeName === 'LI') {
            target.classList.add("myMPDopacity05");
            event.dataTransfer.setDragImage(target, 0, 0);
            event.dataTransfer.effectAllowed = 'move';
            dragEl = target;
        }
    }, false);
}

/**
 * Initializes a list-group for drag and drop of list-items
 * @param {object} list list to enable drag and drop
 * @returns {void}
 */
function dragAndDropFieldList(list) {
    dragFieldList(list);

    list.addEventListener('dragenter', function(event) {
        if (event.target.closest('form') !== dragEl.closest('form')) {
            return;
        }
        const target = event.target.nodeName === 'LI'
            ? event.target
            : event.target.closest('li');
        if (dragEl !== undefined &&
            dragEl.nodeName === target.nodeName)
        {
            target.classList.add("myMPDdragover");
        }
    }, false);

    list.addEventListener('dragleave', function(event) {
        if (event.target.closest('form') !== dragEl.closest('form')) {
            return;
        }
        const target = event.target.nodeName === 'LI'
            ? event.target
            : event.target.closest('li');
        if (dragEl !== undefined &&
            dragEl.nodeName === target.nodeName)
        {
            target.classList.remove("myMPDdragover");
        }
    }, false);

    list.addEventListener('dragover', function(event) {
        if (event.target.closest('form') !== dragEl.closest('form')) {
            event.dataTransfer.dropEffect = 'none';
            return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, false);

    list.addEventListener('drop', function(event) {
        event.stopPropagation();
        event.preventDefault();
        if (event.target.closest('form') !== dragEl.closest('form')) {
            return;
        }
        if (dragEl === undefined ||
            dragEl.nodeName !== 'LI')
        {
            return;
        }
        const target = event.target.nodeName === 'LI'
            ? event.target
            : event.target.closest('li');
        target.classList.remove("myMPDdragover");
        const newField = getData(target, 'field');
        const oldField = getData(dragEl, 'field');
        if (oldField === newField) {
            return;
        }
        target.parentNode.insertBefore(dragEl, target);
    }, false);

    list.addEventListener('dragend', function() {
        dragEl.classList.remove("myMPDopacity05");
        dragEl = undefined;
    }, false);
}

/**
 * Sets the available fields
 * @param {string} tableName table name
 * @returns {object} array of available columns
 */
function setFields(tableName) {
    switch(tableName) {
        case 'BrowsePlaylistList': {
            const tags = ["Type", "Name", "Last-Modified", "Thumbnail"];
            setFieldsStickers(tags, stickerListAll);
            return tags;
        }
        case 'BrowseRadioFavorites':
        case 'BrowseRadioWebradiodb':
            return webradioFields.concat([
                "Name",
                "Thumbnail"
            ]);
        case 'BrowseDatabaseTagList':
            return ["Value", "Thumbnail"];
        case 'BrowseDatabaseAlbumList':
        case 'QueueJukeboxAlbum': {
            const tags = settings.tagListAlbum.slice();
            if (tableName === 'QueueJukeboxAlbum') {
                tags.push('Pos');
            }
            tags.push('Thumbnail');
            if (settings.albumMode === 'adv') {
                tags.push(...albumFields);
                if (features.featDbAdded === true) {
                    tags.push('Added');
                }
            }
            setFieldsStickers(tags, stickerListAll);
            return tags.filter(function(value) {
                return value !== 'Disc';
            });
        }
        case 'BrowseDatabaseAlbumDetailInfo': {
            if (settings.albumMode === 'adv') {
                const tags = settings.tagListAlbum.slice();
                tags.push(...albumFields);
                if (features.featDbAdded === true) {
                    tags.push('Added');
                }
                setFieldsStickers(tags, stickerListAll);
                return tags.filter(function(value) {
                    return value !== 'Disc' &&
                        value !== 'Album';
                });
            }
            else {
                const tags = settings.tagListAlbum.slice();
                setFieldsStickers(tags, stickerListAll);
                return tags;
            }
        }
        // No Default
    }

    const tags = settings.tagList.slice();
    if (features.featTags === false) {
        tags.push('Title');
    }
    tags.push('Duration', 'Last-Modified', 'Filetype');
    if (tableName !== 'Playback') {
        tags.push('Thumbnail');
    }
    if (features.featDbAdded === true) {
        tags.push('Added');
    }

    switch(tableName) {
        case 'QueueCurrent':
            tags.push('AudioFormat', 'Priority');
            //fall through
        case 'BrowsePlaylistDetail':
        case 'QueueJukeboxSong':
            tags.push('Pos');
            break;
        case 'BrowseFilesystem':
            tags.push('Type', 'Filename');
            break;
        case 'Playback':
            tags.push('AudioFormat');
            if (features.featLyrics === true) {
                tags.push('Lyrics');
            }
            break;
        case 'QueueLastPlayed':
            tags.push('Pos', 'LastPlayed');
            break;
        // No Default
    }
    //sort tags
    tags.sort();
    //append stickers
    setFieldsStickers(tags, stickerListSongs);
    return tags;
}

/**
 * Adds the sticker names to the fields array for songs
 * @param {Array} tags fields array to populate
 * @param {Array} stickers stickers array to add
 * @returns {void}
 */
function setFieldsStickers(tags, stickers) {
    if (features.featStickers === false) {
        return;
    }
    for (const sticker of stickers) {
        if (sticker === 'like' && features.featLike === false) {
            continue;
        }
        if (sticker === 'rating' && features.featRating === false) {
            continue;
        }
        tags.push(sticker);
    }
    if (features.featStickerAdv === true) {
        tags.push('userDefinedSticker');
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
                        refreshLink.textContent = 'refresh';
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
                    el.classList.add("myMPDexternal", "fg-success");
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
