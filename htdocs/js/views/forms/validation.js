"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module validate_js */

/**
 * Resolves an API error path to one unambiguous form control.
 * @param {string} prefix form or modal id
 * @param {string} path API error path
 * @returns {Element | null} matching input element, or null if not found or ambiguous
 */
function resolveInvalidInput(prefix, path) {
    if (typeof path !== 'string' || path === '') {
        return null;
    }
    const form = elGetById(prefix);
    if (form === null) {
        return null;
    }
    const controls = Array.from(form.querySelectorAll('input, select, textarea'));
    const pathParts = path.split('.').filter(part => part !== '' && part !== '$');
    const fieldName = pathParts[pathParts.length - 1];
    if (fieldName === undefined) {
        return null;
    }
    const explicitMatches = controls.filter(function(el) {
        const fieldPath = el.getAttribute('data-validation-path');
        return fieldPath !== null &&
            (fieldPath === path || fieldPath === fieldName || path.endsWith('.' + fieldPath));
    });
    if (explicitMatches.length > 0) {
        return explicitMatches.length === 1 ? explicitMatches[0] : null;
    }
    const nameMatches = controls.filter(function(el) {
        const name = el.getAttribute('name');
        return name === path || name === fieldName;
    });
    if (nameMatches.length > 0) {
        return nameMatches.length === 1 ? nameMatches[0] : null;
    }
    const id = prefix + ucFirst(fieldName) + 'Input';
    const idMatches = controls.filter(el => el.id === id);
    return idMatches.length === 1 ? idMatches[0] : null;
}

/**
 * Removes server feedback and invalid styling when the user edits a field.
 * @param {Element} col input container
 * @returns {void}
 */
function clearInvalidInputError(col) {
    removeIsInvalid(col);
    col.classList.remove('is-invalid');
    const serverError = col.querySelector('.myMPDinvalidServer');
    if (serverError !== null) {
        serverError.remove();
    }
}

/**
 * Adds input listeners once so server feedback does not remain stale after edits.
 * @param {Element} el input element
 * @param {Element} col input container
 * @returns {void}
 */
function addInvalidInputListeners(el, col) {
    if (el.getAttribute('data-validation-error-listeners') === 'true') {
        return;
    }
    el.setAttribute('data-validation-error-listeners', 'true');
    const clearError = function() {
        clearInvalidInputError(col);
    };
    el.addEventListener('input', clearError);
    el.addEventListener('change', clearError);
}

/**
 * Checks whether a backend validation error only exposes an internal JSON token type.
 * @param {string} message backend error message
 * @returns {boolean} true if the message is a generic JSON parser error
 */
function isGenericBackendValidationError(message) {
    return message === 'Invalid json value type: JSON_TOK_NULL' ||
        message === 'Invalid json value type: JSON_TOK_INVALID';
}

/**
 * Highlights a field error from a JSON-RPC response, using static feedback for generic backend errors.
 * @param {string} prefix form or modal id
 * @param {object} obj the JSON-RPC error object
 * @returns {boolean} true if input element was found, else false
 */
function highlightInvalidInput(prefix, obj) {
    const path = obj.error.data === undefined || obj.error.data === null
        ? undefined
        : obj.error.data.path;
    const el = resolveInvalidInput(prefix, path);
    if (el === null) {
        if (typeof path === 'string') {
            logWarn('Element not found for API error path: ' + path);
        }
        return false;
    }
    setIsInvalid(el);
    const col = el.closest('.sm\\:col-8') || el.parentElement;
    if (col === null) {
        return false;
    }
    const message = typeof obj.error.message === 'string'
        ? tn(obj.error.message, obj.error.data)
        : '';
    const feedback = Array.from(col.querySelectorAll('.invalid-feedback'));
    const staticFeedback = feedback.find(item => item.classList.contains('myMPDinvalidServer') === false);
    let serverFeedback = col.querySelector('.myMPDinvalidServer');
    if (isGenericBackendValidationError(obj.error.message) === true && staticFeedback !== undefined) {
        if (serverFeedback !== null) {
            serverFeedback.remove();
        }
    }
    else if (message !== '' && (staticFeedback === undefined || staticFeedback.textContent.trim() !== message.trim())) {
        if (serverFeedback === null) {
            serverFeedback = elCreateTextTn('div', {"class": ["invalid-feedback", "myMPDinvalidServer"]}, message);
            col.appendChild(serverFeedback);
        }
        else {
            serverFeedback.textContent = message;
        }
    }
    else if (serverFeedback !== null) {
        serverFeedback.remove();
    }
    addInvalidInputListeners(el, col);
    return true;
}

