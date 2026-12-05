"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module localplayback_js */

/**
 * Initializes the local playback related elements
 * @returns {void}
 */
function initLocalPlayback() {
    elGetById('localPlaybackVolumeBar').addEventListener('change', function(event) {
        setLocalPlaybackVolume(Number(event.target.value));
    }, false);
    // @ts-expect-error
    elGetById('localPlayer').volume = 0.5;

    if (features.featLocalPlaybackOutput === true) {
        const localPlayerDeviceSelectEl = elGetById('localPlayerDeviceSelect');
        localPlayerDeviceSelectEl.addEventListener('focus', async () => {
            await navigator.mediaDevices.getUserMedia({
                audio: true,
            });
            const devices = await navigator.mediaDevices.enumerateDevices();
            const audioOutputs = devices.filter(
                (device) =>
                    device.kind === 'audiooutput' && device.deviceId !== 'default',
            );

            elClear(localPlayerDeviceSelectEl);
            localPlayerDeviceSelectEl.appendChild(
                elCreateTextTn('option', {'value': ''}, 'Default output device')
            );
            audioOutputs.forEach((device) => {
                localPlayerDeviceSelectEl.appendChild(
                    elCreateText('option', {'value': device.deviceId}, device.label)
                );
            });
        }, false);

        localPlayerDeviceSelectEl.addEventListener('change', async () => {
            const value = getSelectValue(localPlayerDeviceSelectEl);
            await elGetById('localPlayer').setSinkId(value);
        });
    }
}

/**
 * Changes the local volume by +/-10%
 * @param {string} dir direction, up or down
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function localPlaybackVolumeStep(dir) {
    const increment = dir === 'up'
        ? 0.1
        : -0.1;
    const volumeBar = elGetById('localPlaybackVolumeBar');
    let newValue = Number(volumeBar.value) + increment;
    if (newValue < 0) {
        newValue = 0;
    }
    else if (newValue > 1) {
        newValue = 1;
    }
    volumeBar.value = newValue;
    setLocalPlaybackVolume(newValue);
}

/**
 * Sets local playback volume
 * @param {number} volume volume to set
 * @returns {void}
 */
function setLocalPlaybackVolume(volume) {
    // @ts-expect-error
    elGetById('localPlayer').volume = volume;
}

/**
 * Sets the local playback state
 * @param {string} newState one of play, stop, pause
 * @returns {void}
 */
function controlLocalPlayback(newState) {
    if (features.featLocalPlayback === false ||
        localSettings.localPlaybackAutoplay === false)
    {
        return;
    }
    const el = elGetById('localPlaybackBtn');
    const curState = getData(el, 'state');

    switch(newState) {
        case 'play':
            if (curState === 'stop' ||
                curState === undefined)
            {
                el.click();
            }
            break;
        case 'stop':
        case 'pause':
            if (curState === 'play') {
                el.click();
            }
            break;
        default:
            logError('Invalid state: ' + newState);
    }
}

/**
 * Logs the media events of the local playback element to a debug view
 * Useful for testing on phones which lack easy access to the console
 * @param {HTMLAudioElement} localPlayer the local playback element
 * @returns {void}
 */
function attachLocalPlaybackDebugHandler(localPlayer) {
    const debugEl = elGetById('localPlaybackDebug');
    elClear(debugEl);
    elShowId('localPlaybackDebug');
    const mediaEvents = [
        'abort', 'canplay', 'canplaythrough', 'emptied',
        'ended', 'error',
        'pause', 'play', 'playing',
        'stalled', 'volumechange', 'waiting'
    ];
    for (const ev of mediaEvents) {
        localPlayer.addEventListener(ev, function(event) {
            // @ts-ignore
            const err = event.target.error;
            const errText = err
                ? ' (code ' + err.code + ')'
                : '';
            debugEl.appendChild(
                elCreateText('div', {}, new Date().toLocaleTimeString() + ' ' + ev + errText)
            );
            while (debugEl.childElementCount > 20) {
                debugEl.firstElementChild.remove();
            }
        });
    }
}

