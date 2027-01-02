"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module forms_js */

/**
 * Registers a JavaScript form handler and clears stale validation feedback before each submit.
 * @param {HTMLFormElement} form form to handle
 * @param {Function} callback submit callback
 * @returns {void}
 */
function bindFormSubmit(form, callback) {
    form.noValidate = true;
    form.addEventListener('submit', function(event) {
        event.preventDefault();
        clearFormValidationErrors(form);
        callback(form, event);
    }, false);
}

/**
 * Binds a form to a sequential API submission and applies shared error and completion behavior.
 * @param {HTMLFormElement} form form to submit
 * @param {Function} createSubmission returns the API requests and completion callbacks
 * @returns {void}
 */
function submitFormAPI(form, createSubmission) {
    form.noValidate = true;
    let submitting = false;
    form.addEventListener('submit', function(event) {
        event.preventDefault();
        if (submitting === true) {
            return;
        }
        const modal = form.closest('dialog');
        if (modal !== null) {
            cleanupModal(modal);
        }
        else {
            clearFormValidationErrors(form);
        }
        const submission = createSubmission(form, event);
        if (submission === undefined || submission === null) {
            return;
        }
        submitting = true;
        const submitter = event.submitter ?? null;
        if (submitter !== null) {
            btnWaiting(submitter, true);
        }
        const submitSuccess = submitter === null || submitter.dataset.submitSuccess === undefined
            ? form.dataset.submitSuccess
            : submitter.dataset.submitSuccess;
        const closeOnSuccess = submission.closeOnSuccess ?? submitSuccess === 'close';
        const errorPrefix = submission.errorPrefix ?? form.id;
        const requests = submission.requests;
        const resetSubmitting = function() {
            submitting = false;
            if (submitter !== null) {
                btnWaiting(submitter, false);
            }
        };
        const handleError = function(obj, requestIndex) {
            resetSubmitting();
            const fieldHandled = highlightInvalidInput(errorPrefix, obj);
            if (fieldHandled === false) {
                if (modal !== null) {
                    showModalAlert(obj);
                }
                else {
                    showNotification(tn(obj.error.message, obj.error.data), obj.error.facility, obj.error.severity);
                }
            }
            if (typeof submission.onError === 'function') {
                submission.onError(obj, fieldHandled, requestIndex);
            }
        };
        const sendRequest = function(requestIndex) {
            const request = requests[requestIndex];
            const callback = function(obj) {
                if (obj.error) {
                    handleError(obj, requestIndex);
                    return;
                }
                if (requestIndex + 1 < requests.length) {
                    sendRequest(requestIndex + 1);
                    return;
                }
                resetSubmitting();
                if (closeOnSuccess === true && modal !== null) {
                    uiElements[modal.id].hide();
                }
                if (typeof submission.onSuccess === 'function') {
                    submission.onSuccess(obj, { form: form, event: event, submitter: submitter });
                }
            };
            if (request.partition !== undefined) {
                sendAPIpartition(request.partition, request.method, request.params, callback, true);
            }
            else {
                sendAPI(request.method, request.params, callback, true);
            }
        };
        sendRequest(0);
    }, false);
}

/**
 * Populates the settings json from input elements
 * @param {string} prefix for element ids
 * @param {object} settingsParams settings object to populate
 * @param {object} defaultFields settingsFields object
 * @returns {boolean} true on success, else false
 */
function formToJson(prefix, settingsParams, defaultFields) {
    for (const key in defaultFields) {
        if (defaultFields[key].inputType === 'none') {
            continue;
        }
        const id = prefix + ucFirst(key) + 'Input';
        const el = elGetById(id);
        if (el) {
            const value = defaultFields[key].inputType === 'select'
                ? getSelectValue(el)
                : defaultFields[key].inputType === 'mympd-select-search'
                    ? getData(el, 'value')
                    : defaultFields[key].inputType === 'checkbox'
                        ? getCheckboxValue(el)
                        : el.value;
            if (defaultFields[key].validate !== undefined) {
                const func = getFunctionByName(defaultFields[key].validate.cmd);
                if (func(el, ... defaultFields[key].validate.options) === false) {
                    logError('Validation failed for ' + key);
                    return false;
                }
            }
            if (defaultFields[key].contentType === 'number') {
                const numberValue = typeof value === 'string' ? value.trim() : value;
                settingsParams[key] = numberValue === '' || numberValue === null || numberValue === undefined
                    ? null
                    : Number(numberValue);
            }
            else {
                settingsParams[key] = value;
            }
        }
        else {
            logError('Element not found: ' + id);
            return false;
        }
    }
    return true;
}

