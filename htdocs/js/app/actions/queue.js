"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module queue_js */

/**
 * Clears the queue after confirmation
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function clearQueue() {
    showConfirm(tn('Do you really want to clear the queue?'), tn('Clear'), function() {
        sendAPI("MYMPD_API_QUEUE_CLEAR", {}, null, false);
    });
}

/**
 * Crops the queue after confirmation
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function cropQueue() {
    showConfirm(tn('Do you really want to crop the queue?'), tn('Crop'), function() {
        sendAPI("MYMPD_API_QUEUE_CROP", {}, null, false);
    });
}

/**
 * Removes a song range from the queue
 * @param {number} start start of the range (including)
 * @param {number} end end of the range (excluding), -1 for open end
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function removeFromQueueRange(start, end) {
    sendAPI("MYMPD_API_QUEUE_RM_RANGE", {
        "start": start,
        "end": end
    }, null, false);
}

/**
 * Removes song ids from the queue
 * @param {Array} ids MPD queue song ids
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function removeFromQueueIDs(ids) {
    sendAPI("MYMPD_API_QUEUE_RM_IDS", {
        "songIds": ids
    }, null, false);
}

/**
 * Moves a entry in the queue
 * @param {number} from from position
 * @param {number} to to position
 * @returns {void}
 */
function queueMoveSong(from, to) {
    sendAPI("MYMPD_API_QUEUE_MOVE_POSITION", {
        "from": from,
        "to": to
    }, null, false);
}

/**
 * Plays the selected song(s) after the current song.
 * Sets the priority if MPD is in random mode, else moves the song(s) after current playing song.
 * @param {Array} songIds current playing song ids
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function playAfterCurrent(songIds) {
    if (settings.partition.random === false) {
        //not in random mode - move song after current playing song
        sendAPI("MYMPD_API_QUEUE_MOVE_RELATIVE", {
            "songIds": songIds,
            "to": 0,
            "whence": 1
        }, null, false);
    }
    else {
        //in random mode - set song priority
        sendAPI("MYMPD_API_QUEUE_PRIO_SET_HIGHEST", {
            "songIds": songIds
        }, null, false);
    }
}


/**
 * Appends an element to the queue
 * @param {string} type element type: song, dir, stream, plist, smartpls, webradio, search, album, disc, work, searchdir
 * @param {Array} uris element uris
 * @param {Function} [callback] callback function
 * @returns {void}
 */
function appendQueue(type, uris, callback) {
    _appendQueue(type, uris, false, callback);
}

/**
 * Appends an element to the queue and plays it
 * @param {string} type element type: song, dir, stream, plist, smartpls, webradio, search, album, disc, work, searchdir
 * @param {Array} uris element uris
 * @param {Function} [callback] callback function
 * @returns {void}
 */
function appendPlayQueue(type, uris, callback) {
    _appendQueue(type, uris, true, callback);
}

/**
 * Appends elements to the queue
 * @param {string} type element type: song, dir, stream, plist, smartpls, webradio, search, album, disc, work, searchdir
 * @param {Array} uris element uris
 * @param {boolean} play true = play added entry, false = append only
 * @returns {object|null} API request, or null for an unsupported type
 */
function createQueueAppendRequest(type, uris, play) {
    if (type === 'webradio') {
        uris = getRadioFavoriteUris(uris);
    }
    switch(type) {
        case 'searchdir':
            return {
                "method": "MYMPD_API_QUEUE_APPEND_SEARCH",
                "params": {
                    "expression": createBaseSearchExpression(uris[0], uris[1]),
                    "sort": uris[2],
                    "sortdesc": uris[3],
                    "play": play
                }
            };
        case 'song':
        case 'dir':
        case 'stream':
            return {
                "method": "MYMPD_API_QUEUE_APPEND_URIS",
                "params": {"uris": uris, "play": play}
            };
        case 'plist':
        case 'smartpls':
        case 'webradio':
            return {
                "method": "MYMPD_API_QUEUE_APPEND_PLAYLISTS",
                "params": {"plists": uris, "play": play}
            };
        case 'search':
            //search is limited to one at a time
            return {
                "method": "MYMPD_API_QUEUE_APPEND_SEARCH",
                "params": {
                    "expression": uris[0],
                    "sort": uris[1],
                    "sortdesc": uris[2],
                    "play": play
                }
            };
        case 'album':
            return {
                "method": "MYMPD_API_QUEUE_APPEND_ALBUMS",
                "params": {"albumids": uris, "play": play}
            };
        case 'disc':
        case 'work':
            //disc is limited to one at a time
            return {
                "method": "MYMPD_API_QUEUE_APPEND_ALBUM_TAG",
                "params": {
                    "albumid": uris[0],
                    "tag": type,
                    "value": uris[1].toString(),
                    "play": play
                }
            };
        default:
            logError('Invalid type: ' + type);
            return null;
    }
}

