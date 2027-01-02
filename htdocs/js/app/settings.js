"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module settings_js */


const builtinViewSettings = {
    "viewHome": {"mode": "grid", "fields": ["Name"]},
    "viewPlaybackQueueCurrent": {"mode": "table", "fields": ["Pos", "Title", "Artist", "Album", "Duration"]},
    "viewLibrarySearch": {"mode": "table", "fields": ["Title", "Artist", "Album", "Duration"]},
    "viewLibraryDatabaseAlbumDetailInfo": {"mode": "table", "fields": ["Album", "AlbumArtist", "Genre"]},
    "viewLibraryDatabaseAlbumDetail": {"mode": "table", "fields": ["Track", "Title", "Duration"]},
    "viewLibraryDatabaseAlbumList": {"mode": "grid", "fields": ["Album", "AlbumArtist", "Thumbnail"]},
    "viewLibraryDatabaseTagList": {"mode": "grid", "fields": ["Value"]},
    "viewLibraryPlaylistDetail": {"mode": "table", "fields": ["Pos", "Title", "Artist", "Album", "Duration"]},
    "viewLibraryPlaylistList": {"mode": "table", "fields": ["Type", "Name", "Last-Modified"]},
    "viewLibraryFilesystem": {"mode": "table", "fields": ["Pos", "Title", "Artist", "Album", "Duration"]},
    "viewPlaybackNowPlaying": {"mode": "table", "fields": ["Artist", "Album"]},
    "viewPlaybackQueueLastPlayed": {"mode": "table", "fields": ["Pos", "Title", "Artist", "Album", "LastPlayed"]},
    "viewPlaybackQueueJukeboxSong": {"mode": "table", "fields": ["Pos", "Title", "Artist", "Album"]},
    "viewPlaybackQueueJukeboxAlbum": {"mode": "table", "fields": ["Pos", "Album", "AlbumArtist"]},
    "viewRadioWebradiodb": {"mode": "table", "fields": ["Name", "Country", "Language", "Genre"]},
    "viewRadioFavorites": {"mode": "grid", "fields": ["Name", "Genre", "Country"]}
};

/**
 * Checks a Web UI setting against its declared type and constraints.
 * @param {object} field settingsWebuiFields entry
 * @param {*} value setting value
 * @returns {boolean} true when the value matches the field metadata
 */
function isValidWebuiSettingValue(field, value) {
    const expectedType = field.inputType === 'checkbox'
        ? 'boolean'
        : field.contentType === 'number'
            ? 'number'
            : typeof field.defaultValue;
    if (expectedType !== 'undefined') {
        if (expectedType === 'object') {
            if (value === null || typeof value !== 'object' ||
                Array.isArray(value) !== Array.isArray(field.defaultValue))
            {
                return false;
            }
        }
        else if (typeof value !== expectedType) {
            return false;
        }
    }

    if (expectedType === 'number') {
        if (Number.isFinite(value) === false ||
            (field.integer === true && Number.isSafeInteger(value) === false) ||
            (typeof field.minimum === 'number' && (field.exclusiveMinimum === true
                ? value <= field.minimum
                : value < field.minimum)) ||
            (typeof field.maximum === 'number' && value > field.maximum))
        {
            return false;
        }
    }

    if (field.validValues !== undefined) {
        const validValues = Array.isArray(field.validValues)
            ? field.validValues
            : Object.keys(field.validValues);
        if (validValues.length > 0) {
            const found = validValues.some(validValue => expectedType === 'number'
                ? Number(validValue) === value
                : validValue === value);
            if (found === false) {
                return false;
            }
        }
    }

    if (field.validate !== undefined) {
        switch (field.validate.cmd) {
            case 'validateUintEl':
                return Number.isSafeInteger(value) && value >= 0;
            case 'validatePositiveUintEl':
                return Number.isSafeInteger(value) && value > 0;
            case 'validateFloatEl':
                return Number.isFinite(value) && value > 0;
            case 'validateColorEl':
                return typeof value === 'string' && /^#[a-f\d]+$/i.test(value);
            case 'validatePlistEl':
                return typeof value === 'string' && value !== '' && value.indexOf('/') === -1 && /[\r\n"']/.test(value) === false;
            default:
                break;
        }
    }
    return true;
}

/**
 * Validates declared Web UI settings and resets invalid values to their defaults.
 * @param {object} obj settings object containing webuiSettings
 * @returns {void}
 */
function validateWebuiSettings(obj) {
    for (const key in settingsWebuiFields) {
        const field = settingsWebuiFields[key];
        if (Object.prototype.hasOwnProperty.call(field, 'defaultValue') === false ||
            Object.prototype.hasOwnProperty.call(obj.webuiSettings, key) === false ||
            isValidWebuiSettingValue(field, obj.webuiSettings[key]) === true)
        {
            continue;
        }
        const defaultValue = field.defaultValue;
        obj.webuiSettings[key] = defaultValue !== null && typeof defaultValue === 'object'
            ? Array.isArray(defaultValue) ? defaultValue.slice() : {...defaultValue}
            : defaultValue;
    }
}

/**
 * Registers settings and MPD connection notification handlers.
 * @returns {void}
 */
function initSettingsWebsocketNotifications() {
    registerWebsocketNotification('mpd_disconnected', handleMpdDisconnectedNotification);
    registerWebsocketNotification('mpd_connected', handleMpdConnectedNotification);
    registerWebsocketNotification('update_options', handleOptionsUpdatedNotification);
}

/**
 * Updates the frontend state after MPD disconnects.
 * @returns {void}
 */
function handleMpdDisconnectedNotification() {
    if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
    }
    settings.partition.mpdConnected = false;
    toggleUI();
}

