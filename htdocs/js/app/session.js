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
 * Creates a non-modal PIN dialog inside an open dialog.
 * @param {Element} parentDialog parent dialog
 * @param {string|undefined} method jsonrpc method of the original API request
 * @param {object} params json object of the original API request
 * @param {Function|null} callback callback function of the original API request
 * @param {boolean} onerror true = execute callback also on error
 * @param {Function} [isCurrent] returns whether the original request is still relevant
 * @returns {void}
 */
function createEnterPinDialog(parentDialog, method, params, callback, onerror, isCurrent) {
    const input = elCreateEmpty('input', {
        "type": "password",
        "autocomplete": "off",
        "aria-label": tn('Pin'),
        "class": ["form-control", "border-secondary"]
    });
    const message = elCreateEmpty('div', {"class": ["alert", "theme-danger", "p-3", "d-none", "bi", "bi-exclamation-circle"]});
    const cancelBtn = elCreateTextTn('button', {"type": "button", "class": ["btn-solid", "theme-secondary"]}, 'Cancel');
    const enterBtn = elCreateTextTn('button', {"type": "button", "class": ["btn-solid", "theme-primary", "bi", "bi-check-circle"]}, 'Enter');
    const title = elCreateNodes('h5', {"class": ["dialog-title"]}, [
        elCreateIcon('span', {"class": ["myMPDicon", "myMPDtitleIcon"]}, 'key'),
        document.createTextNode(' '),
        elCreateTextTn('span', {}, 'Enter pin')
    ]);
    const pinDialog = elCreateNodes('dialog', {
        "class": ["dialog"],
        "aria-label": tn('Enter pin'),
        "role": "dialog",
        "tabindex": "-1"
    }, [
        elCreateNode('div', {"class": ["dialog-header"]}, title),
        elCreateNodes('div', {"class": ["dialog-body"]}, [
            elCreateNodes('div', {"class": ["mb-5", "row"]}, [
                elCreateTextTn('label', {"class": ["sm:col-4", "col-form-label"]}, 'Pin'),
                elCreateNode('div', {"class": ["sm:col-8"]}, input)
            ]),
            message
        ]),
        elCreateNodes('div', {"class": ["dialog-footer", "justify-content-between"]}, [cancelBtn, enterBtn])
    ]);
    const pinDialogInstance = new MympdBootstrap.Dialog(pinDialog, {"modal": false});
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
        parentDialog.removeEventListener('hide.bs.dialog', closeOnParentHide);
        pinDialogInstance.dispose();
        pinDialog.remove();
    }, {once: true});
    cancelBtn.addEventListener('click', function(event) {
        event.stopPropagation();
        pinDialogInstance.hide();
    }, false);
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

    parentDialog.appendChild(pinDialog);
    parentDialog.addEventListener('hide.bs.dialog', closeOnParentHide);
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
    if (modal !== null) {
        logDebug('Show PIN dialog in modal');
        createEnterPinDialog(modal, method, params, callback, onerror, isCurrent);
    }
    else {
        logDebug('Open pin modal');
        // open modal to enter pin and resend API request
        // replace enter button to inherit the enterPin options
        const enterBtn = elCreateTextTn('button', {"id": "modalEnterPinEnterBtn", "class": ["btn-solid", "theme-primary"]}, 'Enter');
        enterBtn.addEventListener('click', function(event) {
            //@ts-expect-error
            btnWaiting(event.target, true);
            sendAPI('MYMPD_API_SESSION_LOGIN', {
                "pin": elGetById('modalEnterPinPinInput').value},
                function(obj) {
                    btnWaitingId('modalEnterPinEnterBtn', false);
                    elGetById('modalEnterPinPinInput').value = '';
                    if (obj.error) {
                        const em = elGetById('modalEnterPinMessage');
                        em.textContent = tn(obj.error.message, obj.error.data);
                        elShow(em);
                    }
                    else if (obj.result.session !== '') {
                        setSession(obj.result.session);
                        uiElements.modalEnterPin.hide();
                        if (method !== undefined) {
                            //call original API
                            if (isCurrent === undefined || isCurrent() === true) {
                                sendAPI(method, params, callback, onerror, isCurrent);
                            }
                        }
                    }
                }, true);
        }, false);
        elGetById('modalEnterPinEnterBtn').replaceWith(enterBtn);
        elHideId('modalEnterPinMessage');
        elGetById('modalEnterPinPinInput').value = '';
        uiElements.modalEnterPin.show();
    }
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
