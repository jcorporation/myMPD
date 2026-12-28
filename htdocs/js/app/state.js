"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module state_js */

/**
 * Clears the mpd error
 * @returns {void}
 */
function clearMPDerror() {
    sendAPI('MYMPD_API_PLAYER_CLEARERROR',{}, function() {
        getState();
    }, false);
}

/**
 * Clears the jukebox error
 * @returns {void}
 */
function clearJukeboxError() {
    sendAPI('MYMPD_API_JUKEBOX_CLEARERROR',{}, function() {
        getState();
    }, false);
}

/**
 * Creates the elapsed / duration counter text
 * @returns {string} song counter text
 */
function getCounterText() {
    return fmtSongDuration(currentState.elapsedTime) +
        ( currentState.totalTime > 0
            ? smallSpace + '/' + smallSpace + fmtSongDuration(currentState.totalTime)
            : ''
        );
}

/**
 * Sets the song counters
 * @returns {void}
 */
function setCounter() {
    requestAnimationFrame(() => {
        //progressbar in footer
        //calc percent with two decimals after comma
        const prct = currentState.totalTime > 0
            ? Math.ceil((100 / currentState.totalTime) * currentState.elapsedTime * 100) / 100
            : 0;
        domCache.progressBar.style.width = `${prct}vw`;
        domCache.progress.style.cursor = currentState.totalTime <= 0 ? 'default' : 'pointer';

        updatePlaybackOverviewProgress();

        //counter
        const counterText = getCounterText();
        //counter in footer
        domCache.counter.textContent = counterText;
        //update queue card
        const playingRow = elGetById('queueSongId' + currentState.currentSongId);
        if (playingRow !== null) {
            //progressbar and counter in queue card
            if (currentState.state === 'stop') {
                resetDuration(playingRow);
            }
            else {
                setQueueCounter(playingRow, counterText);
            }
        }

        //synced lyrics
        if (showSyncedLyrics === true &&
            settings.viewPlaybackNowPlaying.fields.includes('Lyrics'))
        {
            const sl = elGetById('currentLyrics');
            const toHighlight = sl.querySelector('[data-sec="' + currentState.elapsedTime + '"]');
            const highlighted = sl.querySelector('.myMPDhighlight');
            if (highlighted !== toHighlight &&
                toHighlight !== null)
            {
                toHighlight.classList.add("myMPDhighlight");
                if (scrollSyncedLyrics === true) {
                    toHighlight.scrollIntoView({behavior: "smooth"});
                }
                if (highlighted !== null) {
                    highlighted.classList.remove("myMPDhighlight");
                }
            }
        }

        if (currentState.state === 'play') {
            if (currentState.totalTime > 0 &&
                currentState.totalTime < currentState.elapsedTime)
            {
                // this should not appear, update state
                getState();
                return;
            }
            if (progressTimer === null) {
                progressTimer = setInterval(function() {
                    currentState.elapsedTime += 1;
                    setCounter();
                }, 1000);
            }
        }
        else if (progressTimer !== null) {
            clearInterval(progressTimer);
            progressTimer = null;
        }
    });
}

/** @type {number} */
let playerStateRequestId = 0;
/** @type {number} */
let playerStateRevision = 0;


/**
 * Gets the player state
 * @param {Function} [callback] callback to run with the state response
 * @returns {void}
 */
function getState(callback) {
    const requestId = ++playerStateRequestId;
    const stateRevision = playerStateRevision;
    sendAPI("MYMPD_API_PLAYER_STATE", {}, function(obj) {
        if (requestId !== playerStateRequestId) {
            if (callback !== undefined) {
                callback(stateRevision === playerStateRevision ? obj : {result: currentState});
            }
            return;
        }
        if (callback === undefined) {
            parseState(obj);
        }
        else {
            callback(obj);
        }
    }, false);
}

/**
 * Registers player state notification handlers.
 * @returns {void}
 */
function initStateWebsocketNotifications() {
    registerWebsocketNotification('update_queue', handlePlayerStateNotification);
    registerWebsocketNotification('update_state', handlePlayerStateNotification);
}

/**
 * Handles player state notifications.
 * @param {object} obj JSON-RPC notification
 * @returns {void}
 */
