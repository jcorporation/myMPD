"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewLibraryOverview_js */

/**
 * Loads the library overview data.
 * @returns {void}
 */
function handleLibraryOverview() {
    renderLibraryOverviewTags();
    refreshLibraryOverviewAlbums();
    refreshLibraryOverviewRandomAlbums();
    refreshLibraryOverviewPlaylists();
}

/**
 * Renders links for all configured browse tags.
 * @returns {void}
 */
function renderLibraryOverviewTags() {
    const container = elGetById('LibraryOverviewTags');
    elClear(container);
    for (const tag of settings.tagListBrowse) {
        if (tag === 'Album') {
            continue;
        }
        const item = elCreateEmpty('li', {"class": ["list-group-item", "list-group-item-action", "p-0"]});
        item.appendChild(elCreateTextTn('a', {
            "class": ["d-block", "px-4", "py-3", "text-decoration-none"],
            "href": "#",
            "data-tag": tag
        }, tag));
        container.appendChild(item);
    }
}

/**
 * Loads the recently added albums preview.
 * @returns {void}
 */
function refreshLibraryOverviewAlbums() {
    const sort = features.featAdvAlbum === true
        ? features.featDbAdded === true ? 'Added' : 'Last-Modified'
        : 'Album';
    elGetById('LibraryOverviewAlbumsTitle').textContent = sort === 'Added'
        ? tn('Last added albums')
        : tn('Albums');
    sendAPIview('MYMPD_API_DATABASE_ALBUM_LIST', {
        "offset": 0,
        "limit": 4,
        "expression": "",
        "sort": sort,
        "sortdesc": true,
        "fields": ['Album', tagAlbumArtist, 'AlbumId', 'FirstSongUri']
    }, function(obj) {
        renderLibraryOverviewAlbumList(obj.result?.data, 'LibraryOverviewAlbums', true);
    }, false);
}

/**
 * Loads a random albums preview.
 * @returns {void}
 */
function refreshLibraryOverviewRandomAlbums() {
    sendAPIview('MYMPD_API_DATABASE_LIST_RANDOM', {
        "plist": 'Database',
        "quantity": 4,
        "mode": 2
    }, function(obj) {
        renderLibraryOverviewAlbumList(obj.result?.data, 'LibraryOverviewRandomAlbums', true);
    }, false);
}

/**
 * Renders an album preview.
 * @param {Array<object> | undefined} albums album data
 * @param {string} listId destination list element id
 * @param {boolean} showCover whether to show album covers
 * @returns {void}
 */
function renderLibraryOverviewAlbumList(albums, listId, showCover) {
    const list = elGetById(listId);
    elClear(list);
    if (Array.isArray(albums) === false) {
        return;
    }
    if (albums.length === 0) {
        list.appendChild(
            elCreateTextTn('li', {"class": ["list-group-item", "list-group-item-action", "px-4", "text-body-secondary"]}, 'Empty list')
        );
        return;
    }

    for (const album of albums) {
        const item = elCreateEmpty('li', {"class": ["list-group-item", "list-group-item-action", "p-0"]});
        const link = elCreateEmpty('a', {
            "class": showCover === true
                ? ["d-flex", "align-items-center", "gap-4", "text-decoration-none", "px-4", "py-3"]
                : ["d-block", "text-decoration-none", "px-4", "py-3"],
            "href": "#",
            "data-album-id": album.AlbumId
        });
        if (showCover === true) {
            const albumUri = myEncodeURIComponent(album.FirstSongUri || album.uri);
            const cover = elCreateEmpty('div', {"class": ["myMPDalbumCover", "flex-shrink-0"]});
            cover.style.width = '3rem';
            cover.style.height = '3rem';
            cover.style.paddingBottom = '0';
            cover.style.backgroundImage = getCssImageUri('/albumart?offset=0&uri=' + albumUri);
            link.appendChild(cover);
        }
        const details = elCreateEmpty('span', {"class": ["text-break"]});
        details.appendChild(elCreateText('span', {"class": ["d-block"]}, album.Album || ''));
        const artist = joinArray(album[tagAlbumArtist]);
        if (artist !== '') {
            details.appendChild(elCreateText('small', {"class": ["d-block", "text-body-secondary"]}, artist));
        }
        link.appendChild(details);
        item.appendChild(link);
        list.appendChild(item);
    }
}

