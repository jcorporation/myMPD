"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module overviewWidgetDefinitions_js */

/**
 * Mounts a built-in Library widget and its live notification subscriptions.
 * @param {HTMLElement} card widget card
 * @param {object} item stored widget item
 * @param {object} subscriptions subscription context
 * @returns {void}
 */
function mountLibraryOverviewWidget(card, item, subscriptions) {
    switch(item.type) {
        case 'builtin.library.search': {
            const form = card.querySelector('[data-overview-role="searchForm"]');
            form.addEventListener('submit', function(event) {
                event.preventDefault();
                const query = card.querySelector('[data-overview-role="search"]').value.trim();
                const search = query === ''
                    ? ''
                    : createSearchExpression(document.createElement('div'), 'any', 'contains', query);
                appGoto({"view": "LibrarySearch", "filter": "any", "search": search});
            }, false);
            break;
        }
        case 'builtin.library.recent-albums':
            refreshLibraryOverviewAlbums(card);
            subscriptions.subscribe('update_database', widget => refreshLibraryOverviewAlbums(widget));
            break;
        case 'builtin.library.random-albums':
            refreshLibraryOverviewRandomAlbums(card);
            subscriptions.subscribe('update_database', widget => refreshLibraryOverviewRandomAlbums(widget));
            break;
        case 'builtin.library.playlists':
            refreshLibraryOverviewPlaylists(card);
            subscriptions.subscribe('update_stored_playlist', widget => refreshLibraryOverviewPlaylists(widget));
            break;
        case 'builtin.library.tags':
            renderLibraryOverviewTags(card);
            subscriptions.subscribe('update_database', renderLibraryOverviewTags);
            break;
        // no default
    }
}

/**
 * Refreshes a built-in Library widget.
 * @param {HTMLElement} card widget card
 * @param {object} item stored widget item
 * @returns {void}
 */
function refreshLibraryOverviewWidget(card, item) {
    switch(item.type) {
        case 'builtin.library.recent-albums': return refreshLibraryOverviewAlbums(card);
        case 'builtin.library.random-albums': return refreshLibraryOverviewRandomAlbums(card);
        case 'builtin.library.playlists': return refreshLibraryOverviewPlaylists(card);
        case 'builtin.library.tags': return renderLibraryOverviewTags(card);
        // no default
    }
}

/**
 * Renders links for configured browse tags.
 * @param {HTMLElement} card widget card
 * @returns {void}
 */
function renderLibraryOverviewTags(card) {
    const container = card.querySelector('[data-overview-role="tags"]');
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
    container.onclick = function(event) {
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
            "view": "LibraryDatabaseTagList",
            "offset": 0,
            "filter": tag,
            "sort": {"tag": tag, "desc": false},
            "tag": tag,
            "search": ""
        });
    };
}

/**
 * Loads recently added albums for a widget card.
 * @param {HTMLElement} card widget card
 * @returns {void}
 */
function refreshLibraryOverviewAlbums(card) {
    const sort = features.featAdvAlbum === true
        ? features.featDbAdded === true ? 'Added' : 'Last-Modified'
        : 'Album';
    const title = card.querySelector('[data-href]');
    title.textContent = tn(sort === 'Added' ? 'Last added albums' : 'Albums');
    sendAPI('MYMPD_API_DATABASE_ALBUM_LIST', {
        "offset": 0,
        "limit": 4,
        "expression": "",
        "sort": sort,
        "sortdesc": true,
        "fields": ['Album', tagAlbumArtist, 'AlbumId', 'FirstSongUri']
    }, function(obj) {
        if (card.isConnected) {
            renderLibraryOverviewAlbumList(obj.result?.data, card, true);
        }
    }, false);
}

/**
 * Loads random albums for a widget card.
 * @param {HTMLElement} card widget card
 * @returns {void}
 */
function refreshLibraryOverviewRandomAlbums(card) {
    sendAPI('MYMPD_API_DATABASE_LIST_RANDOM', {
        "plist": 'Database',
        "quantity": 4,
        "mode": 2
    }, function(obj) {
        if (card.isConnected) {
            renderLibraryOverviewAlbumList(obj.result?.data, card, true);
        }
    }, false);
}

/**
 * Renders an album preview into a widget card.
 * @param {Array<object>|undefined} albums album data
 * @param {HTMLElement} card widget card
 * @param {boolean} showCover whether to show album covers
 * @returns {void}
 */
