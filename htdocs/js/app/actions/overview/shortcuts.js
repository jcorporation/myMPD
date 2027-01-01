"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module overview_shortcuts_js */

/**
 * Adds a link to the current view to an overview page
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addViewShortcut() {
    const route = {
        view: app.current.view,
        profile: app.current.profile,
        offset: app.current.offset,
        limit: app.current.limit,
        filter: app.current.filter,
        sort: app.current.sort,
        tag: app.current.tag,
        search: app.current.search
    };
    _addOverviewShortcut('appGoto', '', 'eye', '', [JSON.stringify(route)]);
}

/**
 * Adds a modal shortcut to an overview page
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addModalShortcut() {
    _addOverviewShortcut('openModal', '', 'window', '', []);
}

/**
 * Adds an external link shortcut to an overview page
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addExternalLinkShortcut() {
    _addOverviewShortcut('openExternalLink', '', '', '', ['', 'true']);
}

/**
 * Adds a script shortcut to an overview page
 * @param {string} name name for the overview shortcut
 * @param {object} script script object
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addScriptShortcut(name, script) {
    const options = [script.script, script.arguments.join(',')];
    _addOverviewShortcut('execScriptFromOptions', name, 'code-slash', '', options);
}

/**
 * Adds a playlist shortcut to an overview page
 * @param {string} uri uri of the playlist
 * @param {string} type one of plist, smartpls
 * @param {string} name name for the overview shortcut
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addPlaylistShortcut(uri, type, name) {
    _addOverviewShortcut('replaceQueue', name, 'list', '', [type, uri]);
}

/**
 * Adds a webradio favorite shortcut to an overview page
 * @param {string} uri uri of the webradio favorite
 * @param {string} type must be webradio
 * @param {string} name name for the overview shortcut
 * @param {string} image image for the overview shortcut
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addRadioFavoriteShortcut(uri, type, name, image) {
    _addOverviewShortcut('replaceQueue', name, '', image, [type, uri]);
}

/**
 * Adds a webradioDB shortcut to an overview page
 * @param {string} uri uri of the stream
 * @param {string} type must be stream
 * @param {string} name name for the overview shortcut
 * @param {string} image image for the overview shortcut
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addWebradioDbShortcut(uri, type, name, image) {
    _addOverviewShortcut('replaceQueue', name, '', image, [type, uri]);
}

/**
 * Adds a directory shortcut to an overview page
 * @param {string|undefined} uri directory uri
 * @param {string|undefined} name name for the overview shortcut
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addDirectoryShortcut(uri, name) {
    if(uri === undefined) {
        uri = app.current.filter;
        name = basename(app.current.filter, false);
    }
    _addOverviewShortcut('replaceQueue', name, 'folder2-open', '', ['dir', uri]);
}

/**
 * Adds the current directory search as a shortcut to an overview page
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addDirectorySearchShortcut() {
    if (app.current.search === '') {
        // Search is empty, add a dir to home screen
        return addDirectoryShortcut(undefined, undefined);
    }
    // Add a saved search to home screen
    const expression = createBaseSearchExpression(app.current.filter, app.current.search);
    const name = basename(app.current.filter, false) + ' (' + app.current.search + ')';
    _addOverviewShortcut('replaceQueue', name, 'search', '', ['search', expression]);
}

/**
 * Adds a song or stream shortcut to an overview page
 * @param {string} uri song or stream uri
 * @param {string} type one of song, stream
 * @param {string} name name for the overview shortcut
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addSongShortcut(uri, type, name) {
    const icon = type === 'song'
        ? 'music-note'
        : 'broadcast';
    _addOverviewShortcut('replaceQueue', name, icon, '', [type, uri]);
}

/**
 * Adds the current search as a shortcut to an overview page
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addSearchShortcut() {
    _addOverviewShortcut('replaceQueue', tn('Current search'), 'search', '', ['search', app.current.search, app.current.sort.tag, app.current.sort.desc]);
}

/**
 * Adds an album shortcut to an overview page
 * @param {string} albumId the albumid
 * @param {string} name name for the overview shortcut
 * @param {string} image image for the overview shortcut
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addAlbumShortcut(albumId, name, image) {
    if (image === '') {
        _addOverviewShortcut('replaceQueue', name, 'disc', '', ['album', albumId]);
    }
    else {
        _addOverviewShortcut('replaceQueue', name, '', image, ['album', albumId]);
    }
}

/**
 * Adds a stream shortcut to an overview page
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addStreamShortcut() {
    const action = getRadioBoxValueId('modalPlaylistAddToPos') + 'Queue';
    const uri = elGetById('modalPlaylistAddToUrisInput').value;
    _addOverviewShortcut(action, '', 'broadcast', '', ['stream', uri]);
}

/**
 * Duplicates an overview shortcut
 * @param {number} pos overview shortcut position
 * @param {string} [pageId] overview page containing the item
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function duplicateOverviewShortcut(pos, pageId) {
    pageId ??= /** @type {Window & {getCurrentOverviewPageId: () => string}} */ (/** @type {unknown} */ (window)).getCurrentOverviewPageId();
    _editOverviewShortcut(pos, false, "Duplicate overview shortcut", pageId);
}