function handlePlayerStateNotification(obj) {
    // Normalize the notification params to the response shape expected by parseState.
    obj.result = obj.params;
    delete obj.params;
    const previousSongId = currentState.currentSongId;
    const previousSongPos = currentState.songPos;
    const previousQueueVersion = currentState.queueVersion;
    if (app.current.view === 'PlaybackQueueCurrent' &&
        obj.method === 'update_queue')
    {
        handlePlaybackQueueCurrent();
    }
    parseState(obj);
    if (app.current.view === 'PlaybackOverview' &&
        (obj.method === 'update_queue' ||
         currentState.currentSongId !== previousSongId ||
         currentState.songPos !== previousSongPos ||
         currentState.queueVersion !== previousQueueVersion))
    {
        refreshPlaybackOverviewQueue();
    }
}

/**
 * Parses the MYMPD_API_PLAYER_STATE jsonrpc response
 * @param {object} obj jsonrpc response
 * @returns {void}
 */
function parseState(obj) {
    if (obj.result === undefined) {
        logDebug('State is undefined');
        return;
    }
    //Invalidate player state requests started before this state update.
    playerStateRequestId++;
    playerStateRevision++;
    //Get current song if songid or queueVersion has changed
    //On stream updates only the queue version will change
    if (currentState.currentSongId !== obj.result.currentSongId ||
        currentState.queueVersion !== obj.result.queueVersion)
    {
        requestCurrentSong();
    }
    //save state
    currentState = obj.result;
    // set state of playback controls
    updatePlaybackControls();
    // update playing row in current queue view
    if (app.current.view === 'PlaybackQueueCurrent') {
        setPlayingRow();
    }
    //media session
    mediaSessionSetState(obj.result.totalTime, obj.result.elapsedTime);
    //local playback
    controlLocalPlayback(currentState.state);
    //queue badges in navigation
    document.querySelectorAll('#badgeQueueItems, #moreBadgeQueueItems').forEach(badge => {
        badge.textContent = obj.result.queueLength;
    });
    //Set volume
    parseVolume(obj);
    //Set play counters
    setCounter();
    //clear playback card if no current song
    if (obj.result.songPos === -1) {
        document.title = 'myMPD';
        const playbackTitleEl = elGetById('PlaybackNowPlayingTitle');
        const footerTitleEl = elGetById('footerTitle');
        playbackTitleEl.textContent = tn('Not playing');
        footerTitleEl.textContent = tn('Not playing');
        footerTitleEl.removeAttribute('title');
        footerTitleEl.classList.remove("myMPDclickable");
        playbackTitleEl.classList.remove("myMPDclickable");
        elGetById('footerCover').classList.remove("myMPDclickable");
        elGetById('PlaybackNowPlayingCover').classList.remove("myMPDclickable");
        clearCurrentCover();
        const pb = document.querySelectorAll('#PlaybackNowPlayingListTags p');
        for (let i = 0, j = pb.length; i < j; i++) {
            elClear(pb[i]);
        }
        // Audioformat in footer and playback overview
        elClearId('footerAudioFormat');
        elClearId('PlaybackOverviewAudioFormat');
    }
    else {
        // Audioformat in PlaybackNowPlaying card
        const cff = elGetById('currentAudioFormat');
        if (cff) {
            elReplaceChild(
                cff.querySelector('p'),
                printValue('AudioFormat', obj.result.AudioFormat)
            );
        }
        // Audioformat in footer and playback overview
        elReplaceChildId('footerAudioFormat', printValue('AudioFormat', obj.result.AudioFormat));
        elReplaceChildId('PlaybackOverviewAudioFormat', printValue('AudioFormat', obj.result.AudioFormat));
    }

    //handle error from mpd status response
    toggleAlert('alertMpdStatusError', (obj.result.lastError === '' ? false : true), obj.result.lastError);
    //handle jukebox error status
    toggleAlert('alertJukeboxStatusError', (obj.result.lastJukeboxError === '' ? false : true), obj.result.lastJukeboxError);

    //handle mpd update status
    toggleAlert('alertUpdateDBState', (obj.result.updateState === 0 ? false : true), tn('Updating MPD database'));

    //handle myMPD cache update status
    toggleAlert('alertUpdateCacheState', obj.result.updateCacheState, tn('Updating caches'));

    //check if we need to refresh the settings
    if (localSettings.partition !== obj.result.partition || /* partition has changed */
        settings.partition.mpdConnected === false ||        /* mpd is not connected */
        uiEnabled === false)                                /* ui is disabled at startup */
    {
        if (elGetById('modalSettings').open ||
            elGetById('modalConnection').open ||
            elGetById('modalPlayback').open)
        {
            //do not refresh settings, if a settings modal is open
            return;
        }
        logDebug('Refreshing settings');
        getSettings(parseSettings);
    }
}