/**
 * Loads the recently updated playlists preview.
 * @returns {void}
 */
function refreshLibraryOverviewPlaylists() {
    if (features.featPlaylists !== true) {
        return;
    }
    sendAPIview('MYMPD_API_PLAYLIST_LIST', {
        "offset": 0,
        "limit": 4,
        "searchstr": "",
        "type": 0,
        "sort": 'Last-Modified',
        "sortdesc": true,
        "fields": ['Name', 'uri', 'Type', 'Last-Modified', 'smartplsOnly']
    }, function(obj) {
        renderLibraryOverviewPlaylists(obj.result?.data);
    }, false);
}

/**
 * Renders the recent playlists preview.
 * @param {Array<object>} [playlists] playlist data
 * @returns {void}
 */
function renderLibraryOverviewPlaylists(playlists) {
    const list = elGetById('LibraryOverviewPlaylists');
    elClear(list);
    if (Array.isArray(playlists) === false) {
        return;
    }
    if (playlists.length === 0) {
        list.appendChild(
            elCreateTextTn('li', {"class": ["list-group-item", "px-4", "text-body-secondary"]}, 'Empty list')
        );
        return;
    }

    for (const playlist of playlists) {
        const item = elCreateEmpty('li', {"class": ["list-group-item", "list-group-item-action", "p-0"]});
        const link = elCreateEmpty('a', {
            "class": ["d-block", "text-decoration-none", "px-4", "py-3"],
            "href": "#",
            "data-uri": playlist.uri
        });
        link.appendChild(elCreateText('span', {"class": ["d-block", "text-break"]}, playlist.Name || ''));
        const modified = elCreateText('small', {"class": ["d-block", "text-body-secondary"]}, '');
        modified.appendChild(printValue('Last-Modified', playlist['Last-Modified']));
        link.appendChild(modified);
        item.appendChild(link);
        list.appendChild(item);
    }
}

/**
 * Initializes the library overview interactions.
 * @returns {void}
 */
function initViewLibraryOverview() {
    elGetById('LibraryOverviewTags').addEventListener('click', function(event) {
        if (!(event.target instanceof Element)) {
            return;
        }
        const link = event.target.closest('a[data-tag]');
        if (link === null) {
            return;
        }
        event.preventDefault();
        const tag = getData(link, 'tag');
        appGoto({
            view: 'LibraryDatabaseTagList',
            offset: 0,
            filter: tag,
            sort: {'tag': tag, 'desc': false},
            tag: tag,
            search: ''
        });
    }, false);

    for (const listId of ['LibraryOverviewAlbums', 'LibraryOverviewRandomAlbums']) {
        elGetById(listId).addEventListener('click', handleLibraryOverviewAlbumClick, false);
    }

    elGetById('LibraryOverviewPlaylists').addEventListener('click', function(event) {
        if (!(event.target instanceof Element)) {
            return;
        }
        const link = event.target.closest('a[data-uri]');
        if (link === null) {
            return;
        }
        event.preventDefault();
        clickPlaylist(getData(link, 'uri'), event);
    }, false);
}

/**
 * Navigates to the selected album.
 * @param {MouseEvent} event click event
 * @returns {void}
 */
function handleLibraryOverviewAlbumClick(event) {
    if (!(event.target instanceof Element)) {
        return;
    }
    const link = event.target.closest('a[data-album-id]');
    if (link === null) {
        return;
    }
    event.preventDefault();
    appGoto({view: 'LibraryDatabaseAlbumDetail', offset: 0, filter: getData(link, 'album-id')});
}