/**
 * Opens the overview shortcut editor
 * @param {number} pos overview shortcut position
 * @param {string} [pageId] overview page containing the item
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function editOverviewShortcut(pos, pageId) {
    pageId ??= /** @type {Window & {getCurrentOverviewPageId: () => string}} */ (/** @type {unknown} */ (window)).getCurrentOverviewPageId();
    _editOverviewShortcut(pos, true, "Edit overview shortcut", pageId);
}

/**
 * Deletes an overview item
 * @param {number} pos overview shortcut position
 * @param {string} [pageId] overview page containing the item
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function deleteOverviewItem(pos, pageId) {
    pageId ??= /** @type {Window & {getCurrentOverviewPageId: () => string}} */ (/** @type {unknown} */ (window)).getCurrentOverviewPageId();
    sendAPI("MYMPD_API_OVERVIEW_ITEM_RM", {"pageId": pageId, "pos": pos}, null, false);
}

/**
 * Executes the overview shortcut action
 * @param {number} pos overview item position
 * @param {string} [pageId] overview page id
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function executeOverviewShortcut(pos, pageId) {
    pageId ??= getCurrentOverviewPageId();
    const page = overviewPages.get(pageId);
    const item = elGetById(page.listId).children[pos];
    if (item === undefined) {
        return;
    }
    parseCmd(null, getData(item.firstChild, 'href'));
}

/**
 * Refreshes the overview widget
 * @param {number} pos overview shortcut position
 * @param {string} [pageId] overview page containing the widget
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function refreshOverviewWidgetAtPosition(pos, pageId) {
    pageId ??= getCurrentOverviewPageId();
    if (pageId !== app.current.view) {
        return;
    }
    const page = overviewPages.get(pageId);
    const item = elGetById(page.listId).children[pos];
    if (item === undefined) {
        return;
    }
    refreshOverviewWidget(item.firstChild);
}

/**
 * Opens the external link
 * @param {string} link Uri to open
 * @param {Array} options newWindow
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function openExternalLink(link, options) {
    if (options[0] === false) {
        window.location.href = link;
    }
    else {
        window.open(link);
    }
}

/**
 * Navigation handler for overview shortcuts
 * @param {string} type one of dir, search, album, plist, smartpls
 * @param {Array} options type = search: search expression, sort, sortdec
 *                        type = album: albumId,
 *                        else uri of directory or playlist
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function overviewShortcutGoto(type, options) {
    switch(type) {
        case 'dir':
            gotoFilesystem(options[0], type);
            break;
        case 'search':
            elGetById('LibrarySearchSearchStr').value = '';
            appGoto({view: 'LibrarySearch', offset: 0, filter: 'any',
                            sort: {'tag': options[1], 'desc': options[2]}, tag: '', search: options[0]});
            break;
        case 'album':
            //uri = AlbumId
            gotoAlbum(options[0]);
            break;
        case 'plist':
        case 'smartpls':
            gotoPlaylist(options[0]);
            break;
        default:
            logError('Invalid type: ' + type);
    }
}
