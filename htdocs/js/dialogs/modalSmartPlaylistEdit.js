"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalSmartPlaylistEdit_js */

/**
 * Shows the settings of the smart playlist
 * @param {string} plist smart playlist name
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function showSmartPlaylist(plist) {
    sendAPI("MYMPD_API_SMARTPLS_GET", {
        "plist": plist
    }, parseSmartPlaylist, false);
}

/**
 * Populates a select element with available song sticker names.
 * @param {string} selected Name to mark as selected
 * @param {string} selectElId Id of the select element to populate
 * @returns {void}
 */
function updateSongStickerNames(selected, selectElId) {
    const selectEl = elGetById(selectElId);
    elClear(selectEl);
    for (const name of stickerListSongs) {
        const opt = elCreateTextTn('option', {'value': name}, name);
        if (selected === name) {
            opt.setAttribute('selected', 'selected');
        }
        selectEl.appendChild(opt);
    }
    if (features.featStickerAdv === true) {
        sendAPI("MYMPD_API_STICKER_NAMES", {
            "type": "song",
            "searchstr": ""
        }, function(obj) {
            selectEl.appendChild(elCreateEmpty('hr', {}));
            for (const name of obj.result.data) {
                const opt = elCreateText('option', {'value': name}, name);
                if (selected === name) {
                    opt.setAttribute('selected', 'selected');
                }
                selectEl.appendChild(opt);
            }
        }, false);
    }
}

/**
 * Parses the MYMPD_API_SMARTPLS_GET jsonrpc response
 * @param {object} obj jsonrpc response
 * @returns {void}
 */
function parseSmartPlaylist(obj) {
    elGetById('modalSmartPlaylistEditPlistInput').value = obj.result.plist;
    elGetById('modalSmartPlaylistEditTypeInput').value = tn(obj.result.type);
    elGetById('modalSmartPlaylistEditSortInput').value = obj.result.sort;
    elGetById('modalSmartPlaylistEditMaxentriesInput').value = obj.result.maxentries;
    setDataId('modalSmartPlaylistEditTypeInput', 'value', obj.result.type);
    setCheckboxValueId('modalSmartPlaylistEditSortdescInput', obj.result.sortdesc);

    elHideId('modalSmartPlaylistEditTypeSearch');
    elHideId('modalSmartPlaylistEditTypeSticker');
    elHideId('modalSmartPlaylistEditTypeNewest');

    switch(obj.result.type) {
        case 'search':
            elShowId('modalSmartPlaylistEditTypeSearch');
            elGetById('modalSmartPlaylistEditExpressionInput').value = obj.result.expression;
            elHideId('modalSmartPlaylistEditSortInputSticker');
            break;
        case 'sticker':
            updateSongStickerNames(obj.result.sticker, 'modalSmartPlaylistEditStickerInput');
            elShowId('modalSmartPlaylistEditTypeSticker');
            elGetById('modalSmartPlaylistEditValueInput').value = obj.result.value;
            elGetById('modalSmartPlaylistEditOpInput').value = obj.result.op;
            elShowId('modalSmartPlaylistEditSortInputSticker');
            break;
        case 'newest':
            elShowId('modalSmartPlaylistEditTypeNewest');
            elGetById('modalSmartPlaylistEditTimerangeInput').value = obj.result.timerange / 24 / 60 / 60;
            elHideId('modalSmartPlaylistEditSortInputSticker');
            break;
        default:
            logError('Invalid smart playlist type: ' + obj.result.type);
    }
    cleanupModalId('modalSmartPlaylistEdit');
    initModalSmartPlaylistEdit();
    uiElements.modalSmartPlaylistEdit.show();
}

/**
 * Initializes the smart playlist form once it is populated.
 * @returns {void}
 */
function initModalSmartPlaylistEdit() {
    const form = /** @type {HTMLFormElement} */ (elGetById('modalSmartPlaylistEditForm'));
    if (form.dataset.submitFormApi === 'true') {
        return;
    }
    form.dataset.submitFormApi = 'true';
    submitFormAPI(form, createSmartPlaylistSubmission);
}

/**
 * Creates the smart playlist save request.
 * @returns {object|null} API submission or null when client validation fails
 */