/**
 * Creates form fields
 * @param {object} defaultFields object with elements to create and the default values
 * @param {string} prefix prefix for element ids
 * @param {object} forms cache for the form field containers
 * @returns {void}
 */
function createForm(defaultFields, prefix, forms) {
    // iterate through sorted keys
    const settingsKeys = Object.keys(defaultFields);
    settingsKeys.sort(function(a, b) {
        return defaultFields[a].sort - defaultFields[b].sort;
    });
    for (let i = 0, j = settingsKeys.length; i < j; i++) {
        const key = settingsKeys[i];
        // check if we should add a field
        if (defaultFields[key].form === undefined ||
            defaultFields[key].inputType === 'none')
        {
            continue;
        }
        // calculate a camelCase id
        const id = prefix + ucFirst(key) + 'Input';
        // get the container
        const form = defaultFields[key].form;
        if (forms[form] === undefined) {
            forms[form] = elGetById(form);
            // clear the container if it was not cached
            elClear(forms[form]);
        }
        // create the form field
        const col = elCreateEmpty('div', { "class": ["sm:col-8", "position-relative", "form-field", "align-items-center"] });
        const inputGroup = defaultFields[key].unit !== undefined
            ? elCreateEmpty('div', {"class": ["input-group"]})
            : col;
        const inputContainer = inputGroup === col
            ? col
            : elCreateEmpty('div', {"class": ["flex-grow-1", "position-relative"]});
        if (defaultFields[key].inputType === 'select') {
            // simple select
            const cssClass = concatArrays(["form-control"], defaultFields[key].class);
            const select = elCreateEmpty('select', {"class": cssClass, "id": id, "data-validation-path": key});
            if (Array.isArray(defaultFields[key].validValues)) {
                for (const value of defaultFields[key].validValues) {
                    select.appendChild(
                        elCreateTextTn('option', {"value": value}, value)
                    );
                }
            }
            else {
                for (const value in defaultFields[key].validValues) {
                    select.appendChild(
                        elCreateTextTn('option', {"value": value}, defaultFields[key].validValues[value])
                    );
                }
            }
            inputContainer.appendChild(select);
        }
        else if (defaultFields[key].inputType === 'mympd-select-search') {
            // searchable select
            const cssClass = concatArrays(["form-control"], defaultFields[key].class);
            const input = elCreateEmpty('input', {"class": cssClass, "id": id, "data-validation-path": key});
            setData(input, 'cb-filter', defaultFields[key].cbCallback);
            setData(input, 'cb-filter-options', defaultFields[key].cbCallbackOptions);
            input.setAttribute('data-is', 'mympd-select-search');
            if (defaultFields[key].readOnly === true) {
                input.setAttribute('readonly', 'readonly');
            }
            inputContainer.appendChild(
                elCreateNode('div', {"class": ["btn-group", "d-flex"]}, input)
            );
        }
        else if (defaultFields[key].inputType === 'checkbox') {
            // checkbox
            const checkbox = elCreateCheckbox(defaultFields[key].defaultValue === true, {
                "id": id,
                "class": defaultFields[key].class,
                "data-validation-path": key
            });
            if (defaultFields[key].onChange !== undefined) {
                // custom change handler
                checkbox.addEventListener('change', function(event) {
                    // @ts-expect-error
                    window[defaultFields[key].onChange](event);
                }, false);
            }
            inputContainer.appendChild(checkbox);
        }
        else if (defaultFields[key].inputType === 'password') {
            // password field
            const cssClass = concatArrays(["form-control"], defaultFields[key].class);
            inputContainer.appendChild(
                elCreateEmpty('input', {"id": id, "data-validation-path": key,
                    "value": settingsFields[key], "class": cssClass, "type": "password"})
            );
        }
        else if (defaultFields[key].inputType === 'color') {
            // color input with reset to default button
            const cssClass = concatArrays(["form-control"], defaultFields[key].class);
            inputContainer.appendChild(
                elCreateEmpty('input', {"is": "mympd-input-reset", "id": id, "data-default": defaultFields[key].defaultValue,
                    "data-validation-path": key, "value": defaultFields[key].defaultValue, "class": cssClass, "type": defaultFields[key].inputType})
            );
        }
        else {
            // text input with reset to default button
            const cssClass = concatArrays(["form-control"], defaultFields[key].class);
            const placeholder = defaultFields[key].placeholder !== undefined
                ? defaultFields[key].placeholder
                : defaultFields[key].defaultValue;
            inputContainer.appendChild(
                elCreateEmpty('input', {"is": "mympd-input-reset", "id": id, "data-default": defaultFields[key].defaultValue,
                    "data-validation-path": key, "placeholder": placeholder, "value": "", "class": cssClass, "type": defaultFields[key].inputType})
            );
        }
        // unit
        if (defaultFields[key].unit !== undefined) {
            inputGroup.appendChild(inputContainer);
            inputGroup.appendChild(
                elCreateTextTn('span', {"class": ["myMPDinputGroupTextNobg"]}, defaultFields[key].unit)
            );
            col.appendChild(inputGroup);
        }
        // invalid feedback element for local validation
        if (defaultFields[key].invalid !== undefined) {
            col.appendChild(
                elCreateTextTn('div', {"class": ["invalid-feedback"]}, defaultFields[key].invalid)
            );
        }
        // help text
        if (defaultFields[key].help !== undefined) {
            col.appendChild(
                elCreateTextTn('small', {"class": ["myMPDhelp"]}, defaultFields[key].help)
            );
        }
        // warning element
        if (defaultFields[key].warn !== undefined) {
            col.appendChild(
                elCreateTextTn('div', {"id": id + 'Warn', "class": ["mt-3", "mb-1", "alert", "theme-warning", "d-none", "bi", "bi-exclamation-triangle"]}, defaultFields[key].warn)
            );
        }
        // create the label
        const label = defaultFields[key].hintIcon === undefined
            ? elCreateTextTn('label', {"class": ["sm:col-4", "col-form-label"], "for": id}, defaultFields[key].title)
            : elCreateNodes('label', {"class": ["sm:col-4", "col-form-label"], "for": id}, [
                    elCreateTextTn('span', {}, defaultFields[key].title),
                    elCreateIcon('small', {"class": ["myMPDicon", "myMPDiconSm", "ms-1"], "title": tn(defaultFields[key].hintText),
                        "data-title-phrase": defaultFields[key].hintText}, defaultFields[key].hintIcon)
              ]);
        // create the row and append it to the form field container
        let rowClasses = ["mb-3", "row"];
        if (defaultFields[key].cssClass !== undefined) {
            rowClasses = rowClasses.concat(defaultFields[key].cssClass);
        }
        forms[form].appendChild(
            elCreateNodes('div', {"class": rowClasses}, [
                label,
                col
            ])
        );
    }

    // add event handler
    for (const key in defaultFields) {
        if (defaultFields[key].onChange !== undefined) {
            const id = prefix + ucFirst(key) + 'Input';
            elGetById(id).addEventListener('change', function(event) {
                // @ts-expect-error
                window[defaultFields[key].onChange](event);
            }, false);
        }
    }
}

