"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalPlaylistAddTo_js */

/**
 * Initializes the playlist elements
 * @returns {void}
 */
function initModalPlaylistAddTo() {
    const form = /** @type {HTMLFormElement} */ (elGetById('modalPlaylistAddToForm'));
    submitFormAPI(form, createPlaylistAddToSubmission);
    setDataId('modalPlaylistAddToPlistInput', 'cb-filter', 'filterPlaylistsSelect');
    setDataId('modalPlaylistAddToPlistInput', 'cb-filter-options', [1, 'modalPlaylistAddToPlistInput']);
}

/**
 * Shows the add to playlist modal
 * @param {string} type one off album, disc, search, song, stream, searchdir
 * @param {Array} entities entities to add
 * @param {Array} [entityNames] entity names to add (only for display)
 * @returns {void}
 */
function showAddToPlaylist(type, entities, entityNames) {
    cleanupModalId('modalPlaylistAddTo');
    setDataId('modalPlaylistAddToUrisInput', 'type', type);
    setDataId('modalPlaylistAddToUrisInput', 'entities', entities);
    elGetById('modalPlaylistAddToPlistInput').value = '';
    elGetById('modalPlaylistAddToPlistInput').filterInput.value = '';
    elGetById('modalPlaylistAddToPosAppend').checked = true;
    elGetById('modalPlaylistAddToUrisInput').value = '';
    if (entities.length === 0) {
        // manual add a stream
        toggleAddToPlaylistFrm(elGetById('modalPlaylistAddToQueueBtn'));
        elShowId('modalPlaylistAddToAddStreamFrm');
        elHideId('modalPlaylistAddToSrcRow');
        elGetById('addToPlaylistCaption').textContent = tn('Add stream');
    }
    else {
        // add to playlist
        toggleAddToPlaylistFrm(elGetById('modalPlaylistAddToPlaylistBtn'));
        elHideId('modalPlaylistAddToAddStreamFrm');
        elShowId('modalPlaylistAddToSrcRow');
        const names = [];
        if (entityNames !== undefined &&
            entityNames.length > 0)
        {
            names.push(... entityNames);
        }
        else if (type === 'searchdir') {
            names.push(tn('Path') + ': ' + entities[0]);
            if (entities[1] !== '') {
                names.push(tn('Search') + ': ' + entities[1]);
            }
        }
        else if (type === 'search') {
            names.push(tn('Search') + ': ' + entities[0]);
        }
        else {
            for (const entity of entities) {
                names.push(basename(entity, true));
            }
        }
        populateEntities('modalPlaylistAddToSrc', names);
        elGetById('addToPlaylistCaption').textContent = tn('Add to playlist');
    }
    if (features.featPlaylists) {
        filterPlaylistsSelect(1, 'modalPlaylistAddToPlistInput', '', '');
    }
    uiElements.modalPlaylistAddTo.show();
}

/**
 * Toggles the view in the add to playlist modal
 * @param {EventTarget} target event target
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function toggleAddToPlaylistFrm(target) {
    toggleBtnGroup(target);
    if (target.getAttribute('id') === 'modalPlaylistAddToPlaylistBtn') {
        //add to playlist
        elShowId('modalPlaylistAddToPlaylistFrm');
        elShowId('modalPlaylistAddToPosInsertFirstRow');
        elHideId('modalPlaylistAddToPosInsertRow');
        elHideId('modalPlaylistAddToPosAppendPlayRow');
        elHideId('modalPlaylistAddToPosReplacePlayRow');
    }
    else {
        //add to queue
        elHideId('modalPlaylistAddToPlaylistFrm');
        elHideId('modalPlaylistAddToPosInsertFirstRow');
        elShowId('modalPlaylistAddToPosInsertRow');
        elShowId('modalPlaylistAddToPosAppendPlayRow');
        elShowId('modalPlaylistAddToPosReplacePlayRow');
    }
}

/**
 * Builds the selected playlist or queue insertion request.
 * @returns {object|null} API submission, or null when the selected action is invalid.
 */
function createPlaylistAddToSubmission() {
    const type = getDataId('modalPlaylistAddToUrisInput', 'type');
    const entities = [...getDataId('modalPlaylistAddToUrisInput', 'entities')];
    const mode = getRadioBoxValueId('modalPlaylistAddToPos');
    if (type === 'stream' && entities.length === 0) {
        entities.push(elGetById('modalPlaylistAddToUrisInput').value);
    }

    const addToPlaylist = elGetById('modalPlaylistAddToPlaylistFrm').classList.contains("d-none") === false;
    let request = null;
    if (addToPlaylist === true) {
        const playlist = elGetById('modalPlaylistAddToPlistInput').value;
        switch(mode) {
            case 'append':
                request = createPlaylistAppendRequest(type, entities, playlist);
                break;
            case 'insertFirst':
                request = createPlaylistInsertRequest(type, entities, playlist, 0);
                break;
            case 'replace':
                request = createPlaylistReplaceRequest(type, entities, playlist);
                break;
            default:
                logError('Invalid mode: ' + mode);
        }
    }
    else {
        switch(mode) {
            case 'append':
                request = createQueueAppendRequest(type, entities, false);
                break;
            case 'appendPlay':
                request = createQueueAppendRequest(type, entities, true);
                break;
            case 'insertAfterCurrent':
                request = createQueueInsertRequest(type, entities, 0, 1, false);
                break;
            case 'insertPlayAfterCurrent':
                request = createQueueInsertRequest(type, entities, 0, 1, true);
                break;
            case 'replace':
                request = createQueueReplaceRequest(type, entities, false);
                break;
            case 'replacePlay':
                request = createQueueReplaceRequest(type, entities, true);
                break;
            default:
                logError('Invalid mode: ' + mode);
        }
    }
    if (request === null) {
        return null;
    }
    return {
        "errorPrefix": 'modalPlaylistAddTo',
        "requests": [request]
    };
}