function createSmartPlaylistSubmission() {
    const name = elGetById('modalSmartPlaylistEditPlistInput').value;
    const type = getDataId('modalSmartPlaylistEditTypeInput', 'value');
    const sort = getSelectValueId('modalSmartPlaylistEditSortInput');
    const sortdesc = getCheckboxValueId('modalSmartPlaylistEditSortdescInput');
    const maxentriesEl = elGetById('modalSmartPlaylistEditMaxentriesInput');
    const maxentries = Number(maxentriesEl.value);
    if (maxentriesEl.value.trim() === '') {
        setIsInvalid(maxentriesEl);
        return null;
    }

    let request;
    switch(type) {
        case 'search':
            request = {
                "method": "MYMPD_API_SMARTPLS_SEARCH_SAVE",
                "params": {
                    "plist": name,
                    "expression": elGetById('modalSmartPlaylistEditExpressionInput').value,
                    "sort": sort,
                    "sortdesc": sortdesc,
                    "maxentries": maxentries
                }
            };
            break;
        case 'sticker':
            request = {
                "method": "MYMPD_API_SMARTPLS_STICKER_SAVE",
                "params": {
                    "plist": name,
                    "sticker": getSelectValueId('modalSmartPlaylistEditStickerInput'),
                    "value": elGetById('modalSmartPlaylistEditValueInput').value,
                    "op": getSelectValueId('modalSmartPlaylistEditOpInput'),
                    "sort": sort,
                    "sortdesc": sortdesc,
                    "maxentries": maxentries
                }
            };
            break;
        case 'newest': {
            const timerange = elGetById('modalSmartPlaylistEditTimerangeInput').value;
            request = {
                "method": "MYMPD_API_SMARTPLS_NEWEST_SAVE",
                "params": {
                    "plist": name,
                    "timerange": Number(timerange) * 60 * 60 * 24,
                    "sort": sort,
                    "sortdesc": sortdesc,
                    "maxentries": maxentries
                }
            };
            break;
        }
        default:
            elGetById('modalSmartPlaylistEditTypeInput').classList.add("is-invalid");
            return null;
    }
    return {
        "errorPrefix": 'modalSmartPlaylistEdit',
        "requests": [request]
    };
}

/**
 * Legacy direct save entry point; the modal Save button submits its form.
 * @param {Element} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function saveSmartPlaylist(target) {
    cleanupModalId('modalSmartPlaylistEdit');
    const submission = createSmartPlaylistSubmission();
    if (submission === null) {
        return;
    }
    btnWaiting(target, true);
    const request = submission.requests[0];
    sendAPI(request.method, request.params, modalClose, true);
}

/**
 * Adds a default smart playlist
 * @param {string} type one of mostPlayed, newest, bestRated
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function addSmartpls(type) {
    const obj = {"jsonrpc": "2.0", "id": 0, "result": {
        "method": "MYMPD_API_SMARTPLS_GET",
        "sort": "",
        "sortdesc": false,
        "maxentries": 0
    }};
    switch(type) {
        case 'mostPlayed':
            obj.result.plist = settings.smartplsPrefix + (settings.smartplsPrefix !== '' ? '-' : '') + 'mostPlayed';
            obj.result.type = 'sticker';
            obj.result.sticker = 'playCount';
            obj.result.value = 10;
            if (features.featStickerAdv === true) {
                obj.result.op = 'gt';
                obj.result.sort = 'value_int';
            }
            else {
                obj.result.op = '=';
            }
            break;
        case 'bestRated':
            obj.result.plist = settings.smartplsPrefix + (settings.smartplsPrefix !== '' ? '-' : '') + 'bestRated';
            obj.result.type = 'sticker';
            obj.result.sticker = 'like';
            obj.result.value = 2;
            obj.result.op = '=';
            break;
        case 'mostStars':
            obj.result.plist = settings.smartplsPrefix + (settings.smartplsPrefix !== '' ? '-' : '') + 'mostStars';
            obj.result.type = 'sticker';
            obj.result.sticker = 'rating';
            obj.result.value = 5;
            if (features.featStickerAdv === true) {
                obj.result.op = 'gt';
                obj.result.sort = 'value_int';
            }
            else {
                obj.result.op = '=';
            }
            break;
        case 'newest':
            obj.result.plist = settings.smartplsPrefix + (settings.smartplsPrefix !== '' ? '-' : '') + 'newestSongs';
            obj.result.type = 'newest';
            //14 days
            obj.result.timerange = 1209600;
            break;
        case 'sticker':
            obj.result.plist = settings.smartplsPrefix + (settings.smartplsPrefix !== '' ? '-' : '') + 'sticker';
            obj.result.type = 'sticker';
            obj.result.sticker = 'elapsed';
            obj.result.value = '';
            obj.result.op = '=';
            break;
        default:
            logError('Invalid smart playlist type: ' + type);
            return;
    }
    parseSmartPlaylist(obj);
}
