"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module session_js */

/**
 * Shows the login modal or logs out
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function loginOrLogout() {
    if (session.token === '') {
        enterPin(undefined, undefined, null, false);
    }
    else {
        removeSession();
    }
}

/**
 * Creates and shows a PIN dialog, optionally nested in an open dialog.
 * @param {Element|null} parentDialog parent dialog, or null for a modal dialog
 * @param {string|undefined} method jsonrpc method of the original API request
 * @param {object} params json object of the original API request
 * @param {Function|null} callback callback function of the original API request
 * @param {boolean} onerror true = execute callback also on error
 * @param {Function} [isCurrent] returns whether the original request is still relevant
 * @returns {void}
 */
function createEnterPinDialog(parentDialog, method, params, callback, onerror, isCurrent) {
    const template = /** @type {HTMLTemplateElement} */ (elGetById('templateEnterPinDialog'));
    const pinDialog = /** @type {HTMLDialogElement} */ (template.content.firstElementChild.cloneNode(true));
    pinDialog.classList.add('dialog-scrollable');
    if (parentDialog !== null) {
        pinDialog.classList.remove('dialog-lg');
    }
    pinDialog.setAttribute('aria-label', tn('Enter pin'));
    i18nHtml(pinDialog);
    const input = /** @type {HTMLInputElement} */ (pinDialog.querySelector('[data-pin-role="input"]'));
    input.setAttribute('aria-label', tn('Pin'));
    const message = /** @type {HTMLElement} */ (pinDialog.querySelector('[data-pin-role="message"]'));
    const enterBtn = /** @type {HTMLButtonElement} */ (pinDialog.querySelector('[data-pin-role="enter"]'));
    const pinDialogInstance = new MympdBootstrap.Dialog(pinDialog, {"modal": parentDialog === null});
    const closeOnParentHide = function(event) {
        if (event.target === parentDialog) {
            pinDialog.classList.add("dialog-instant");
            pinDialogInstance.hide();
        }
    };
    pinDialog.addEventListener('shown.bs.dialog', function() {
        input.focus();
    }, {once: true});
    pinDialog.addEventListener('hidden.bs.dialog', function() {
        if (parentDialog !== null) {
            parentDialog.removeEventListener('hide.bs.dialog', closeOnParentHide);
        }
        pinDialogInstance.dispose();
        pinDialog.remove();
    }, {once: true});
    enterBtn.addEventListener('click', function(event) {
        event.stopPropagation();
        btnWaiting(enterBtn, true);
        message.textContent = '';
        elHide(message);
        sendAPI('MYMPD_API_SESSION_LOGIN', {"pin": input.value}, function(obj) {
            btnWaiting(enterBtn, false);
            input.value = '';
            if (obj.error) {
                message.textContent = tn(obj.error.message, obj.error.data);
                elShow(message);
            }
            else if (obj.result.session !== '') {
                setSession(obj.result.session);
                pinDialogInstance.hide();
                if (method !== undefined) {
                    //call original API
                    if (isCurrent === undefined || isCurrent() === true) {
                        sendAPI(method, params, callback, onerror, isCurrent);
                    }
                }
            }
        }, true);
    }, false);
    input.addEventListener('keyup', function(event) {
        if (event.key === 'Enter') {
            enterBtn.click();
        }
    }, false);

    if (parentDialog === null) {
        document.body.appendChild(pinDialog);
    }
    else {
        parentDialog.appendChild(pinDialog);
        parentDialog.addEventListener('hide.bs.dialog', closeOnParentHide);
    }
    initModalFullscreen(pinDialog);
    pinDialogInstance.show();
}

/**
 * Shows the PIN dialog, or a non-modal PIN dialog inside an already-open dialog.
 * @param {string|undefined} method jsonrpc method of the original api request
 * @param {object} params json object of the original api request
 * @param {Function|null} callback callback function of the original api request
 * @param {boolean} onerror true = execute callback also on error
 * @param {Function} [isCurrent] returns whether the original request is still relevant
 * @returns {void}
 */
function enterPin(method, params, callback, onerror, isCurrent) {
    if (isCurrent !== undefined && isCurrent() === false) {
        return;
    }
    session.timeout = 0;
    setSessionState();
    const modal = getOpenModal();
    if (modal === null) {
        logDebug('Open pin modal');
    }
    else {
        logDebug('Show PIN dialog in modal');
    }
    createEnterPinDialog(modal, method, params, callback, onerror, isCurrent);
}

/**
 * Initializes the session object
 * @param {string} token retrieved session token
 * @returns {void}
 */
function setSession(token) {
    session.token = token;
    session.timeout = getTimestamp() + sessionLifetime;
    setSessionState();
    showNotification(tn('Session successfully created'), 'session', 'info');
}

/**
 * Sets the session state.
 * Shows/hides the lock indicator and the login/logout menu entry.
 * @returns {void}
 */
function setSessionState() {
    if (session.timeout < getTimestamp()) {
        logDebug('Session expired: ' + session.timeout);
        session.timeout = 0;
        session.token = '';
    }
    if (settings.pin === true) {
        if (session.token === '') {
            domCache.body.classList.add("myMPDlocked");
            elShowId('mmLogin');
            elHideId('mmLogout');
        }
        else {
            domCache.body.classList.remove("myMPDlocked");
            elShowId('mmLogout');
            elHideId('mmLogin');
            resetSessionTimer();
        }
        elShowId('mmLoginLogoutDivider');
    }
    else {
        domCache.body.classList.remove("myMPDlocked");
        elHideId('mmLogin');
        elHideId('mmLogout');
        elHideId('mmLoginLogoutDivider');
    }
}

/**
 * Resets the session timer.
 * @returns {void}
 */
function resetSessionTimer() {
    if (sessionTimer !== null) {
        clearTimeout(sessionTimer);
        sessionTimer = null;
    }
    sessionTimer = setTimeout(function() {
        validateSession();
    }, sessionRenewInterval);
}

/**
 * Validates a session by calling the MYMPD_API_SESSION_VALIDATE endpoint
 * and calls setSessionState to update the DOM.
 * @returns {void}
 */
function validateSession() {
    sendAPI('MYMPD_API_SESSION_VALIDATE', {}, function(obj) {
        if (obj.result !== undefined &&
            obj.result.message === 'ok')
        {
            session.timeout = getTimestamp() + sessionLifetime;
        }
        else {
            session.timeout = 0;
        }
        setSessionState();
    }, true);
}

/**
 * Removes a session by calling the MYMPD_API_SESSION_LOGOUT endpoint
 * and calls setSessionState to update the DOM.
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function removeSession() {
    sendAPI('MYMPD_API_SESSION_LOGOUT', {}, function() {
        session.timeout = 0;
        setSessionState();
    }, false);
}