/**
 * Creates the local playback element
 * @param {Event} createEvent triggering event
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function createLocalPlaybackEl(createEvent) {
    createEvent.stopPropagation();
    const el = createEvent.target.nodeName === 'SPAN' ?
        createEvent.target.parentNode :
        createEvent.target;
    const curState = getData(el, 'state');
    elReplaceChild(el,
        elCreateText('span', {"class": ["mi"]}, 'play_arrow')
    );

    //stop playback off old audio element
    const curAudioEl = elGetById('localPlayer');
    // @ts-expect-error
    curAudioEl.pause();
    // @ts-expect-error
    curAudioEl.removeAttribute('src');
    curAudioEl.load();

    elHideId('errorLocalPlayback');
    localPlaybackRetryDelay = localPlaybackRetryDelayMin;
    clearTimeout(localPlaybackRetryTimer);
    localPlaybackRetryTimer = null;

    // remember current settings
    const oldSinkId = features.featLocalPlaybackOutput === true
        ? curAudioEl.sinkId
        : 0;
    // @ts-expect-error
    const oldVolume = curAudioEl.volume;

    //replace old audio element
    const parent = curAudioEl.parentNode;
    curAudioEl.remove();
    /** @type {HTMLAudioElement} */
    // @ts-expect-error
    const localPlayer = elCreateEmpty('audio', {"class": ["mx-4"], "preload": "none", "id": "localPlayer"});
    localPlayer.volume = oldVolume;
    if (features.featLocalPlaybackOutput === true) {
        localPlayer.setSinkId(oldSinkId);
    }
    parent.appendChild(localPlayer);
    if (debugMode === true) {
        attachLocalPlaybackDebugHandler(localPlayer);
    }
    //add event handlers
    localPlayer.addEventListener('canplay', function() {
        logDebug('localPlayer event: canplay');
        elHideId('errorLocalPlayback');
        setData(el, 'state', 'play');
        btnWaiting(el, false);
        elReplaceChild(el,
            elCreateText('span', {"class": ["mi"]}, 'stop')
        );
        localPlaybackRetryDelay = localPlaybackRetryDelayMin;
    });
    localPlayer.addEventListener('timeupdate', function(event) {
        // @ts-expect-error
        if (isNaN(event.target.currentTime)) {
            return;
        }
        // @ts-expect-error
        domCache.localPlayerProgress.textContent = fmtSongDuration(event.target.currentTime);
    });
    if (features.featLocalPlaybackVolume === true) {
        localPlayer.addEventListener('volumechange', function(event) {
            // @ts-expect-error
            elGetById('localPlaybackVolumeBar').value = elGetById('localPlayer').volume;
            elGetById('localPlaybackVolume').textContent = Math.floor(
                // @ts-expect-error
                event.target.volume * 100) + ' %';
        });
    }
    for (const ev of ['error', 'ended']) {
        localPlayer.addEventListener(ev, function(event) {
            // @ts-expect-error
            if (event.target.error &&
                // @ts-expect-error
                event.target.error.code === 3)
            {
                //ignore NS_ERROR_DOM_MEDIA_MEDIASINK_ERR
                return;
            }
            logError('localPlayer event: ' + ev);
            elShowId('errorLocalPlayback');

            if (localPlaybackRetryTimer === null) {
                setData(el, 'state', 'play');
                btnWaiting(el, false);
                elReplaceChild(el,
                    elCreateText('span', {"class": ["mi"]}, 'stop')
                );
                localPlaybackRetryTimer = setTimeout(() => {
                    logWarn('attempting localPlayer retry');
                    elClear(el);
                    btnWaiting(el, true);
                    localPlayer.load();
                    localPlayer.play().catch(err => logError('localPlayer retry failed: ' + err));

                    localPlaybackRetryTimer = null;
                }, localPlaybackRetryDelay);
                localPlaybackRetryDelay = Math.min(localPlaybackRetryDelay * 2, localPlaybackRetryDelayMax);
            }
        });
    }
    if (curState === undefined ||
        curState === 'stop')
    {
        // load and play
        localPlayer.src = settings.partition.streamUri || (getMyMPDuri() + '/stream/' + localSettings.partition);
        localPlayer.play().catch(err => {
            if (err.name !== 'NotAllowedError') {
                return;
            }
            showNotification(tn('Autoplay blocked by browser'), 'player', 'warn');
            btnWaiting(el, false);
            elReplaceChild(el,
                elCreateText('span', {"class": ["mi"]}, 'play_arrow')
            );
        });
        elClear(el);
        btnWaiting(el, true);
        elGetById('localPlaybackVolumeBar').value = localPlayer.volume;
        elGetById('localPlaybackVolume').textContent = Math.round(localPlayer.volume * 100).toString() + ' %';
    }
    else {
        setData(el, 'state', 'stop');
        elClear(domCache.localPlayerProgress);
    }
}
