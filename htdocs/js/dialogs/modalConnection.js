"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalConnection_js */

/**
 * Initialization function for the connection settings elements
 * @returns {void}
 */
function initModalSettingsConnection() {
    // cache for the form field containers
    const forms = {};
    // create the fields
    createForm(settingsConnectionFields, 'modalConnection', forms);
    initElements(elGetById('modalConnection'));
    const form = /** @type {HTMLFormElement} */ (elGetById('modalConnectionForm'));
    submitFormAPI(form, createConnectionSubmission);

    elGetById('modalConnectionMusicDirectorySelect').addEventListener('change', function() {
        const musicDirMode = getSelectValue(this);
        const musicDirInput = elGetById('modalConnectionMusicDirectoryInput');
        if (musicDirMode === 'auto') {
            musicDirInput.value = settings.musicDirectoryValue;
            musicDirInput.setAttribute('readonly', 'readonly');
        }
        else if (musicDirMode === 'none') {
            musicDirInput.value = '';
            musicDirInput.setAttribute('readonly', 'readonly');
        }
        else {
            musicDirInput.value = '';
            musicDirInput.removeAttribute('readonly');
        }
    }, false);

    elGetById('modalConnectionPlaylistDirectorySelect').addEventListener('change', function() {
        const playlistDirMode = getSelectValue(this);
        const playlistDirInput = elGetById('modalConnectionPlaylistDirectoryInput');
        if (playlistDirMode === 'auto') {
            playlistDirInput.value = settings.playlistDirectoryValue;
            playlistDirInput.setAttribute('readonly', 'readonly');
        }
        else if (playlistDirMode === 'none') {
            playlistDirInput.value = '';
            playlistDirInput.setAttribute('readonly', 'readonly');
        }
        else {
            playlistDirInput.value = '';
            playlistDirInput.removeAttribute('readonly');
        }
    }, false);

    elGetById('modalConnection').addEventListener('show.bs.dialog', function() {
        getSettings(function(obj) {
            if (parseSettings(obj) === true) {
                cleanupModalId('modalConnection');
                populateConnectionFrm();
                if (settings.mpdHost !== settings.stickerdbMpdHost ||
                    settings.mpdPort !== settings.stickerdbMpdPort)
                {
                    setCheckboxValueAndCollapseId('modalConnectionStickerdbToggleBtn', 'modalConnectionStickerdbCollapse', true);
                }
                else {
                    setCheckboxValueAndCollapseId('modalConnectionStickerdbToggleBtn', 'modalConnectionStickerdbCollapse', false);
                }
                uiElements.modalConnection.show();
            }
        });
    });
}

/**
 * Creates the MPD connection settings submission
 * @returns {object|null} API submission, or null when local validation fails
 */
function createConnectionSubmission() {
    const settingsParams = {};

    const mpdLocal = elGetById('modalConnectionMpdHostInput').value.indexOf('/') === 0
        ? true
        : false;

    const musicDirectoryEl = elGetById('modalConnectionMusicDirectorySelect');
    const musicDirectory = getSelectValue(musicDirectoryEl);
    if (musicDirectory === 'auto' &&
        mpdLocal === false)
    {
        setIsInvalid(musicDirectoryEl);
        return null;
    }

    const playlistDirectoryEl = elGetById('modalConnectionPlaylistDirectorySelect');
    const playlistDirectory = getSelectValue(playlistDirectoryEl);
    if (playlistDirectory === 'auto' &&
        mpdLocal === false)
    {
        setIsInvalid(playlistDirectoryEl);
        return null;
    }

    const useStickerdbMPDhost = getCheckboxValueId('modalConnectionStickerdbToggleBtn');
    if (useStickerdbMPDhost === false) {
        elGetById('modalConnectionStickerdbMpdHostInput').value = elGetById('modalConnectionMpdHostInput').value;
        elGetById('modalConnectionStickerdbMpdPortInput').value = elGetById('modalConnectionMpdPortInput').value;
        elGetById('modalConnectionStickerdbMpdPassInput').value = elGetById('modalConnectionMpdPassInput').value;
        elGetById('modalConnectionStickerdbMpdTimeoutInput').value = elGetById('modalConnectionMpdTimeoutInput').value;
        elGetById('modalConnectionStickerdbMpdKeepaliveInput').value = elGetById('modalConnectionMpdKeepaliveInput').value;
    }

    if (formToJson('modalConnection', settingsParams, settingsConnectionFields) === true) {
        if (musicDirectory === 'custom') {
            settingsParams.musicDirectory = elGetById('modalConnectionMusicDirectoryInput').value;
        }
        else {
            settingsParams.musicDirectory = musicDirectory;
        }
        if (playlistDirectory === 'custom') {
            settingsParams.playlistDirectory = elGetById('modalConnectionPlaylistDirectoryInput').value;
        }
        else {
            settingsParams.playlistDirectory = playlistDirectory;
        }
        if (settingsParams.mpdBinarylimit !== null) {
            settingsParams.mpdBinarylimit = settingsParams.mpdBinarylimit * 1024;
        }
        if (settingsParams.mpdTimeout !== null) {
            settingsParams.mpdTimeout = settingsParams.mpdTimeout * 1000;
        }
        if (settingsParams.stickerdbMpdTimeout !== null) {
            settingsParams.stickerdbMpdTimeout = settingsParams.stickerdbMpdTimeout * 1000;
        }
        return {
            "requests": [{
                "partition": "default",
                "method": "MYMPD_API_CONNECTION_SAVE",
                "params": settingsParams
            }],
            "errorPrefix": "modalConnection",
            "onSuccess": function() {
                getSettings(parseSettings);
            }
        };
    }
    return null;
}