/**
 * Populates the form with values
 * @param {object} settingsFields object with the values for the elements
 * @param {object} defaultFields object with elements to populate
 * @param {string} prefix prefix for element ids
 * @returns {void}
 */
function jsonToForm(settingsFields, defaultFields, prefix) {
    // iterate through keys
    const settingsKeys = Object.keys(defaultFields);
    for (let i = 0, j = settingsKeys.length; i < j; i++) {
        const key = settingsKeys[i];
        // check if we should add a field
        if (defaultFields[key].form === undefined ||
            defaultFields[key].inputType === 'none')
        {
            continue;
        }
        // calculate a camelCase id
        const id = prefix + ucFirst(key) + 'Input';
        const field = elGetById(id);
        if (field) {
            switch(defaultFields[key].inputType) {
                case 'checkbox':
                    setCheckboxValue(field, settingsFields[key]);
                    break;
                case 'color':
                case 'password':
                case 'select':
                case 'text':
                    field.value = settingsFields[key];
                    break;
                case 'mympd-select-search':
                    setData(field, 'value', settingsFields[key]);
                    field.value = tn(settingsFields[key]);
                    field.filterInput.value = '';
                    break;
                default:
                    logError('Unhandled field type ' + defaultFields[key].inputType + ' for id ' + id + ' not found.');
            }
        }
        else {
            logError('Form field with id ' + id + 'not found.');
        }
    }
}
