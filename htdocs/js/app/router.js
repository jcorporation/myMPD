"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module router_js */

/**
 * Shows the current view and highlights the navbar icon
 * @returns {void}
 */
function appPrepare() {
    if (app.current.view !== app.last.view) {
        for (const viewId of Object.keys(app.views)) {
            elHideId(viewId);
        }
        elShowId(app.current.view);
        updateNavigationState();
    }
    const list = elGetById(app.current.view + 'List');
    if (list) {
        setUpdateView(list);
    }
}


/**
 * Updates active and expanded navigation states for the current view.
 * @returns {void}
 */
function updateNavigationState() {
    const view = app.views[app.current.view];
    if (view === undefined) {
        return;
    }
    elGetById('navbar-main').querySelectorAll('.myMPDnavItem, .myMPDnavSubview, .myMPDnavSubmenu .nav-link').forEach(btn => {
        btn.classList.remove('active');
        btn.removeAttribute('aria-current');
    });
    document.querySelectorAll('#navigationMenuItems [data-nav-state-id]').forEach(link => {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
    });
    for (let i = 0; i < view.navIds.length; i++) {
        const navId = view.navIds[i];
        const nav = elGetById(navId);
        if (nav) {
            nav.classList.add('active');
            if (i === 0) {
                const link = nav.matches('a') ? nav : nav.querySelector('a');
                if (link) {
                    link.setAttribute('aria-current', 'page');
                }
            }
        }
        document.querySelectorAll('[data-nav-state-id="' + navId + '"]').forEach(link => {
            link.classList.add('active');
            if (i === 0) {
                link.setAttribute('aria-current', 'page');
            }
        });
    }
    for (const [group, expanded] of [
        ['Library', view.navIds.includes('navLibrary')],
        ['PlaybackGroup', view.navIds.includes('navPlaybackGroup')],
        ['Radio', view.navIds.includes('navRadio')]
    ]) {
        const navId = 'nav' + group;
        const subnav = elGetById(navId + 'Subnav');
        if (subnav) {
            subnav.classList.toggle('d-none', !expanded);
        }
        const toggle = elGetById(navId)?.querySelector('a');
        if (toggle) {
            toggle.setAttribute('aria-expanded', expanded.toString());
        }
    }
}

/**
 * Fills route defaults and rejects unknown view IDs.
 * @param {object} route requested route
 * @returns {object|undefined} normalized route
 */
function normalizeRoute(route) {
    if (route === null ||
        typeof route !== 'object' ||
        typeof route.view !== 'string')
    {
        return undefined;
    }
    if (Object.prototype.hasOwnProperty.call(app.views, route.view) === false ||
        Object.prototype.hasOwnProperty.call(routeHandlers, route.view) === false)
    {
        return undefined;
    }
    const normalized = {...route};
    if (typeof normalized.profile !== 'string') {
        normalized.profile = normalized.view === app.current.view
            ? app.current.profile ?? ''
            : '';
    }
    if (normalized.profile !== '' && Array.isArray(settings.viewProfiles) &&
        settings.viewProfiles.some(item => item.view === 'view' + normalized.view && item.name === normalized.profile) === false)
    {
        normalized.profile = '';
    }
    const options = app.views[normalized.view];
    for (const key of ['offset', 'limit', 'filter', 'tag', 'search']) {
        if (isDefined(normalized[key]) === false) {
            normalized[key] = options[key];
        }
    }
    if (typeof normalized.filter !== 'string') {
        normalized.filter = options.filter;
    }
    const profile = settings.viewProfiles?.find(item =>
        item.view === 'view' + normalized.view &&
        item.name === (normalized.profile === '' ? 'Default' : normalized.profile)
    );
    const profileSort = profile?.settings?.['view' + normalized.view]?.sort;
    const defaultSort = profileSort?.tag
        ? profileSort
        : (options.sort?.tag ? options.sort : app.defaultViews[normalized.view].sort);
    if (typeof normalized.sort?.tag !== 'string' ||
        (normalized.view === 'LibraryDatabaseAlbumDetail' && normalized.sort.tag === ''))
    {
        normalized.sort = defaultSort;
    }
    const offset = Number(normalized.offset);
    const limit = Number(normalized.limit);
    normalized.offset = Number.isInteger(offset) && offset >= 0 ? offset : options.offset;
    normalized.limit = Number.isInteger(limit) && limit >= 0 ? limit : options.limit;
    if (typeof normalized.tag !== 'string' && Array.isArray(normalized.tag) === false) {
        normalized.tag = '';
    }
    if (typeof normalized.search !== 'string' && Array.isArray(normalized.search) === false) {
        normalized.search = '';
    }
    return normalized;
}


/**
 * Serializes the persistent route fields for the location hash.
 * @param {object} route Normalized route state.
 * @returns {string} Encoded route payload without the leading hash.
 */
function encodeRouteState(route) {
    return myEncodeURIComponent(JSON.stringify({
        "view": route.view,
        "profile": route.profile,
        "offset": route.offset,
        "limit": route.limit,
        "filter": route.filter,
        "sort": route.sort,
        "tag": route.tag,
        "search": route.search
    }));
}

/**
 * Parses encoded route state from a location hash.
 * @param {string} hash Location hash, including the leading #.
 * @returns {object | undefined} Parsed route state, or undefined when no hash is present.
 */