/**
 * Refreshes player state and settings after MPD reconnects.
 * @returns {void}
 */
function handleMpdConnectedNotification() {
    showNotification(tn('Connected to MPD'), 'general', 'info');
    getState();
    getSettings(parseSettings);
}

/**
 * Refreshes settings after an MPD options notification.
 * @returns {void}
 */
function handleOptionsUpdatedNotification() {
    getSettings(parseSettings);
}

/**
 * Fetches all myMPD and MPD settings
 * @param {Function} [callback] callback function to execute
 * @returns {void}
 */
function getSettings(callback) {
    settingsParsed = 'no';
    if (callback === undefined ||
        typeof callback !== 'function')
    {
        // only parse the settings
        logWarn('Undefined callback, setting it to parseSettings');
        callback = parseSettings;
    }
    // callback is used to populate modals
    sendAPI('MYMPD_API_SETTINGS_GET', {}, callback, true);
}

/**
 * Parses the MYMPD_API_SETTINGS_GET jsonrpc response
 * @param {object} obj jsonrpc response
 * @returns {boolean} true on success, else false
 */
function parseSettings(obj) {
    if (obj.error) {
        settingsParsed = 'error';
        if (appInited === false) {
            showAppInitAlert(obj.error.message === undefined
                ? tn('Can not parse settings')
                : tn(obj.error.message));
        }
        return false;
    }
    settings = obj.result;
    settings.viewProfiles = settings.viewProfiles ?? [];
    settings.viewDefaults = {};
    for (const key in builtinViewSettings) {
        const config = Array.isArray(settings[key]?.fields) ? settings[key] : builtinViewSettings[key];
        settings.viewDefaults[key] = {...config, fields: config.fields.slice()};
    }
    for (const profile of settings.viewProfiles) {
        if (profile.name !== 'Default' || profile.settings === undefined) {
            continue;
        }
        for (const key in profile.settings) {
            const config = profile.settings[key];
            if (Array.isArray(config?.fields) && settings.viewDefaults[key] !== undefined) {
                settings.viewDefaults[key] = {
                    ...settings.viewDefaults[key],
                    ...config,
                    fields: config.fields.slice()
                };
            }
        }
    }
    for (const key in settings.viewDefaults) {
        const config = settings.viewDefaults[key];
        settings[key] = {...config, fields: config.fields.slice()};
    }

    //check for old cached javascript
    if ('serviceWorker' in navigator && settings.mympdVersion !== myMPDversion) {
        logWarn('Server version (' + settings.mympdVersion + ') not equal client version (' + myMPDversion + '), reloading');
        clearAndReload();
    }

    //set webuiSettings defaults
    for (const key in settingsWebuiFields) {
        if (settings.webuiSettings[key] === undefined &&
            settingsWebuiFields[key].defaultValue !== undefined)
        {
            settings.webuiSettings[key] = settingsWebuiFields[key].defaultValue;
        }
    }

    validateWebuiSettings(settings);

    //set session state
    setSessionState();

    //set features object from settings
    setFeatures();

    //locales
    setLocale(settings.webuiSettings.locale);

    setSearchOperators(settings.webuiSettings.searchOperatorDefault);

    //theme
    let setTheme = settings.webuiSettings.theme;
    if (setTheme === 'auto') {
        setTheme = window.matchMedia &&
            window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    document.querySelector('html').setAttribute('data-bs-theme', setTheme);

    document.documentElement.style.setProperty('--mympd-quickaction-size', settings.webuiSettings.quickActionSize + 'rem');

    //compact grids
    if (settings.webuiSettings.compactGrids === true) {
        document.documentElement.style.setProperty('--mympd-card-footer-word-wrap', 'nowrap');
    }
    else {
        document.documentElement.style.setProperty('--mympd-card-footer-word-wrap', 'unset');
    }

    // Help text visibility
    document.documentElement.style.setProperty('--mympd-show-help', settings.webuiSettings.showHelp === true ? 'block' : 'none');

    //background
    if (settings.webuiSettings.theme === 'auto') {
        //in auto mode we set default background
        domCache.body.style.backgroundImage = '';
        document.documentElement.style.setProperty('--mympd-backgroundcolor',
            (setTheme === 'dark' ? '#060708' : '#ffffff')
        );
    }
    else {
        if (settings.webuiSettings.bgImage.indexOf('/assets/') === 0) {
            domCache.body.style.backgroundImage = 'url("' + subdir + myEncodeURI(settings.webuiSettings.bgImage) + '")';
        }
        else if (settings.webuiSettings.bgImage !== '') {
            domCache.body.style.backgroundImage = 'url("' + subdir + '/pics/backgrounds/' + myEncodeURI(settings.webuiSettings.bgImage) + '")';
        }
        else {
            domCache.body.style.backgroundImage = '';
        }
        document.documentElement.style.setProperty('--mympd-backgroundcolor', settings.webuiSettings.bgColor);
    }

    const albumartbg = document.querySelectorAll('body > div.myMPDalbumArtBg');
    for (let i = 0, j = albumartbg.length; i < j; i++) {
        albumartbg[i].style.filter = settings.webuiSettings.bgCssFilter;
    }

    //Mobile view
    setMobileView();
    setUserAgentData();
    setViewport();

    if (settings.webuiSettings.footerSettingsPlayback === true) {
        elShowId('footerSettingsPlayback');
        elHideId('PlaybackNowPlayingSettingsPlayback');
        elHideId('PlaybackQueueCurrentSettingsPlayback');
    }
    else {
        elHideId('footerSettingsPlayback');
        elShowId('PlaybackNowPlayingSettingsPlayback');
        elShowId('PlaybackQueueCurrentSettingsPlayback');
    }

    if (settings.webuiSettings.footerPlaybackControls === 'both') {
        elShowId('footerStopBtn');
    }
    else {
        elHideId('footerStopBtn');
    }

    if (settings.webuiSettings.footerSeek === true) {
        elShowId('footerFastRewindBtn');
        elShowId('footerFastForwardBtn');
    }
    else {
        elHideId('footerFastRewindBtn');
        elHideId('footerFastForwardBtn');
    }

    if (settings.partition.jukeboxMode !== 'off') {
        elGetById('footerNextBtn').removeAttribute('disabled');
    }

    //presets
    populatePresetDropdowns();

    // Set severity for filtering notifications and logs
    elGetById('modalNotificationsSeveritySelect').value = settings.loglevel;

    //parse mpd settings if connected
    if (settings.partition.mpdConnected === true) {
        parseMPDSettings();
    }
    else {
        logWarn('Skip parsing MPD settings');
    }

    //Navigation and footer
    setNavbarIcons();

    //Info in about modal
    elGetById('modalAboutConnection').textContent = settings.mpdHost.indexOf('/') !== 0 ?
        settings.mpdHost + ':' + settings.mpdPort : settings.mpdHost;

    document.documentElement.style.setProperty('--mympd-grid-size', settings.webuiSettings.gridSize + "px");
    document.documentElement.style.setProperty('--mympd-highlightcolor', settings.partition.highlightColor);
    document.documentElement.style.setProperty('--mympd-highlightcolor-contrast', settings.partition.highlightColorContrast);

    //default limit for all views
    let limit = settings.webuiSettings.maxElementsPerPage;
    if (limit === 0) {
        limit = maxElementsPerPage;
    }
    for (const view in app.views) {
        app.views[view].limit = limit;
    }

    if (app.views.LibraryDatabaseAlbumList.sort.tag === '') {
        app.views.LibraryDatabaseAlbumList.sort.tag = settings.webuiSettings.browseDatabaseAlbumListSort;
    }

    //scripts
    if (scriptsInited === false) {
        const selectTimerAction = elGetById('modalTimerActionInput');
        elClear(selectTimerAction);
        selectTimerAction.appendChild(
            elCreateNodes('optgroup', {"data-value": "player", "data-label-phrase": "Playback", "label": tn('Playback')}, [
                elCreateTextTn('option', {"value": "startplay"}, 'Start playback'),
                elCreateTextTn('option', {"value": "stopplay"}, 'Stop playback')
            ])
        );

        if (features.featScripting === true) {
            getScriptList(true);
        }
        else {
            elClearId('scripts');
        }
        scriptsInited = true;
    }

    const modalScriptsFunctionSelectEl = elGetById('modalScriptsFunctionSelect');
    elClear(modalScriptsFunctionSelectEl);
    modalScriptsFunctionSelectEl.appendChild(
        elCreateTextTn('option', {"value": ""}, 'Select function')
    );
    for (const m of Object.keys(LUAfunctions).sort()) {
        if (LUAfunctions[m].feat === '' ||
            features[LUAfunctions[m].feat] === true)
        {
            modalScriptsFunctionSelectEl.appendChild(
                elCreateText('option', {"value": m}, m)
            );
        }
    }

    //volumebar
    elGetById('volumeBar').setAttribute('min', settings.volumeMin);
    elGetById('volumeBar').setAttribute('max', settings.volumeMax);

    //update actions for table rows
    if (settings.webuiSettings.quickPlayButton === true &&
        settings.webuiSettings.quickRemoveButton === true)
    {
        pEl.actionIcons = pEl.actionMenuPlay;
        pEl.actionDiscIcons = pEl.actionMenuDiscPlay;
        pEl.actionWorkIcons = pEl.actionMenuWorkPlay;
        pEl.actionQueueIcons = pEl.actionMenuRemove;
        pEl.actionJukeboxIcons = pEl.actionMenuPlayRemove;
        pEl.actionPlaylistDetailIcons = pEl.actionMenuPlayRemove;
        pEl.actionPlaylistIcons = pEl.actionMenuPlayRemove;
    }
    else if (settings.webuiSettings.quickPlayButton === true) {
        pEl.actionIcons = pEl.actionMenuPlay;
        pEl.actionDiscIcons = pEl.actionMenuDiscPlay;
        pEl.actionWorkIcons = pEl.actionMenuWorkPlay;
        pEl.actionQueueIcons = pEl.actionMenu;
        pEl.actionJukeboxIcons = pEl.actionMenuPlay;
        pEl.actionPlaylistDetailIcons = pEl.actionMenuPlay;
        pEl.actionPlaylistIcons = pEl.actionMenuPlay;
    }
    else if (settings.webuiSettings.quickRemoveButton === true) {
        pEl.actionIcons = pEl.actionMenu;
        pEl.actionDiscIcons = pEl.actionMenuDisc;
        pEl.actionWorkIcons = pEl.actionMenuWork;
        pEl.actionQueueIcons = pEl.actionMenuRemove;
        pEl.actionJukeboxIcons = pEl.actionMenuRemove;
        pEl.actionPlaylistDetailIcons = pEl.actionMenuRemove;
        pEl.actionPlaylistIcons = pEl.actionMenuRemove;
    }
    else {
        pEl.actionIcons = pEl.actionMenu;
        pEl.actionDiscIcons = pEl.actionMenuDisc;
        pEl.actionWorkIcons = pEl.actionMenuWork;
        pEl.actionQueueIcons = pEl.actionMenu;
        pEl.actionJukeboxIcons = pEl.actionMenu;
        pEl.actionPlaylistDetailIcons = pEl.actionMenu;
        pEl.actionPlaylistIcons = pEl.actionMenu;
    }

    //goto view
    //overwrite hash to reflect current settings
    appRoute({...app.current});

    //mediaSession support
    if (features.featMediaSession === true) {
        const mediaSession = navigator.mediaSession;
        const setActionHandler = (action, handler) => {
            try {
                mediaSession.setActionHandler(action, handler);
            }
            catch(err) {
                logDebug('Media Session action "' + action + '" unavailable', err);
            }
        };
        setActionHandler('play', clickPlay);
        setActionHandler('pause', clickPause);
        setActionHandler('stop', clickStop);
        setActionHandler('seekbackward', clickFastRewind);
        setActionHandler('seekforward', clickFastForward);
        setActionHandler('seekto', (details) => {
            if (Number.isFinite(details?.seekTime)) {
                clickSeek(details.seekTime, false);
            }
        });
        setActionHandler('previoustrack', clickPrev);
        setActionHandler('nexttrack', clickNext);
    }
    else {
        logDebug('mediaSession not supported by browser or not enabled');
    }

    //finished parse setting, set ui state
    toggleUI();
    applyFeatures();
    setFeedbacktypeId('PlaybackNowPlayingSongFeedback', 'song');
    setFeedbacktypeId('LibraryPlaylistDetailFeedback', 'playlist');
    setFeedbacktypeId('LibraryDatabaseAlbumDetailFeedback', 'mympd_album');
    settingsParsed = 'parsed';
    myMPDready = true;
    return true;
}

/**
 * Applies the selected layout profile to a route view.
 * @param {string} viewName route view ID
 * @param {string} profileName selected profile name, or empty for the default
 * @returns {void}
 */
function applyViewProfile(viewName, profileName) {
    const previousView = settings.appliedViewProfile?.split(':')[0];
    if (previousView && previousView !== viewName) {
        for (const target of getViewProfileTargets(previousView)) {
            const key = 'view' + target;
            settings[key] = cloneViewSettings(settings.viewDefaults[key]);
        }
        updateViewFetchSettings(previousView);
    }

    const viewKey = 'view' + viewName;
    const name = profileName === '' ? 'Default' : profileName;
    const profile = settings.viewProfiles.find(item => item.view === viewKey && item.name === name);
    const profileSettings = validateViewProfileSettings(viewName, profile?.settings)
        ? profile.settings
        : {};
    for (const target of getViewProfileTargets(viewName)) {
        const key = 'view' + target;
        const defaultViewSettings = settings.viewDefaults[key];
        const saved = profileSettings[key];
        settings[key] = {
            ...cloneViewSettings(defaultViewSettings),
            ...(saved ?? {}),
            fields: saved?.fields?.slice() ?? defaultViewSettings.fields.slice()
        };
        if (target !== 'Home') {
            filterFields(target);
        }
    }
    const savedSort = profileSettings[viewKey]?.sort;
    app.views[viewName].sort = savedSort?.tag
        ? {...savedSort}
        : {...app.defaultViews[viewName].sort};
    updateViewFetchSettings(viewName);
}

/**
 * Rebuilds API field lists for the active profile.
 * @param {string} viewName route view ID
 * @returns {void}
 */
function updateViewFetchSettings(viewName) {
    const key = 'view' + viewName;
    const fetchKey = key + 'Fetch';
    const config = settings[key];
    if (config === undefined || settings[fetchKey] === undefined) {
        return;
    }

    const fields = config.fields.slice();
    if (['LibrarySearch', 'PlaybackQueueCurrent', 'PlaybackQueueLastPlayed', 'PlaybackQueueJukeboxSong', 'PlaybackQueueJukeboxAlbum',
            'LibraryPlaylistDetail', 'LibraryFilesystem', 'LibraryDatabaseTagList', 'LibraryDatabaseAlbumList',
            'LibraryDatabaseAlbumDetail'].includes(viewName))
    {
        for (const tag of settings.tagListBrowse ?? []) {
            if (fields.includes(tag) === false) {
                fields.push(tag);
            }
        }
    }
    if (viewName === 'PlaybackQueueCurrent' && settings.tagList.includes('Name') && fields.includes('Name') === false) {
        fields.push('Name');
    }
    if (viewName === 'LibraryDatabaseAlbumList') {
        for (const tag of ['Album', tagAlbumArtist]) {
            if (fields.includes(tag) === false) {
                fields.push(tag);
            }
        }
    }
    if (viewName === 'LibraryDatabaseAlbumDetail') {
        for (const tag of ['Disc', 'Work']) {
            if (settings.tagList.includes(tag) && fields.includes(tag) === false) {
                fields.push(tag);
            }
        }
    }
    settings[fetchKey] = {mode: config.mode, fields: fields};
}

/**
 * Parses the MPD options
 * @returns {void}
 */
function parseMPDSettings() {
    elGetById('partitionName').textContent = localSettings.partition;

    if (settings.webuiSettings.dynamicBackground !== 'off') {
        setBackgroundImage(domCache.body, currentSongObj.uri);
    }
    else {
        clearBackgroundImage(domCache.body);
    }

    if (settings.partition.mixrampDb === null) {
        settings.partition.mixrampDb = 0;
    }
    if (settings.partition.mixrampDelay === null) {
        settings.partition.mixrampDelay = 0;
    }

    populateTriggerEvents();

    settings.tagList.sort((a, b) => tn(a).localeCompare(tn(b)));
    settings.tagListSearch.sort((a, b) => tn(a).localeCompare(tn(b)));
    settings.tagListBrowse.sort((a, b) => tn(a).localeCompare(tn(b)));
    settings.tagListMpd.sort((a, b) => tn(a).localeCompare(tn(b)));

    filterFields('PlaybackNowPlaying');

    for (const table of ['LibrarySearch', 'PlaybackQueueCurrent', 'PlaybackQueueLastPlayed',
            'PlaybackQueueJukeboxSong', 'PlaybackQueueJukeboxAlbum',
            'LibraryPlaylistDetail', 'LibraryFilesystem', 'LibraryDatabaseTagList',
            'LibraryDatabaseAlbumList', 'LibraryDatabaseAlbumDetail'])
    {
        setView(table);
        filterFields(table);
        if (settings['view' + table].mode === 'table') {
            setCols(table);
        }
        //add all browse tags (advanced action in popover menu)
        const view = 'view' + table + 'Fetch';
        settings[view] = {};
        settings[view].mode = settings['view' + table].mode;
        settings[view].fields = settings['view' + table].fields.slice();
        for (const tag of settings.tagListBrowse) {
            if (settings[view].fields.includes(tag) === false) {
                settings[view].fields.push(tag);
            }
        }
    }
    for (const table of ['Home', 'RadioFavorites', 'RadioWebradiodb', 'LibraryPlaylistList']) {
        setView(table);
        if (settings['view' + table].mode === 'table') {
            setCols(table);
        }
    }

    //enforce name for current queue view
    if (settings.viewPlaybackQueueCurrent.fields.includes('Name') === false &&
        settings.tagList.includes('Name') === true)
    {
        settings.viewPlaybackQueueCurrentFetch.fields.push('Name');
    }

    //enforce album and albumartist for album list view
    settings['viewLibraryDatabaseAlbumListFetch'] = {};
    settings['viewLibraryDatabaseAlbumListFetch'].mode = settings['viewLibraryDatabaseAlbumList'].mode;
    settings['viewLibraryDatabaseAlbumListFetch'].fields = settings['viewLibraryDatabaseAlbumList'].fields.slice();
    if (settings.viewLibraryDatabaseAlbumListFetch.fields.includes('Album') === false) {
        settings.viewLibraryDatabaseAlbumListFetch.fields.push('Album');
    }
    if (settings.viewLibraryDatabaseAlbumListFetch.fields.includes(tagAlbumArtist) === false) {
        settings.viewLibraryDatabaseAlbumListFetch.fields.push(tagAlbumArtist);
    }

    //enforce disc for album detail list view
    if (settings.viewLibraryDatabaseAlbumDetailFetch.fields.includes('Disc') === false &&
        settings.tagList.includes('Disc'))
    {
        settings.viewLibraryDatabaseAlbumDetailFetch.fields.push('Disc');
    }

    if (settings.viewLibraryDatabaseAlbumDetailFetch.fields.includes('Work') === false &&
        settings.tagList.includes('Work'))
    {
        settings.viewLibraryDatabaseAlbumDetailFetch.fields.push('Work');
    }

    if (features.featTags === false) {

        app.views.LibrarySearch.sort.tag = 'filename';
        app.views.LibrarySearch.filter = 'filename';
        app.views.PlaybackQueueCurrent.filter = 'filename';
        settings.viewPlaybackQueueCurrent.fields = ["Pos", "Title", "Duration"];
        settings.viewPlaybackQueueLastPlayed.fields = ["Pos", "Title", "LastPlayed"];
        settings.viewPlaybackQueueJukeboxSong.fields = ["Pos", "Title"];
        settings.viewPlaybackQueueJukeboxAlbum.fields = ["Pos", "Title"];
        settings.viewLibrarySearch.fields = ["Title", "Duration"];
        settings.viewLibraryFilesystem.fields = ["Type", "Title", "Duration"];
        settings.viewPlaybackNowPlaying.fields = [];
    }
    else {
        //construct playback view
        const pbtl = elGetById('PlaybackNowPlayingListTags');
        elClear(pbtl);
        for (let i = 0, j = settings.viewPlaybackNowPlaying.fields.length; i < j; i++) {
            let colWidth;
            switch(settings.viewPlaybackNowPlaying.fields[i]) {
                case 'Lyrics':
                    colWidth = "xl:col-12";
                    break;
                default:
                    colWidth = "xl:col-6";
            }
            const div = elCreateNodes('div', {"id": "current" + settings.viewPlaybackNowPlaying.fields[i],"class": [colWidth]}, [
                elCreateTextTn('small', {}, settings.viewPlaybackNowPlaying.fields[i]),
                elCreateEmpty('p', {})
            ]);
            setData(div, 'tag', settings.viewPlaybackNowPlaying.fields[i]);
            pbtl.appendChild(div);
        }
        //musicbrainz
        pbtl.appendChild(
            elCreateEmpty('div', {"id": "currentMusicbrainz", "class": ["xl:col-6"]})
        );
        //fill blank card with currentSongObj
        if (currentSongObj !== null) {
            setPlaybackCardTags(currentSongObj);
        }
    }

    if (settings.tagList.includes('Title')) {
        app.views.LibrarySearch.sort.tag = 'Title';
    }

    //fallback from AlbumArtist to Artist
    if (settings.tagList.includes('AlbumArtist')) {
        tagAlbumArtist = 'AlbumArtist';
    }
    else if (settings.tagList.includes('Artist')) {
        tagAlbumArtist = 'Artist';
        if (app.views.LibraryDatabaseAlbumList.filter === 'AlbumArtist') {
            app.views.LibraryDatabaseAlbumList.filter = tagAlbumArtist;
        }
        if (app.views.LibraryDatabaseAlbumList.sort.tag === 'AlbumArtist') {
            app.views.LibraryDatabaseAlbumList.sort.tag = tagAlbumArtist;
        }
        if (settings.webuiSettings.browseDatabaseAlbumListSort === 'AlbumArtist') {
            settings.webuiSettings.browseDatabaseAlbumListSort = tagAlbumArtist;
        }
    }

    addTagList('LibraryDatabaseTagListTagDropdown', 'tagListBrowse');

    addTagList('PlaybackQueueCurrentSearchTags', 'tagListSearch');
    addTagList('PlaybackQueueCurrentSortTagsList', 'tagList');
    addTagList('PlaybackQueueLastPlayedSearchTags', 'tagListSearch');
    addTagList('PlaybackQueueJukeboxSongSearchTags', 'tagListSearch');
    addTagList('PlaybackQueueJukeboxAlbumSearchTags', 'tagListSearch');
    addTagList('LibraryPlaylistDetailSearchTags', 'tagListSearch');
    addTagList('LibraryDatabaseAlbumListSearchTags', 'tagListAlbum');
    addTagList('LibraryDatabaseAlbumListSortTagsList', 'tagListAlbum');
    addTagList('LibraryPlaylistDetailSortTagsDropdown', 'tagList');
    addTagList('RadioFavoritesSearchTags', '');
    addTagList('RadioFavoritesSortTagsList', '');
    addTagList('RadioWebradiodbSearchTags', '');
    addTagList('RadioWebradiodbSortTagsList', '');
    addTagList('LibrarySearchSearchTags', 'tagListSearch');
    addTagList('LibrarySearchSortTagsList', 'tagList');

    addTagListSelect('modalSmartPlaylistEditSortInput', 'tagList');
}

/**
 * Populates the navbar with the icons
 * @returns {void}
 */
function setNavbarIcons() {
    const oldBadgeQueueItems = elGetById('badgeQueueItems');
    const oldQueueLength = oldBadgeQueueItems ? Number(oldBadgeQueueItems.textContent) : 0;
    const container = elGetById('navbar-main');
    const navigationMenu = elGetById('navigationMenuItems');
    elClear(container);
    navigationMenu.querySelectorAll('.myMPDnavGenerated').forEach(el => el.remove());

    const navbarIcons = [
        ...(features.featBackButton === true
            ? [{id: 'HistoryBack', icon: 'chevron-left', title: 'History back', cmd: 'historyBack'}]
            : []),
        { id: 'Home', icon: 'house', title: 'Home', view: 'Home' },
        {
            id: 'PlaybackGroup', icon: 'soundwave', title: 'Playback', badgeQueueItems: true, view: 'PlaybackOverview',
            links: [
                {id: 'NowPlaying', title: 'Now playing', view: 'PlaybackNowPlaying', icon: 'soundwave'},
                {id: 'CurrentQueue', title: 'Queue', view: 'PlaybackQueueCurrent', icon: 'music-note-list'},
                {id: 'RecentlyPlayed', title: 'Last played', view: 'PlaybackQueueLastPlayed', icon: 'clock-history'},
                {id: 'Jukebox', title: 'Jukebox', cmd: 'gotoJukebox', icon: 'boombox-fill'}
            ]
        },
        {
            id: 'Library', icon: 'collection', title: 'Library', view: 'LibraryOverview',
            links: [
                {id: 'LibrarySearchSongs', title: 'Search songs', view: 'LibrarySearch', icon: 'search'},
                ...(features.featTags ? [
                    {id: 'Albums', title: 'Albums', view: 'LibraryDatabaseAlbumList', icon: 'journal-album'},
                    {id: 'Tags', title: 'Tags', view: 'LibraryDatabaseTagList', icon: 'tags'}
                ] : []),
                {id: 'Files', title: 'Filesystem', view: 'LibraryFilesystem', icon: 'folder'},
                ...(features.featPlaylists ? [{id: 'Playlists', title: 'Playlists', view: 'LibraryPlaylistList', icon: 'card-list'}] : [])
            ]
        },
        {
            id: 'Radio', icon: 'broadcast', title: 'Webradio', view: 'RadioFavorites',
            links: [
                {id: 'RadioFavorites', title: 'Favorites', view: 'RadioFavorites', icon: 'star'},
                {id: 'RadioDirectory', title: 'WebradioDB', view: 'RadioWebradiodb', icon: 'globe'}
            ]
        }
    ];

    const createRouteLink = (link, id, className, navStateId) => {
        const attributes = {
            'href': '#',
            'class': [...className, 'd-flex', 'align-items-center', 'gap-3', 'px-4', 'py-4'],
            'data-title-phrase': link.title
        };
        if (id !== undefined) {
            attributes.id = id;
        }
        const a = elCreateEmpty('a', attributes);
        if (navStateId !== undefined) {
            a.setAttribute('data-nav-state-id', navStateId);
        }
        a.appendChild(elCreateIcon('span', {'class': ['myMPDicon'], 'aria-hidden': 'true'}, link.icon));
        a.appendChild(elCreateTextTn('span', {'class': ['myMPDnavLabel']}, link.title));
        setData(a, 'href', link.cmd === undefined
            ? {'cmd': 'appGoto', 'options': [{'view': link.view}]}
            : {'cmd': link.cmd, 'options': []}
        );
        return a;
    };
    const historyBackButton = elGetById('navHistoryBackBtn');
    historyBackButton.classList.toggle('d-none', features.featBackButton !== true);

    for (const icon of navbarIcons) {
        const id = 'nav' + icon.id;
        const item = elCreateEmpty('div', {
            'id': id,
            'class': ['nav-item', 'myMPDnavItem']
        });
        const a = createRouteLink(icon, undefined, ['nav-link', 'menu-item']);

        if (icon.badgeQueueItems === true) {
            a.appendChild(elCreateText('span', {'id': 'badgeQueueItems', 'class': ['badge', 'bg-secondary', 'ms-auto']}, oldQueueLength.toString()));
        }
        item.appendChild(a);
        container.appendChild(item);

        const drawerItem = elCreateEmpty('div', {
            'id': 'moreNav' + icon.id,
            'class': ['nav-item', 'myMPDnavItem', 'myMPDnavGenerated']
        });
        const drawerLink = createRouteLink(icon, undefined, ['menu-item'], id);
        if (icon.links !== undefined) {
            drawerLink.setAttribute('aria-expanded', 'true');
        }
        if (icon.badgeQueueItems === true) {
            drawerLink.appendChild(elCreateText('span', {'id': 'moreBadgeQueueItems', 'class': ['badge', 'bg-secondary', 'ms-auto']}, oldQueueLength.toString()));
        }
        drawerItem.appendChild(drawerLink);
        navigationMenu.appendChild(drawerItem);

        if (icon.links !== undefined) {
            const subnavClasses = ['myMPDnavSubmenu', 'd-flex', 'flex-column', 'gap-1', 'mt-1', 'mb-2', 'ms-8'];
            const subnav = elCreateEmpty('div', {
                'id': 'nav' + icon.id + 'Subnav',
                'class': [...subnavClasses, 'd-none'],
                'aria-label': tn(icon.title)
            });
            const drawerSubnav = elCreateEmpty('div', {
                'id': 'moreNav' + icon.id + 'Subnav',
                'class': ['myMPDnavGenerated', ...subnavClasses],
                'aria-label': tn(icon.title)
            });
            for (const link of icon.links) {
                const subitem = elCreateEmpty('div', {'class': ['myMPDnavSubview']});
                subitem.appendChild(createRouteLink(link, 'navSubview' + link.id, ['nav-link', 'menu-item'], 'navSubview' + link.id));
                subnav.appendChild(subitem);

                const drawerSubitem = elCreateEmpty('div', {'class': ['myMPDnavSubview']});
                drawerSubitem.appendChild(createRouteLink(link, 'moreNavSubview' + link.id, ['menu-item'], 'navSubview' + link.id));
                drawerSubnav.appendChild(drawerSubitem);
            }
            const overviewTopbar = elGetById(icon.view)?.querySelector('.myMPDoverviewTopbar');
            if (overviewTopbar) {
                for (const link of icon.links) {
                    const chip = elCreateEmpty('button', {
                        'type': 'button',
                        'class': ['chip'],
                        'data-title-phrase': link.title,
                        'data-nav-state-id': 'navSubview' + link.id
                    });
                    chip.appendChild(elCreateIcon('span', {'class': ['myMPDicon'], 'aria-hidden': 'true'}, link.icon));
                    chip.appendChild(elCreateTextTn('span', {}, link.title));
                    setData(chip, 'href', link.cmd === undefined
                        ? {'cmd': 'appGoto', 'options': [{'view': link.view}]}
                        : {'cmd': link.cmd, 'options': []}
                    );
                    chip.addEventListener('click', event => parseCmd(event, getData(chip, 'href')));
                    overviewTopbar.appendChild(chip);
                }
            }
            container.appendChild(subnav);
            navigationMenu.appendChild(drawerSubnav);
        }
    }

    const moreLink = elCreateNodes('a', {
        'id': 'navMore',
        'href': '#offcanvasNavigation',
        'class': ['nav-link', 'myMPDnavMore', 'menu-item', 'flex-column', 'align-items-center', 'gap-1'],
        'data-bs-toggle': 'drawer',
        'aria-haspopup': 'dialog',
        'aria-controls': 'offcanvasNavigation',
        'data-title-phrase': 'More',
        'title': tn('More'),
        'aria-label': tn('More')
    }, [
        elCreateIcon('span', {'class': ['myMPDicon'], 'aria-hidden': 'true'}, 'three-dots'),
        elCreateTextTn('span', {'class': ['myMPDnavLabel']}, 'More')
    ]);
    container.appendChild(moreLink);


    navigationMenu.setAttribute('aria-label', tn('Navigation'));
    elGetById('mainMenu').setAttribute('aria-label', tn('myMPD menu'));
    const collapseButton = elGetById('navCollapseBtn');
    collapseButton.title = tn('Collapse navigation');
    collapseButton.setAttribute('aria-label', tn('Collapse navigation'));


    if (app.current.view !== '') {
        updateNavigationState();
    }
}

/**
 * Removes all settings from localStorage
 * @returns {void}
 */
function resetLocalSettings() {
    for (const key in localSettings) {
        localStorage.removeItem(key);
    }
}

/**
 * Sets the default search operator
 * @param {string} op Operator value to set
 * @returns {void}
 */
function setSearchOperators(op) {
    if (appInited === true) {
        return;
    }
    const selectElIds = ["PlaybackQueueCurrentSearchMatch",
        "PlaybackQueueLastPlayedSearchMatch",
        "PlaybackQueueJukeboxSongSearchMatch",
        "PlaybackQueueJukeboxAlbumSearchMatch",
        "LibraryPlaylistDetailSearchMatch",
        "LibraryDatabaseAlbumListSearchMatch",
        "RadioFavoritesSearchMatch",
        "RadioWebradiodbSearchMatch",
        "LibrarySearchSearchMatch"];
    for (const id of selectElIds) {
        const selectEl = elGetById(id);
        if (selectElHasOptionValue(selectEl, op) === true) {
            selectEl.value = op;
        }
        else {
            // Fallback to contains
            selectEl.value = "contains";
        }
    }
}
