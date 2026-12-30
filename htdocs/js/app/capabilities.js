"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module features_js */

/**
 * Sets the features object accordingly to the backend features and settings
 * @returns {void}
 */
function setFeatures() {
    //web ui features
    features.featAdvAlbum = settings.albumMode === 'adv';
    features.featCacert = settings.features.featCacert;
    features.featVolumeLevel = settings.webuiSettings.footerVolumeLevel;
    features.featScripting = settings.webuiSettings.enableScripting && settings.features.featScripting;
    features.featTimer = settings.webuiSettings.enableTimer;
    features.featMediaSession = settings.webuiSettings.mediaSession && detectFeatureMediaSession();
    features.featMediaSessionSetPositionState = detectFeatureMediaSessionSetPositionState();
    features.featFooterNotifications = settings.webuiSettings.footerNotifications;
    features.featSession = settings.pin;
    features.featFooterAudioFormat = settings.webuiSettings.footerAudioFormat;
    features.featWebradioDB = settings.features.featWebradioDB;
    features.viewTitle = settings.webuiSettings.viewTitles;
    //stickers config value
    features.featStickersEnabled = settings.features.featStickersEnabled;
    features.featBackButton = settings.webuiSettings.showBackButton;

    features.featPagination = settings.webuiSettings.endlessScroll === false
        ? true
        : false;

    //Local playback features
    features.featLocalPlayback = settings.webuiSettings.enableLocalPlayback
        ? settings.partition.mpdStreamPort > 0 || settings.partition.streamUri.length > 0
            ? true
            : false
        : false;
    features.featLocalPlaybackOutput = detectFeatureLocalPlaybackOutput();
    features.featLocalPlaybackVolume = userAgentData.isSafari === true && userAgentData.isMobile === true
        ? false
        : true;

    //mpd features
    if (settings.partition.mpdConnected === true) {
        features.featLibrary = settings.features.featLibrary;
        features.featLyrics = settings.webuiSettings.enableLyrics
            ? settings.features.featLibrary
            : false;
        features.featMounts = settings.webuiSettings.enableMounts
            ? settings.features.featMounts
            : false;
        features.featNeighbors = settings.webuiSettings.enableMounts
            ? settings.features.featNeighbors
            : false;
        features.featPartitions = settings.webuiSettings.enablePartitions;
        features.featPlaylists = settings.features.featPlaylists;
        features.featSmartplsAvailable = settings.features.featPlaylists && settings.features.featTags;
        features.featSmartpls = settings.features.featPlaylists && settings.features.featTags
            ? settings.smartpls
            : false;
        features.featStickers = settings.features.featStickers;
        features.featTags = settings.features.featTags;
        features.featFingerprint = settings.features.featFingerprint;
        features.featAdvqueue = settings.features.featAdvqueue;
        features.featConsumeOneshot = settings.features.featConsumeOneshot;
        features.featPlaylistDirAuto = settings.features.featPlaylistDirAuto;
        features.featStartsWith = settings.features.featStartsWith;
        features.featPcre = settings.features.featPcre;
        features.featPcreOrStartsWith = settings.features.featPcre || settings.features.featStartsWith;
        features.featLike = features.featStickers && settings.webuiSettings.feedback === 'like';
        features.featRating = features.featStickers && settings.webuiSettings.feedback === 'rating';
        features.featDbAdded = settings.features.featDbAdded;
        features.featStickerAdv  = features.featStickers && settings.features.featStickerAdv;
        features.featStringnormalization = settings.features.featStringnormalization;
        features.featMoveOutput = settings.features.featMoveOutput && features.featPartitions;
    }
}

/**
 * Shows or hides feature related elements
 * @returns {void}
 */
function applyFeatures() {
    //show or hide elements
    for (const feature in features) {
        const featureClass = 'myMPD' + feature.charAt(0).toLowerCase() + feature.slice(1);
        const featureEls = document.querySelectorAll('.' + featureClass);
        let displayValue = features[feature] === true
            ? ''
            : 'none';
        for (const el of featureEls) {
            el.style.display = displayValue;
        }
        const notfeatureClass = 'myMPDnot' + feature.charAt(0).toUpperCase() + feature.slice(1);
        const notfeatureEls = document.querySelectorAll('.' + notfeatureClass);
        displayValue = features[feature] === true
            ? 'none'
            : '';
        for (const el of notfeatureEls) {
            el.style.display = displayValue;
        }
    }

    if (features.featScripting === false &&
        features.featTimer === false)
    {
        elHideId('mainMenuDividerFeatures');
    } else {
        elShowId('mainMenuDividerFeatures');
    }
}

/**
 * Detects support for local playback device selection
 * @returns {boolean} true if supported, else false
 */
function detectFeatureLocalPlaybackOutput() {
    const mediaDevices = navigator.mediaDevices;
    if (window.isSecureContext === true &&
        mediaDevices !== undefined &&
        mediaDevices !== null &&
        typeof mediaDevices.getUserMedia === 'function' &&
        typeof mediaDevices.enumerateDevices === 'function' &&
        typeof HTMLAudioElement.prototype.setSinkId === 'function')
    {
        logDebug('Enabling local playback output selection');
        return true;
    }
    logDebug('Disabling local playback output selection');
    return false;
}

/**
 * Checks for support of the media session api
 * @returns {boolean} true if media session api is supported, else false
 */
function detectFeatureMediaSession() {
    const mediaSession = navigator.mediaSession;
    return mediaSession !== null &&
        typeof mediaSession === 'object' &&
        typeof mediaSession.setActionHandler === 'function' &&
        typeof MediaMetadata === 'function';
}

/**
 * Checks for support of the media session api setPositionState method
 * @returns {boolean} true if supported, else false
 */
function detectFeatureMediaSessionSetPositionState() {
    const mediaSession = navigator.mediaSession;
    return mediaSession !== null &&
        typeof mediaSession === 'object' &&
        typeof mediaSession.setPositionState === 'function';
}