/**
 * Removes all is-invalid classes
 * @param {Element} el element
 * @returns {void}
 */
function removeIsInvalid(el) {
    const els = el.querySelectorAll('.is-invalid');
    for (let i = 0, j = els.length; i < j; i++) {
        els[i].classList.remove("is-invalid");
    }
}

/**
 * Clears client and server validation feedback inside a form or modal.
 * @param {Element} form form or modal element
 * @returns {void}
 */
function clearFormValidationErrors(form) {
    removeIsInvalid(form);
    const serverErrors = form.querySelectorAll('.myMPDinvalidServer');
    for (let i = 0, j = serverErrors.length; i < j; i++) {
        serverErrors[i].remove();
    }
}

/**
 * Marks an element as invalid
 * @param {string} id element id
 * @returns {void}
 */
function setIsInvalidId(id) {
    setIsInvalid(elGetById(id));
}

/**
 * Marks an element as invalid
 * @param {Element} el element
 * @returns {void}
 */
function setIsInvalid(el) {
    //set is-invalid also on parent node
    el.classList.add("is-invalid");
    const col = el.closest('.sm\\:col-8');
    if (col !== null) {
        col.classList.add("is-invalid");
        if (col.firstElementChild !== null) {
            col.firstElementChild.classList.add("is-invalid");
        }
    }
}

/**
 * Checks if string is a valid uri (not empty)
 * @param {string} uri uri to check 
 * @returns {boolean} true = valid uri, else false
 */
function isValidUri(uri) {
    if (isDefined(uri) === false ||
        uri === '' ||
        uri.match(/^\s*$/) !== null)
    {
        return false;
    }
    return true;
}

/**
 * Checks if string is a stream uri
 * @param {string} uri uri to check
 * @returns {boolean} true = stream uri, else false
 */
function isStreamUri(uri) {
    if (isDefined(uri) === true &&
        uri.indexOf('://') > -1)
    {
        return true;
    }
    return false;
}

/**
 * Checks if string is a http uri
 * @param {string} uri uri to check
 * @returns {boolean} true = http uri, else false
 */
function isHttpUri(uri) {
    if (uri.indexOf('http://') === 0 ||
        uri.indexOf('https://') === 0)
    {
        return true;
    }
    return false;
}

/**
 * Checks if the value of the input element is a valid playlist name
 * @param {Element} el input element
 * @returns {boolean} true = valid playlist name, else false
 */
//eslint-disable-next-line no-unused-vars
function validatePlistEl(el) {
    if (validatePlist(el.value) === false) {
        setIsInvalid(el);
        return false;
    }
    return true;
}

/**
 * Checks if the string is a valid playlist name
 * @param {string} str input element
 * @returns {boolean} true = valid playlist name, else false
 */
function validatePlist(str) {
    if (str === '') {
        return false;
    }
    if (str.match(/\/|\r|\n|"|'/) === null) {
        return true;
    }
    return false;
}

/**
 * Checks if the input value is a nonempty unsigned safe integer.
 * @param {Element} el input element
 * @returns {boolean} true = valid unsigned integer, else false
 */
//eslint-disable-next-line no-unused-vars
function validateUintEl(el) {
    const value = el.value.trim();
    const number = Number(value);
    if (value !== '' && /^\d+$/.test(value) && Number.isSafeInteger(number)) {
        return true;
    }
    setIsInvalid(el);
    return false;
}

/**
 * Checks if the input value is a positive unsigned safe integer.
 * @param {Element} el input element
 * @returns {boolean} true = valid positive unsigned integer, else false
 */
//eslint-disable-next-line no-unused-vars
function validatePositiveUintEl(el) {
    const value = el.value.trim();
    const number = Number(value);
    if (value !== '' && /^\d+$/.test(value) && Number.isSafeInteger(number) && number > 0) {
        return true;
    }
    setIsInvalid(el);
    return false;
}

/**
 * Checks if the input value is a finite positive decimal number.
 * @param {Element} el input element
 * @returns {boolean} true = valid positive number, else false
 */
//eslint-disable-next-line no-unused-vars
function validateFloatEl(el) {
    const value = el.value.trim();
    const number = Number(value);
    if (value !== '' && /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) &&
        Number.isFinite(number) && number > 0)
    {
        return true;
    }
    setIsInvalid(el);
    return false;
}


/**
 * Checks if the the value of the input element is a hex color
 * @param {Element} el input element
 * @returns {boolean} true = valid stream uri, else false
 */
//eslint-disable-next-line no-unused-vars
function validateColorEl(el) {
    if (el.value.match(/^#[a-f\d]+$/i) !== null) {
        return true;
    }
    setIsInvalid(el);
    return false;
}