/**
 * Appends an element to the queue using the generated API request.
 * @param {string} type element type
 * @param {Array} uris element identifiers
 * @param {boolean} play whether to play the added entry
 * @param {Function} [callback] response callback
 * @returns {void}
 */
function _appendQueue(type, uris, play, callback) {
    const request = createQueueAppendRequest(type, uris, play);
    if (request !== null) {
        sendAPI(request.method, request.params, callback ?? null, true);
    }
}

/**
 * Inserts the element after the current playing song
 * @param {string} type element type: song, dir, stream, plist, smartpls, webradio, search, album, disc, work, searchdir
 * @param {Array} uris element uris
 * @param {Function} [callback] callback function
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function insertAfterCurrentQueue(type, uris, callback) {
    insertQueue(type, uris, 0, 1, false, callback);
}

/**
 * Inserts the element after the current playing song
 * @param {string} type element type: song, dir, stream, plist, smartpls, webradio, search, album, disc, work, searchdir
 * @param {Array} uris element uris
 * @param {Function} [callback] callback function
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function insertPlayAfterCurrentQueue(type, uris, callback) {
    insertQueue(type, uris, 0, 1, true, callback);
}

/**
 * Inserts elements into the queue
 * @param {string} type element type: song, dir, stream, plist, smartpls, webradio, search, album, disc, work, searchdir
 * @param {Array} uris element uris
 * @param {number} to position to insert
 * @param {number} whence how to interpret the to parameter: 0 = absolute, 1 = after, 2 = before current song
 * @param {boolean} play true = play added entry, false = insert only
 * @returns {object|null} API request, or null for an unsupported type
 */
function createQueueInsertRequest(type, uris, to, whence, play) {
    if (type === 'webradio') {
        uris = getRadioFavoriteUris(uris);
    }
    const position = {"to": to, "whence": whence, "play": play};
    switch(type) {
        case 'searchdir':
            return {
                "method": "MYMPD_API_QUEUE_INSERT_SEARCH",
                "params": {
                    "expression": createBaseSearchExpression(uris[0], uris[1]),
                    ...position,
                    "sort": uris[2],
                    "sortdesc": uris[3]
                }
            };
        case 'song':
        case 'dir':
        case 'stream':
            return {
                "method": "MYMPD_API_QUEUE_INSERT_URIS",
                "params": {"uris": uris, ...position}
            };
        case 'plist':
        case 'smartpls':
        case 'webradio':
            return {
                "method": "MYMPD_API_QUEUE_INSERT_PLAYLISTS",
                "params": {"plists": uris, ...position}
            };
        case 'search':
            //search is limited to one at a time
            return {
                "method": "MYMPD_API_QUEUE_INSERT_SEARCH",
                "params": {
                    "expression": uris[0],
                    ...position,
                    "sort": uris[1],
                    "sortdesc": uris[2]
                }
            };
        case 'album':
            return {
                "method": "MYMPD_API_QUEUE_INSERT_ALBUMS",
                "params": {"albumids": uris, ...position}
            };
        case 'disc':
        case 'work':
            return {
                "method": "MYMPD_API_QUEUE_INSERT_ALBUM_TAG",
                "params": {
                    "albumid": uris[0],
                    "tag": type,
                    "value": uris[1].toString(),
                    ...position
                }
            };
        default:
            logError('Invalid type: ' + type);
            return null;
    }
}

/**
 * Inserts elements into the queue using the generated API request.
 * @param {string} type element type
 * @param {Array} uris element identifiers
 * @param {number} to destination position
 * @param {number} whence position interpretation
 * @param {boolean} play whether to play the inserted entry
 * @param {Function} [callback] response callback
 * @returns {void}
 */
function insertQueue(type, uris, to, whence, play, callback) {
    const request = createQueueInsertRequest(type, uris, to, whence, play);
    if (request !== null) {
        sendAPI(request.method, request.params, callback ?? null, true);
    }
}