/**
 * Sets the state of the playback control buttons
 * @returns {void}
 */
function updatePlaybackControls() {
    const canSeek = currentState.songPos >= 0 &&
        currentState.totalTime !== 0 &&
        currentState.state !== 'stop';
    const prefixes = ['footer'];
    for (const prefix of prefixes) {
        if (currentState.state === 'stop') {
            setIconClass(elGetById(prefix + 'PlayBtn'), 'play-fill');
            domCache.progressBar.style.width = '0';
            elDisableId(prefix + 'StopBtn');
            elDisableId(prefix + 'NextBtn');
            elDisableId(prefix + 'PrevBtn');
        }
        else if (currentState.state === 'play') {
            setIconClass(elGetById(prefix + 'PlayBtn'),
                settings.webuiSettings.footerPlaybackControls === 'stop'
                    ? 'stop-fill'
                    : 'pause-fill');
            elEnableId(prefix + 'StopBtn');
            elEnableId(prefix + 'NextBtn');
            elEnableId(prefix + 'PrevBtn');
        }
        else {
            // pause
            setIconClass(elGetById(prefix + 'PlayBtn'), 'play-fill');
            elEnableId(prefix + 'StopBtn');
            elEnableId(prefix + 'NextBtn');
            elEnableId(prefix + 'PrevBtn');
        }

        if (canSeek) {
            // enable seeking only if totalTime is known
            elEnableId(prefix + 'FastRewindBtn');
            elEnableId(prefix + 'FastForwardBtn');
            if (elGetById(prefix + 'GotoBtn') !== null) {
                elEnableId(prefix + 'GotoBtn');
            }
        }
        else {
            elDisableId(prefix + 'FastRewindBtn');
            elDisableId(prefix + 'FastForwardBtn');
            if (elGetById(prefix + 'GotoBtn') !== null) {
                elDisableId(prefix + 'GotoBtn');
            }
        }

        if (currentState.queueLength === 0) {
            // no song in queue
            elDisableId(prefix + 'PlayBtn');
        }
        else {
            elEnableId(prefix + 'PlayBtn');
        }

        if (currentState.nextSongPos === -1 &&
            settings.partition.jukeboxMode === 'off')
        {
            // last song in queue and disabled jukebox
            elDisableId(prefix + 'NextBtn');
        }
        else if (currentState.state !== 'stop') {
            // next button triggers jukebox
            elEnableId(prefix + 'NextBtn');
        }

        if (currentState.songPos < 0) {
            // no current song
            elDisableId(prefix + 'PrevBtn');
        }
        else if (currentState.state !== 'stop') {
            elEnableId(prefix + 'PrevBtn');
        }
    }

    const seekMenuButtons = [
        'PlaybackOverviewFastRewindBtn',
        'PlaybackOverviewFastForwardBtn',
        'PlaybackOverviewGotoBtn'
    ];
    for (const id of seekMenuButtons) {
        if (canSeek) {
            elEnableId(id);
        }
        else {
            elDisableId(id);
        }
    }
}

/**
 * Sets the background image
 * @param {HTMLElement} el element for the background image
 * @param {string} url background image url
 * @returns {void}
 */