function renderLibraryOverviewAlbumList(albums, card, showCover) {
    const list = card.querySelector('[data-overview-role="albums"]');
    elClear(list);
    if (Array.isArray(albums) === false) {
        return;
    }
    if (albums.length === 0) {
        list.appendChild(elCreateTextTn('li', {"class": ["list-group-item", "list-group-item-action", "px-4", "text-body-secondary"]}, 'Empty list'));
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
    list.onclick = handleLibraryOverviewAlbumClick;
}

/**
 * Loads recently updated playlists for a widget card.
 * @param {HTMLElement} card widget card
 * @returns {void}
 */
function refreshLibraryOverviewPlaylists(card) {
    if (features.featPlaylists !== true) {
        return;
    }
    sendAPI('MYMPD_API_PLAYLIST_LIST', {
        "offset": 0,
        "limit": 4,
        "searchstr": "",
        "type": 0,
        "sort": 'Last-Modified',
        "sortdesc": true,
        "fields": ['Name', 'uri', 'Type', 'Last-Modified', 'smartplsOnly']
    }, function(obj) {
        if (card.isConnected) {
            renderLibraryOverviewPlaylists(obj.result?.data, card);
        }
    }, false);
}

/**
 * Renders recent playlists into a widget card.
 * @param {Array<object>|undefined} playlists playlist data
 * @param {HTMLElement} card widget card
 * @returns {void}
 */
function renderLibraryOverviewPlaylists(playlists, card) {
    const list = card.querySelector('[data-overview-role="playlists"]');
    elClear(list);
    if (Array.isArray(playlists) === false) {
        return;
    }
    if (playlists.length === 0) {
        list.appendChild(elCreateTextTn('li', {"class": ["list-group-item", "px-4", "text-body-secondary"]}, 'Empty list'));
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
    list.onclick = function(event) {
        if (!(event.target instanceof Element)) {
            return;
        }
        const link = event.target.closest('a[data-uri]');
        if (link !== null) {
            event.preventDefault();
            clickPlaylist(getData(link, 'uri'), event);
        }
    };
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
    if (link !== null) {
        event.preventDefault();
        appGoto({"view": "LibraryDatabaseAlbumDetail", "albumid": getData(link, 'album-id')});
    }
}

/**
 * Initializes a Playback overview widget and its websocket subscriptions.
 * @param {HTMLElement} card widget card
 * @param {object} item stored item
 * @param {object} subscriptions subscription context
 * @returns {void}
 */
function mountPlaybackOverviewWidget(card, item, subscriptions) {
    switch(item.type) {
        case 'builtin.playback.queue':
            refreshPlaybackOverviewQueue(card);
            subscriptions.subscribe('update_queue', widget => refreshPlaybackOverviewQueue(widget));
            break;
        case 'builtin.playback.jukebox':
            refreshPlaybackOverviewJukebox(card);
            subscriptions.subscribe('update_jukebox', widget => refreshPlaybackOverviewJukebox(widget));
            subscriptions.subscribe('update_options', widget => refreshPlaybackOverviewJukebox(widget));
            break;
        case 'builtin.playback.last-played':
            refreshPlaybackOverviewLastPlayed(card);
            subscriptions.subscribe('update_last_played', widget => refreshPlaybackOverviewLastPlayed(widget));
            break;
        // no default
    }
}

/**
 * Refreshes one built-in Playback widget.
 * @param {HTMLElement} card widget card
 * @param {object} item stored widget item
 * @returns {void}
 */
function refreshPlaybackOverviewWidget(card, item) {
    switch(item.type) {
        case 'builtin.playback.now-playing': return requestCurrentSong();
        case 'builtin.playback.queue': return refreshPlaybackOverviewQueue(card);
        case 'builtin.playback.jukebox': return refreshPlaybackOverviewJukebox(card);
        case 'builtin.playback.last-played': return refreshPlaybackOverviewLastPlayed(card);
        // no default
    }
}

/**
 * Loads the queue preview for one widget.
 * @param {HTMLElement} card widget card
 * @returns {void}
 */
function refreshPlaybackOverviewQueue(card) {
    sendAPI('MYMPD_API_QUEUE_SEARCH', {
        "offset": 0,
        "limit": 4,
        "sort": "Priority",
        "sortdesc": false,
        "expression": "",
        "fields": ["Title", "Artist", "Album", "uri"]
    }, function(obj) {
        if (card.isConnected) {
            const list = card.querySelector('[data-overview-role="queue"]');
            renderPlaybackOverviewList(list, obj.result?.data);
            setScrollViewHeight(list);
        }
    }, false);
}

/**
 * Loads recently played data for one widget.
 * @param {HTMLElement} card widget card
 * @returns {void}
 */
function refreshPlaybackOverviewLastPlayed(card) {
    sendAPI('MYMPD_API_LAST_PLAYED_LIST', {
        "offset": 0,
        "limit": 4,
        "fields": ["Title", "Artist", "Album", "uri"],
        "expression": ""
    }, function(obj) {
        if (card.isConnected) {
            renderPlaybackOverviewList(card.querySelector('[data-overview-role="lastPlayed"]'), obj.result?.data);
        }
    }, false);
}

/**
 * Loads the jukebox preview for one widget.
 * @param {HTMLElement} card widget card
 * @returns {void}
 */
function refreshPlaybackOverviewJukebox(card) {
    const list = card.querySelector('[data-overview-role="jukebox"]');
    const disabled = card.querySelector('[data-overview-role="jukeboxDisabled"]');
    if (settings.partition.jukeboxMode === 'off') {
        list.classList.add('d-none');
        disabled.classList.remove('d-none');
        elClear(list);
        return;
    }
    list.classList.remove('d-none');
    disabled.classList.add('d-none');
    sendAPI('MYMPD_API_JUKEBOX_LIST', {
        "offset": 0,
        "limit": 4,
        "fields": ["Title", "Artist", "Album", "AlbumArtist", "uri", "AlbumId"],
        "expression": ""
    }, function(obj) {
        if (card.isConnected) {
            renderPlaybackOverviewList(list, obj.result?.data, settings.partition.jukeboxMode);
        }
    }, false);
}

/**
 * Renders a compact track list in a Playback widget.
 * @param {HTMLElement} list destination list
 * @param {Array<object>|undefined} songs track data
 * @param {string} [jukeboxMode] jukebox mode
 * @returns {void}
 */
function renderPlaybackOverviewList(list, songs, jukeboxMode) {
    elClear(list);
    if (Array.isArray(songs) === false) {
        return;
    }
    if (songs.length === 0) {
        list.appendChild(elCreateTextTn('li', {"class": ["list-group-item", "list-group-item-action", "px-4", "text-body-secondary"]}, 'Empty list'));
        return;
    }
    for (const song of songs) {
        const title = jukeboxMode === 'album'
            ? song.Album || song.Title || song.Name
            : isEmptyTag(song.Title) === true ? song.Name || '' : getDisplayTitle(song.Name, song.Title);
        const artist = joinArray(song.Artist || song.AlbumArtist);
        const row = elCreateEmpty('li', {"class": ["list-group-item", "list-group-item-action", "px-4"]});
        const albumMode = jukeboxMode === 'album';
        const linkable = albumMode === true ? isDefined(song.AlbumId) : isDefined(song.uri);
        const entry = linkable === true
            ? elCreateEmpty('a', {"href": "#", "class": ["d-block", "text-decoration-none"]})
            : elCreateEmpty('div', {"class": ["d-block"]});
        entry.appendChild(elCreateText('span', {"class": ["d-block", "text-break"]}, title || ''));
        if (artist !== '') {
            entry.appendChild(elCreateText('small', {"class": ["d-block", "text-body-secondary", "text-break"]}, artist));
        }
        if (linkable === true) {
            entry.addEventListener('click', function(event) {
                event.preventDefault();
                if (albumMode === true) {
                    gotoAlbum(song.AlbumId);
                }
                else {
                    songDetails(song.uri);
                }
            }, false);
        }
        row.appendChild(entry);
        list.appendChild(row);
    }
}
/**
 * Renders the current song in the playback overview.
 * @param {object} song current song metadata
 * @returns {void}
 */
function renderPlaybackOverviewCurrentSong(song) {
    for (const card of document.querySelectorAll('.myMPDoverviewGrid [data-overview-widget-type="builtin.playback.now-playing"]')) {
        const title = card.querySelector('[data-overview-role="title"]');
        const artist = card.querySelector('[data-overview-role="artist"]');
        const album = card.querySelector('[data-overview-role="album"]');
        const cover = card.querySelector('[data-overview-role="cover"]');
        if (isEmptyTag(song.Title) === true && isEmptyTag(song.Name) === true) {
            title.textContent = tn('Not playing');
        }
        else {
            title.textContent = isEmptyTag(song.Title) === true
                ? song.Name
                : getDisplayTitle(song.Name, song.Title);
        }
        artist.textContent = joinArray(song.Artist);
        artist.classList.toggle('d-none', artist.textContent === '');
        album.textContent = song.Album || '';
        album.classList.toggle('d-none', album.textContent === '');
        cover.style.backgroundImage = isEmptyTag(song.uri) === false
            ? getCssImageUri('/albumart?offset=0&uri=' + myEncodeURIComponent(song.uri))
            : '';
        const audioFormat = card.querySelector('[data-overview-role="audioFormat"]');
        elClear(audioFormat);
        if (song.AudioFormat !== undefined) {
            audioFormat.appendChild(printValue('AudioFormat', song.AudioFormat));
        }
    }
    updatePlaybackOverviewProgress();
}

/**
 * Updates playback progress shown in the overview.
 * @returns {void}
 */
function updatePlaybackOverviewProgress() {
    const duration = Number(currentState.totalTime) || 0;
    const elapsed = Number(currentState.elapsedTime) || 0;
    for (const progress of document.querySelectorAll('.myMPDoverviewGrid [data-overview-role="progress"]')) {
        progress.setAttribute('aria-label', tn('Playback'));
        progress.classList.toggle('d-none', duration === 0);
        if (duration > 0) {
            progress.setAttribute('max', duration.toString());
            progress.setAttribute('value', Math.min(elapsed, duration).toString());
        }
    }
    for (const time of document.querySelectorAll('.myMPDoverviewGrid [data-overview-role="time"]')) {
        time.textContent = duration > 0
            ? fmtSongDuration(elapsed) + ' / ' + fmtSongDuration(duration)
            : elapsed > 0 ? fmtSongDuration(elapsed) : '';
    }
    const gotoInput = elGetById('PlaybackOverviewGotoInput');
    if (document.activeElement !== gotoInput) {
        gotoInput.value = fmtSongDuration(elapsed);
    }
}

const overviewWidgetDefinitions = [
    {
        "type": "builtin.library.search",
        "title": "Search songs",
        "templateId": "templateLibrarySearch",
        "defaultSize": "4x1",
        "defaultPage": "LibraryOverview",
        "mount": mountLibraryOverviewWidget,
        "refresh": refreshLibraryOverviewWidget
    },
    {
        "type": "builtin.library.recent-albums",
        "title": "Last added albums",
        "templateId": "templateLibraryRecentAlbums",
        "defaultSize": "2x2",
        "defaultPage": "LibraryOverview",
        "mount": mountLibraryOverviewWidget,
        "refresh": refreshLibraryOverviewWidget
    },
    {
        "type": "builtin.library.random-albums",
        "title": "Random albums",
        "templateId": "templateLibraryRandomAlbums",
        "defaultSize": "2x2",
        "defaultPage": "LibraryOverview",
        "mount": mountLibraryOverviewWidget,
        "refresh": refreshLibraryOverviewWidget
    },
    {
        "type": "builtin.library.playlists",
        "title": "Last updated playlists",
        "templateId": "templateLibraryPlaylists",
        "defaultSize": "2x2",
        "defaultPage": "LibraryOverview",
        "mount": mountLibraryOverviewWidget,
        "refresh": refreshLibraryOverviewWidget
    },
    {
        "type": "builtin.library.tags",
        "title": "Browse tags",
        "templateId": "templateLibraryTags",
        "defaultSize": "2x2",
        "defaultPage": "LibraryOverview",
        "mount": mountLibraryOverviewWidget,
        "refresh": refreshLibraryOverviewWidget
    },
    {
        "type": "builtin.playback.now-playing",
        "title": "Now playing",
        "templateId": "templatePlaybackNowPlaying",
        "defaultSize": "2x2",
        "defaultPage": "PlaybackOverview",
        "mount": mountPlaybackOverviewWidget,
        "refresh": refreshPlaybackOverviewWidget
    },
    {
        "type": "builtin.playback.queue",
        "title": "Queue",
        "templateId": "templatePlaybackQueue",
        "defaultSize": "2x2",
        "defaultPage": "PlaybackOverview",
        "mount": mountPlaybackOverviewWidget,
        "refresh": refreshPlaybackOverviewWidget
    },
    {
        "type": "builtin.playback.jukebox",
        "title": "Jukebox",
        "templateId": "templatePlaybackJukebox",
        "defaultSize": "2x2",
        "defaultPage": "PlaybackOverview",
        "mount": mountPlaybackOverviewWidget,
        "refresh": refreshPlaybackOverviewWidget
    },
    {
        "type": "builtin.playback.last-played",
        "title": "Last played",
        "templateId": "templatePlaybackLastPlayed",
        "defaultSize": "2x2",
        "defaultPage": "PlaybackOverview",
        "mount": mountPlaybackOverviewWidget,
        "refresh": refreshPlaybackOverviewWidget
    }
];

for (const definition of overviewWidgetDefinitions) {
    const {defaultPage, ...widget} = definition;
    registerOverviewWidgetType(widget.type, widget);
    if (defaultPage !== undefined) {
        overviewPages.get(defaultPage).defaults.push(createOverviewWidgetItem(widget.type));
    }
}