function decodeRouteState(hash) {
    const match = hash.match(/^#(.*)$/);
    return match === null
        ? undefined
        : JSON.parse(decodeURIComponent(match[1]));
}

/**
 * Navigates to a route, updates its hash, and renders it.
 * @param {object} route route and optional view state
 * @returns {void}
 */
function appGoto(route) {
    const target = normalizeRoute(route);
    if (target === undefined) {
        appGoto(startupView());
        return;
    }
    const oldOptions = app.views[app.current.view];
    const options = app.views[target.view];
    if (oldOptions !== options) {
        oldOptions.scrollPos = getScrollPosY();
    }
    if (target.scrollPos !== undefined) {
        options.scrollPos = target.scrollPos;
    }

    const newHash = encodeRouteState(target);
    if (location.hash !== '#' + newHash) {
        location.hash = newHash;
    }
    if (appInited === false) {
        return;
    }
    appApplyRoute(target);
}

/**
 * Checks and sets the startup view of myMPD
 * @returns {object} Startup route
 */
function startupView() {
    const view = Object.prototype.hasOwnProperty.call(app.views, settings.webuiSettings.startupView)
        ? settings.webuiSettings.startupView
        : app.defaultStartupView;
    settings.webuiSettings.startupView = view;
    return {view};
}

app.routeGeneration = 0;

const routeHandlers = {
    'Home': () => handleHome(),
    'LibraryOverview': () => handleLibraryOverview(),
    'PlaybackOverview': () => handlePlaybackOverview(),
    'PlaybackNowPlaying': () => handlePlaybackNowPlaying(),
    'PlaybackQueueCurrent': () => handlePlaybackQueueCurrent(),
    'PlaybackQueueLastPlayed': () => handlePlaybackQueueLastPlayed(),
    'PlaybackQueueJukeboxSong': () => handlePlaybackQueueJukeboxSong(),
    'PlaybackQueueJukeboxAlbum': () => handlePlaybackQueueJukeboxAlbum(),
    'LibraryPlaylistList': () => handleLibraryPlaylistList(),
    'LibraryPlaylistDetail': () => handleLibraryPlaylistDetail(),
    'LibraryFilesystem': () => handleLibraryFilesystem(),
    'LibraryDatabaseTagList': () => handleLibraryDatabaseTagList(),
    'LibraryDatabaseAlbumList': () => handleLibraryDatabaseAlbumList(),
    'LibraryDatabaseAlbumDetail': () => handleLibraryDatabaseAlbumDetail(),
    'RadioFavorites': () => handleRadioFavorites(),
    'RadioWebradiodb': () => handleRadioWebradiodb(),
    'LibrarySearch': () => handleSearch()
};

/**
 * Applies a route from navigation or the location hash.
 * @param {object} [route] route and optional view state
 * @returns {void}
 */
function appRoute(route) {
    if (appInited === false) {
        return;
    }
    if (route === undefined) {
        try {
            route = decodeRouteState(location.hash);
        }
        catch(error) {
            logDebug(error);
        }
    }
    route = normalizeRoute(route);
    if (route === undefined) {
        appGoto(startupView());
        return;
    }
    if (app.routeGeneration > 0 &&
        encodeRouteState(route) === encodeRouteState(app.current))
    {
        return;
    }
    appApplyRoute(route);
}

/**
 * Applies a normalized route to the application.
 * @param {object} route normalized route
 * @returns {void}
 */
function appApplyRoute(route) {
    app.routeGeneration++;
    const profileKey = route.view + ':' + route.profile;
    if (app.views[route.view].static !== true &&
        settings.appliedViewProfile !== profileKey)
    {
        applyViewProfile(route.view, route.profile);
        settings.appliedViewProfile = profileKey;
        if (route.view !== 'PlaybackNowPlaying') {
            setView(route.view);
            if (settings['view' + route.view].mode === 'table') {
                setCols(route.view);
            }
        }
    }
    if (app.current.view !== route.view && overviewPages.has(app.current.view)) {
        deactivateOverviewPage(app.current.view);
    }
    app.current.view = route.view;
    app.current.profile = route.profile;

    if (route.append === true) {
        // In append mode, fetch only the newly requested page while preserving the total limit.
        app.current.offset = route.limit;
        app.current.limit = settings.webuiSettings.maxElementsPerPage;
    }
    else {
        app.current.offset = route.offset;
        app.current.limit = route.limit;
    }
    app.current.filter = route.filter;
    app.current.sort = route.sort;
    app.current.tag = route.tag;
    app.current.search = route.search;

    const options = app.views[route.view];
    app.current.scrollPos = options.scrollPos;
    appPrepare();

    const handler = routeHandlers[app.current.view];
    if (handler === undefined) {
        appGoto(startupView());
        return;
    }
    handler();

    if (route.append === true) {
        app.current.offset = route.offset;
        app.current.limit = route.limit;
    }
    options.filter = app.current.filter;
    options.sort = app.current.sort;
    options.tag = app.current.tag;
    options.search = app.current.search;
    options.offset = app.current.offset;
    options.limit = app.current.limit;

    app.last.view = app.current.view;

    if (settings.webuiSettings.dynamicBackground === 'trigger') {
        setBackgroundImage(domCache.body, currentSongObj.uri);
    }
}

/**
 * Emulates the browser back button
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function historyBack() {
    history.back();
}
