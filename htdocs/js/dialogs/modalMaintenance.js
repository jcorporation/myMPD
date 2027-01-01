"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalMaintenance_js */

/**
 * Initializes the maintenance elements
 * @returns {void}
 */
function initModalMaintenance() {
    registerWebsocketNotification('update_started', handleDatabaseUpdateStartedNotification);
    registerWebsocketNotification('update_database', handleDatabaseUpdateFinishedNotification);
    registerWebsocketNotification('update_finished', handleDatabaseUpdateFinishedNotification);
    registerWebsocketNotification('update_cache_started', handleCacheUpdateStartedNotification);
    registerWebsocketNotification('update_cache_finished', handleCacheUpdateFinishedNotification);

    elGetById('modalMaintenance').addEventListener('show.bs.dialog', function () {
        elGetById('modalMaintenanceLoglevelInput').value = settings.loglevel;
        cleanupModalId('modalMaintenance');
    });

    const modalMaintenanceLoglevelInputEl = elGetById('modalMaintenanceLoglevelInput');
    for (const severity in severities) {
        const opt = elCreateTextTn('option', {'value': severities[severity].severity}, severity);
        if (severities[severity].severity === settings.loglevel) {
            opt.setAttribute('selected', 'selected');
        }
        modalMaintenanceLoglevelInputEl.appendChild(opt);
    }
}

/**
 * Sets the myMPD loglevel
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function setLoglevel(target) {
    if (target) {
        btnWaiting(target, true);
    }
    const loglevel = Number(getSelectValueId('modalMaintenanceLoglevelInput'));
    sendAPI("MYMPD_API_LOGLEVEL", {
        "loglevel": loglevel
    }, function(obj) {
        if (target) {
            btnWaiting(target, false);
        }
        if (obj.error) {
            return;
        }
        settings.loglevel = loglevel;
        // Set severity for filtering notifications and logs
        elGetById('modalNotificationsSeveritySelect').value = settings.loglevel;
    }, true);
}

/**
 * Clears the covercache
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function clearDiskcache(target) {
    if (target) {
        btnWaiting(target, true);
    }
    sendAPI("MYMPD_API_CACHE_DISK_CLEAR", {}, function() {
        if (target) {
            btnWaiting(target, false);
        }
    }, true);
}

/**
 * Crops the covercache
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function cropDiskcache(target) {
    if (target) {
        btnWaiting(target, true);
    }
    sendAPI("MYMPD_API_CACHE_DISK_CROP", {}, function() {
        if (target) {
            btnWaiting(target, false);
        }
    }, true);
}

/**
 * Cleanup obsolete partition config folders
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function cleanupPartitions(target) {
    if (target) {
        btnWaiting(target, true);
    }
    sendAPI("MYMPD_API_PARTITION_CLEANUP", {}, function() {
        if (target) {
            btnWaiting(target, false);
        }
    }, true);
}

/**
 * Removes all playlists by condition
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function deletePlaylists(target) {
    if (target) {
        btnWaiting(target, true);
    }
    sendAPI("MYMPD_API_PLAYLIST_RM_ALL", {
        "plistType": getSelectValueId('modalMaintenancePlistTypeInput')
    }, function() {
        if (target) {
            btnWaiting(target, false);
        }
    }, true);
}

/**
 * Validates all playlists
 * @param {boolean} remove remove invalid elements?
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function validatePlaylists(remove, target) {
    if (target) {
        btnWaiting(target, true);
    }
    sendAPI("MYMPD_API_PLAYLIST_CONTENT_VALIDATE_ALL", {
        "remove": remove
    }, function() {
        if (target) {
            btnWaiting(target, false);
        }
    }, true);
}

/**
 * Deduplicates all playlists
 * @param {boolean} remove remove duplicate elements?
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function dedupPlaylists(remove, target) {
    if (target) {
        btnWaiting(target, true);
    }
    sendAPI("MYMPD_API_PLAYLIST_CONTENT_DEDUP_ALL", {
        "remove": remove
    }, function() {
        if (target) {
            btnWaiting(target, false);
        }
    }, true);
}

/**
 * Updates all smart playlists
 * @param {boolean} force true = forces update of all smart playlists,
 *                        false = updates only outdated smart playlists
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function updateSmartPlaylists(force, target) {
    if (target) {
        btnWaiting(target, true);
    }
    sendAPI("MYMPD_API_SMARTPLS_UPDATE_ALL", {
        "force": force
    }, function() {
        if (target) {
            btnWaiting(target, false);
        }
    }, true);
}

/**
 * Updates the myMPD caches
 * @param {boolean} force true=forces an update
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function updateCaches(force, target) {
    if (target) {
        btnWaiting(target, true);
    }
    sendAPI("MYMPD_API_CACHES_CREATE", {
        "force": force
    }, function() {
        if (target) {
            btnWaiting(target, false);
        }
    }, true);
}

/**
 * Updates the WebradioDB
 * @param {boolean} force true=forces an update
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function updateWebradioDB(force, target) {
    if (target) {
        btnWaiting(target, true);
    }
    sendAPI("MYMPD_API_WEBRADIODB_UPDATE", {
        "force": force
    }, function() {
        if (target) {
            btnWaiting(target, false);
        }
    }, true);
}

/**
 * Updates or rescans the database
 * @param {string} uri baseuri
 * @param {boolean} rescan true = rescan, false = update
 * @param {Node} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function updateDB(uri, rescan, target) {
    if (target) {
        btnWaiting(target, true);
    }
    const method = rescan === true
        ? "MYMPD_API_DATABASE_RESCAN"
        : "MYMPD_API_DATABASE_UPDATE";
    sendAPI(method, {
        "uri": uri
    }, function() {
        if (target) {
            btnWaiting(target, false);
        }
    }, true);
}

/**
 * Handles the database update started notification.
 * @returns {void}
 */
function handleDatabaseUpdateStartedNotification() {
    showNotification(tn('Database update started'), 'database', 'info');
    toggleAlert('alertUpdateDBState', true, tn('Updating MPD database'));
}

/**
 * Handles the database update finished notification.
 * @param {object} obj JSON-RPC notification
 * @returns {void}
 */
function handleDatabaseUpdateFinishedNotification(obj) {
    updateDBfinished(obj.method);
    toggleAlert('alertUpdateDBState', false, '');
}

/**
 * Displays the cache update started state.
 * @returns {void}
 */
function handleCacheUpdateStartedNotification() {
    showNotification(tn('Cache update started'), 'database', 'info');
    toggleAlert('alertUpdateCacheState', true, tn('Updating caches'));
}

/**
 * Clears the cache update state when the cache update finishes.
 * @returns {void}
 */
function handleCacheUpdateFinishedNotification() {
    toggleAlert('alertUpdateCacheState', false, '');
}

/**
 * Update database finished handler
 * @param {string} idleEvent mpd idle event
 * @returns {void}
 */
function updateDBfinished(idleEvent) {
    const text = idleEvent === 'update_database'
        ? tn('Database successfully updated')
        : tn('Database update finished');
    showNotification(text, 'database', 'info');
}