/**
 * Populates the connection modal
 * @returns {void}
 */
function populateConnectionFrm() {
    jsonToForm(settings, settingsConnectionFields, 'modalConnection');
    elGetById('modalConnectionMpdTimeoutInput').value = settings.mpdTimeout / 1000;
    elGetById('modalConnectionStickerdbMpdTimeoutInput').value = settings.stickerdbMpdTimeout / 1000;
    elGetById('modalConnectionMpdBinarylimitInput').value = settings.mpdBinarylimit / 1024;

    if (settings.musicDirectory === 'auto') {
        elGetById('modalConnectionMusicDirectorySelect').value = settings.musicDirectory;
        elGetById('modalConnectionMusicDirectoryInput').value = settings.musicDirectoryValue !== undefined
            ? settings.musicDirectoryValue
            : '';
        elGetById('modalConnectionMusicDirectoryInput').setAttribute('readonly', 'readonly');
    }
    else if (settings.musicDirectory === 'none') {
        elGetById('modalConnectionMusicDirectorySelect').value = settings.musicDirectory;
        elGetById('modalConnectionMusicDirectoryInput').value = '';
        elGetById('modalConnectionMusicDirectoryInput').setAttribute('readonly', 'readonly');
    }
    else {
        elGetById('modalConnectionMusicDirectorySelect').value = 'custom';
        elGetById('modalConnectionMusicDirectoryInput').value = settings.musicDirectoryValue;
        elGetById('modalConnectionMusicDirectoryInput').removeAttribute('readonly');
    }

    if (settings.musicDirectoryValue === '' &&
        settings.musicDirectory !== 'none')
    {
        elShowId('modalConnectionMusicDirectoryWarn');
    }
    else {
        elHideId('modalConnectionMusicDirectoryWarn');
    }

    if (features.featPlaylistDirAuto === false &&
        settings.playlistDirectory === 'auto')
    {
        settings.playlistDirectory = 'none';
    }

    if (settings.playlistDirectory === 'auto') {
        elGetById('modalConnectionPlaylistDirectorySelect').value = settings.playlistDirectory;
        elGetById('modalConnectionPlaylistDirectoryInput').value =  settings.playlistDirectoryValue !== undefined
            ? settings.playlistDirectoryValue
            : '';
        elGetById('modalConnectionPlaylistDirectoryInput').setAttribute('readonly', 'readonly');
    }
    else if (settings.playlistDirectory === 'none') {
        elGetById('modalConnectionPlaylistDirectorySelect').value = settings.playlistDirectory;
        elGetById('modalConnectionPlaylistDirectoryInput').value = '';
        elGetById('modalConnectionPlaylistDirectoryInput').setAttribute('readonly', 'readonly');
    }
    else {
        elGetById('modalConnectionPlaylistDirectorySelect').value = 'custom';
        elGetById('modalConnectionPlaylistDirectoryInput').value = settings.playlistDirectoryValue;
        elGetById('modalConnectionPlaylistDirectoryInput').removeAttribute('readonly');
    }

    if (settings.playlistDirectoryValue === '' &&
        settings.playlistDirectory !== 'none')
    {
        elShowId('modalConnectionPlaylistDirectoryWarn');
    }
    else {
        elHideId('modalConnectionPlaylistDirectoryWarn');
    }
}
