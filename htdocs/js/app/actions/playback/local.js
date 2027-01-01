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
            let stream;
            try {
                stream = await navigator.mediaDevices.getUserMedia({audio: true});
                const devices = await navigator.mediaDevices.enumerateDevices();
                const audioOutputs = devices.filter(
                    (device) => device.kind === 'audiooutput' && device.deviceId !== 'default'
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
                localPlayerDeviceSelectEl.value = elGetById('localPlayer').sinkId;
            }
            catch(err) {
                logError('Could not enumerate local playback output devices', err);
            }
            finally {
                if (stream !== undefined) {
                    stream.getTracks().forEach((track) => track.stop());
                }
            }
        }, false);

        localPlayerDeviceSelectEl.addEventListener('change', async () => {
            const localPlayer = elGetById('localPlayer');
            try {
                await localPlayer.setSinkId(getSelectValue(localPlayerDeviceSelectEl));
            }
            catch(err) {
                logError('Could not set local playback output device', err);
                localPlayerDeviceSelectEl.value = localPlayer.sinkId;
            }
        });
    }
}

/**
 * Calculates the next local playback volume, clamped to its supported range.
 * @param {string | number} volume Current volume value.
 * @param {string} direction Direction, up or down.
 * @returns {number} Adjusted volume between zero and one.
 */
function calculateLocalPlaybackVolume(volume, direction) {
    const increment = direction === 'up'
        ? 0.1
        : -0.1;
    return Math.max(0, Math.min(1, Number(volume) + increment));
}

/**
 * Changes the local volume by +/-10%
 * @param {string} dir direction, up or down
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function localPlaybackVolumeStep(dir) {
    const volumeBar = elGetById('localPlaybackVolumeBar');
    const newValue = calculateLocalPlaybackVolume(volumeBar.value, dir);
    volumeBar.value = newValue;
    setLocalPlaybackVolume(newValue);
    domCache.localPlaybackVolumeBarInstance.update();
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
 * Logs the media events of the local playback element.
 * @param {HTMLAudioElement} localPlayer the local playback element
 * @returns {void}
 */
function attachMediaEventDebugLogger(localPlayer) {
    const mediaEvents = [
        'abort', 'canplay', 'canplaythrough', 'emptied',
        'ended', 'error',
        'pause', 'play', 'playing',
        'stalled', 'volumechange', 'waiting'
    ];
    for (const ev of mediaEvents) {
        localPlayer.addEventListener(ev, function(event) {
            // @ts-expect-error
            const err = event.target.error;
            const errText = err
                ? ' (code: ' + err.code + ')'
                : '';
            logDebug('localPlayer: ' + ev + errText);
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
        elCreateIcon('span', {"class": ["myMPDicon"]}, 'play-fill')
    );

    //stop playback off old audio element
    const curAudioEl = elGetById('localPlayer');
    // @ts-expect-error
    curAudioEl.pause();
    curAudioEl.removeAttribute('src');
    // @ts-expect-error
    curAudioEl.load();

    elHideId('errorLocalPlayback');
    localPlaybackRetryDelay = localPlaybackRetryDelayMin;
    clearTimeout(localPlaybackRetryTimer);
    localPlaybackRetryTimer = null;

    // remember current settings
    const oldSinkId = features.featLocalPlaybackOutput === true
        ? curAudioEl.sinkId
        : '';
    // @ts-expect-error
    const oldVolume = curAudioEl.volume;

    //replace old audio element
    const parent = curAudioEl.parentNode;
    curAudioEl.remove();
    /** @type {HTMLAudioElement} */
    // @ts-expect-error
    const localPlayer = elCreateEmpty('audio', {"class": ["mx-7"], "preload": "none", "id": "localPlayer"});
    localPlayer.volume = oldVolume;
    parent.appendChild(localPlayer);
    attachMediaEventDebugLogger(localPlayer);
    //add event handlers
    localPlayer.addEventListener('canplay', function() {
        elHideId('errorLocalPlayback');
        setData(el, 'state', 'play');
        btnWaiting(el, false);
        elReplaceChild(el,
            elCreateIcon('span', {"class": ["myMPDicon"]}, 'stop')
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
                    elCreateIcon('span', {"class": ["myMPDicon"]}, 'stop')
                );
                localPlaybackRetryTimer = setTimeout(() => {
                    logWarn('attempting localPlayer retry');
                    elClear(el);
                    btnWaiting(el, true);
                    localPlayer.load();
                    localPlayer.play().catch(err => {
                        logError('localPlayer retry failed', err);
                        setData(el, 'state', 'stop');
                        btnWaiting(el, false);
                        elReplaceChild(el,
                            elCreateIcon('span', {"class": ["myMPDicon"]}, 'play-fill')
                        );
                    });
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
        elClear(el);
        btnWaiting(el, true);
        elGetById('localPlaybackVolumeBar').value = localPlayer.volume;
        elGetById('localPlaybackVolume').textContent = Math.round(localPlayer.volume * 100).toString() + ' %';
        const startLocalPlayback = async () => {
            if (features.featLocalPlaybackOutput === true && oldSinkId !== '') {
                try {
                    await localPlayer.setSinkId(oldSinkId);
                }
                catch(err) {
                    logWarn('Could not restore local playback output device', err);
                }
            }
            localPlayer.src = settings.partition.streamUri || (getMyMPDuri() + '/stream/' + localSettings.partition);
            try {
                await localPlayer.play();
            }
            catch(err) {
                const errorName = typeof err === 'object' && err !== null && 'name' in err
                    ? String(err.name)
                    : '';
                if (errorName === 'NotAllowedError') {
                    showNotification(tn('Autoplay blocked by browser'), 'player', 'warn');
                }
                else {
                    logError('localPlayer play failed', err);
                }
                btnWaiting(el, false);
                elReplaceChild(el,
                    elCreateIcon('span', {"class": ["myMPDicon"]}, 'play-fill')
                );
            }
        };
        startLocalPlayback();
    }
    else {
        setData(el, 'state', 'stop');
        elClear(domCache.localPlayerProgress);
    }
}