function setBackgroundImage(el, url) {
    if (url === undefined) {
        clearBackgroundImage(el);
        return;
    }
    const bgImageUrl = el.tagName === 'BODY' && settings.webuiSettings.dynamicBackground === 'trigger'
        ? subdir + '/bgimage/' + localSettings.partition + '?uri=' + myEncodeURIComponent(url) + '&hash=' + window.location.hash.substring(1)
        : subdir + '/albumart-large?offset=0&uri=' + myEncodeURIComponent(url);
    const old = el.parentNode.querySelectorAll(el.tagName + '> div.myMPDalbumArtBg');
    //do not update if url is the same
    if (old[0] &&
        getData(old[0], 'uri') === url)
    {
        logDebug('Background image already set for: ' + el.tagName);
        return;
    }
    //remove old covers that are already hidden and
    //update z-index of current displayed cover
    for (let i = 0, j = old.length; i < j; i++) {
        if (old[i].style.zIndex === '-10') {
            old[i].remove();
        }
        else {
            old[i].style.zIndex = '-10';
        }
    }
    //add new cover and let it fade in
    const div = elCreateEmpty('div', {"class": ["myMPDalbumArtBg"]});
    if (el.tagName === 'BODY') {
        div.style.filter = settings.webuiSettings.bgCssFilter;
    }
    div.style.backgroundImage = 'url("' + bgImageUrl + '")';
    div.style.opacity = 0;
    setData(div, 'uri', url);
    el.insertBefore(div, el.firstChild);
    //create dummy img element for preloading and fade-in
    const img = new Image();
    // add reference to image container
    setData(img, 'div', div);
    img.onload = function(event) {
        //fade-in current cover
        getData(event.target, 'div').style.opacity = 1;
        //fade-out old cover with some overlap
        setTimeout(function() {
            const bgImages = el.parentNode.querySelectorAll(el.tagName + '> div.myMPDalbumArtBg');
            for (let i = 0, j = bgImages.length; i < j; i++) {
                if (bgImages[i].style.zIndex === '-10') {
                    bgImages[i].style.opacity = 0;
                }
            }
        }, 800);
    };
    img.src = bgImageUrl;
}

/**
 * Clears the background image
 * @param {HTMLElement} el element for the background image
 * @returns {void}
 */
function clearBackgroundImage(el) {
    const old = el.parentNode.querySelectorAll(el.tagName + '> div.myMPDalbumArtBg');
    for (let i = 0, j = old.length; i < j; i++) {
        if (old[i].style.zIndex === '-10') {
            old[i].remove();
        }
        else {
            old[i].style.zIndex = '-10';
            old[i].style.opacity = '0';
        }
    }
}

/**
 * Sets the current cover in playback view and footer
 * @param {string} url song uri
 * @returns {void}
 */
function setCurrentCover(url) {
    setBackgroundImage(elGetById('PlaybackNowPlayingCover'), url);
    setBackgroundImage(elGetById('footerCover'), url);
    if (settings.webuiSettings.dynamicBackground !== 'off') {
        setBackgroundImage(domCache.body, url);
    }
}

/**
 * Clears the current cover in playback view and footer
 * @returns {void}
 */
function clearCurrentCover() {
    clearBackgroundImage(elGetById('PlaybackNowPlayingCover'));
    clearBackgroundImage(elGetById('footerCover'));
    if (settings.webuiSettings.dynamicBackground !== 'off') {
        clearBackgroundImage(domCache.body);
    }
}

/**
 * Sets the state for the media session api
 * @param {number} duration song duration
 * @param {number} elapsed elapsed time
 * @returns {void}
 */
function mediaSessionSetState(duration, elapsed) {
    if (features.featMediaSession === false) {
        return;
    }
    const state = currentState.state === 'play'
        ? 'playing'
        : 'paused';
    logDebug('Set mediaSession.playbackState to ' + state);
    navigator.mediaSession.playbackState = state;
    if (features.featMediaSessionSetPositionState === true) {
        if (elapsed < duration) {
            //streams have position > duration
            navigator.mediaSession.setPositionState({
                duration: duration,
                position: elapsed
            });
        }
        else {
            navigator.mediaSession.setPositionState({});
        }
    }
}

/**
 * Sets metadata for the media session api
 * @param {string} title song title
 * @param {object} artist array of artists
 * @param {string} album album name
 * @param {string} url song uri
 * @returns {void}
 */
function mediaSessionSetMetadata(title, artist, album, url) {
    if (features.featMediaSession === false) {
        return;
    }
    const artwork = getMyMPDuri() + '/albumart-thumb?offset=0&uri=' + myEncodeURIComponent(url);
    navigator.mediaSession.metadata = new MediaMetadata({
        title: title,
        artist: joinArray(artist),
        album: album,
        artwork: [{src: artwork}]
    });
}