/**
 * Replaces the queue with the element
 * @param {string} type element type: song, dir, stream, plist, smartpls, webradio, search, album, disc, work, searchdir
 * @param {Array} uris element uris
 * @param {Function} [callback] callback function
 * @returns {void}
 */
function replaceQueue(type, uris, callback) {
    _replaceQueue(type, uris, false, callback);
}

/**
 * Replaces the queue with the element and plays it
 * @param {string} type element type: song, dir, stream, plist, smartpls, webradio, search, album, disc, work, searchdir
 * @param {Array} uris element uris
 * @param {Function} [callback] callback function
 * @returns {void}
 */
function replacePlayQueue(type, uris, callback) {
    _replaceQueue(type, uris, true, callback);
}

/**
 * Replaces the queue with the elements
 * @param {string} type element type: song, dir, stream, plist, smartpls, webradio, search, album, disc, work, searchdir
 * @param {Array} uris element uris
 * @param {boolean} play true = play replacement, false = do not play
 * @returns {object|null} API request, or null for an unsupported type
 */
function createQueueReplaceRequest(type, uris, play) {
    if (type === 'webradio') {
        uris = getRadioFavoriteUris(uris);
    }
    switch(type) {
        case 'searchdir':
            return {
                "method": "MYMPD_API_QUEUE_REPLACE_SEARCH",
                "params": {
                    "expression": createBaseSearchExpression(uris[0], uris[1]),
                    "sort": uris[2],
                    "sortdesc": uris[3],
                    "play": play
                }
            };
        case 'song':
        case 'stream':
        case 'dir':
            return {
                "method": "MYMPD_API_QUEUE_REPLACE_URIS",
                "params": {"uris": uris, "play": play}
            };
        case 'plist':
        case 'smartpls':
        case 'webradio':
            return {
                "method": "MYMPD_API_QUEUE_REPLACE_PLAYLISTS",
                "params": {"plists": uris, "play": play}
            };
        case 'search':
            //search is limited to one at a time
            return {
                "method": "MYMPD_API_QUEUE_REPLACE_SEARCH",
                "params": {
                    "expression": uris[0],
                    "sort": uris[1],
                    "sortdesc": uris[2],
                    "play": play
                }
            };
        case 'album':
            return {
                "method": "MYMPD_API_QUEUE_REPLACE_ALBUMS",
                "params": {"albumids": uris, "play": play}
            };
        case 'disc':
        case 'work':
            return {
                "method": "MYMPD_API_QUEUE_REPLACE_ALBUM_TAG",
                "params": {
                    "albumid": uris[0],
                    "tag": type,
                    "value": uris[1].toString(),
                    "play": play
                }
            };
        default:
            logError('Invalid type: ' + type);
            return null;
    }
}

/**
 * Replaces the queue using the generated API request.
 * @param {string} type element type
 * @param {Array} uris element identifiers
 * @param {boolean} play whether to play the replacement
 * @param {Function} [callback] response callback
 * @returns {void}
 */
function _replaceQueue(type, uris, play, callback) {
    const request = createQueueReplaceRequest(type, uris, play);
    if (request !== null) {
        sendAPI(request.method, request.params, callback ?? null, true);
    }
}

/**
 * Resume song API
 * @param {string} uri Song uri
 * @param {string} action Action
 * @returns {void}
 */
function resumeSong(uri, action) {
    switch(action) {
        case 'append':
        case 'appendPlay':
            sendAPI("MYMPD_API_QUEUE_APPEND_URI_RESUME", {
                'uri': uri
            }, null, false);
            break;
        case 'insert':
            sendAPI('MYMPD_API_QUEUE_INSERT_URI_RESUME', {
                'uri': uri,
                'to': 0,
                'whence': 0
            }, null, false);
            break;
        case 'insertAfterCurrent':
        case 'insertPlayAfterCurrent':
            sendAPI('MYMPD_API_QUEUE_INSERT_URI_RESUME', {
                'uri': uri,
                'to': 0,
                'whence': 1
            }, null, false);
            break;
        case 'replace':
        case 'replacePlay':
            sendAPI("MYMPD_API_QUEUE_REPLACE_URI_RESUME", {
                'uri': uri
            }, null, false);
            break;
        // No default
    }
}
