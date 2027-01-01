"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modal_js */

/**
 * Opens a modal
 * @param {string} modal name of the modal
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function openModal(modal) {
    switch(modal) {
        case 'modalScripts':
            showListScriptModal();
            break;
        case 'modalSettings':
            showModalSettings();
            break;
        default:
            if (uiElements[modal] === undefined) {
                logError('Modal "' + modal + '" not defined');
                break;
            }
            uiElements[modal].show();
    }
}

/**
 * Shows the main menu
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function showMainMenu() {
    MympdBootstrap.Drawer.getOrCreateInstance(elGetById('drawerMainMenu')).show();
}

/**
 * Gets the currently opened modal
 * @returns {Element} the opened modal or null if no modal is opened
 */
 function getOpenModal() {
    return document.querySelector('dialog.dialog[open]');
}

/**
 * Initializes fullscreen toggles in dialog template markup.
 * @param {HTMLDialogElement} [dialogToInit] a new dialog to initialize
 * @returns {void}
 */
function initModalFullscreen(dialogToInit) {
    const dialogs = dialogToInit === undefined
        ? document.querySelectorAll('dialog.dialog:not(.dialog-nonmodal)')
        : [dialogToInit];
    for (const dialog of dialogs) {
        const toggleButton = dialog.querySelector('.myMPDfullscreenToggle');
        if (toggleButton === null) {
            continue;
        }
        toggleButton.addEventListener('click', function() {
            const isFullscreen = dialog.classList.toggle('dialog-fullscreen');
            toggleButton.classList.toggle("bi-arrows-fullscreen", isFullscreen === false);
            toggleButton.classList.toggle("bi-fullscreen-exit", isFullscreen);
            toggleButton.setAttribute('aria-pressed', String(isFullscreen));
        }, false);
    }
}

/**
 * Sets the focus to the first input or select element
 * @param {EventTarget | Element} container the parent of the elements
 * @returns {void}
 */
function focusFirstInput(container) {
    const inputs = container.querySelectorAll('.dialog-body input, .dialog-body select, .dialog-body textarea');
    for (const input of inputs) {
        if (input.offsetHeight === 0) {
            // element is not shown
            continue;
        }
        if (input.getAttribute('readonly') !== null &&
            input.getAttribute('data-is') !== 'mympd-select-search')
        {
            // readonly element
            continue;
        }
        setFocus(input);
        break;
    }
}

/**
 * Populates the entities element
 * @param {string} id element id
 * @param {Array} entities array with entities to add
 * @returns {void}
 */
function populateEntities(id, entities) {
    elGetById(id).value = arrayToLines(entities);
}

/**
 * Handles the apply jsonrpc response for a list modal
 * Shows the possible error and leaves the modal open
 * @param {object} obj jsonrpc response
 * @returns {boolean} true on close, else false
 */
function modalListApply(obj) {
    return _modalClose(obj, false, false);
}

/**
 * Handles the apply jsonrpc response for a modal
 * Shows the possible error and leaves the modal open
 * @param {object} obj jsonrpc response
 * @returns {boolean} true on close, else false
 */
function modalApply(obj) {
    return _modalClose(obj, false, true);
}

/**
 * Handles the save/apply jsonrpc response for a modal
 * Shows the possible error or closes the modal
 * @param {object} obj jsonrpc response
 * @returns {boolean} true on close, else false
 */
function modalClose(obj) {
    return _modalClose(obj, true, true);
}

/**
 * Handles the save/apply jsonrpc response for a modal
 * @param {object} obj jsonrpc response
 * @param {boolean} close Close the modal if there is no error?
 * @param {boolean} isForm Highlight form element on error?
 * @returns {boolean} true on close, else false
 */
function _modalClose(obj, close, isForm) {
    const modal = getOpenModal();
    if (modal === null) {
        //no open dialog to show the error in, checkAPIresponse already showed it as notification
        return !obj.error;
    }
    const modalId = modal.getAttribute('id');
    const spinnerEl = modal.querySelector('.spinner-border');
    if (spinnerEl) {
        btnWaiting(spinnerEl.parentNode, false);
    }
    if (obj.error) {
        if (isForm === false ||
            highlightInvalidInput(modalId, obj) === false)
        {
            showModalAlert(obj);
        }
        return false;
    }
    // no error
    if (close === true) {
        uiElements[modalId].hide();
    }
    return true;
}

/**
 * Removes all invalid indicators and warning messages from a modal with the given id.
 * @param {string} id id of the modal
 * @returns {void}
 */
 function cleanupModalId(id) {
    cleanupModal(elGetById(id));
}

/**
 * Removes all invalid indicators and warning messages from a modal pointed by el.
 * @param {Element} el the modal element
 * @returns {void}
 */
function cleanupModal(el) {
    //remove validation warnings and field-level server errors
    clearFormValidationErrors(el);

    //remove error messages
    hideModalAlert(el);
    //remove spinners
    const spinners = el.querySelectorAll('.spinner-border');
    for (let i = spinners.length - 1; i >= 0; i--) {
        const btn = spinners[i].parentNode;
        if (btn) {
            btn.removeAttribute('disabled');
        }
        spinners[i].remove();
    }
}

/**
 * Shows a non-modal confirmation dialog
 * @param {string} text text to show (already translated)
 * @param {string} btnText text for the yes button (already translated)
 * @param {Function} callback callback function on confirmation
 * @returns {void}
 */
function showConfirm(text, btnText, callback) {
    const parentDialog = document.querySelector('dialog.dialog[open]:not(.dialog-nonmodal)');
    const title = elCreateNodes('h5', {"class": ["dialog-title"]}, [
        elCreateIcon('span', {"class": ["myMPDicon", "myMPDtitleIcon"]}, 'question-circle'),
        document.createTextNode(' '),
        elCreateTextTn('span', {}, 'Are you sure?')
    ]);
    const confirmText = elCreateText('p', {"class": ["mb-0"]}, text);
    const cancelBtn = elCreateTextTn('button', {"type": "button", "class": ["btn-solid", "theme-secondary"]}, 'Cancel');
    const yesBtn = elCreateText('button', {"type": "button", "class": ["btn-solid", "theme-danger"]}, btnText);
    const confirm = elCreateNodes('dialog', {
        "class": ["dialog"],
        "aria-label": tn('Are you sure?'),
        "role": "alertdialog",
        "tabindex": "-1"
    }, [
        elCreateNode('div', {"class": ["dialog-header"]}, title),
        elCreateNode('div', {"class": ["dialog-body"]}, confirmText),
        elCreateNodes('div', {"class": ["dialog-footer", "justify-content-between"]}, [cancelBtn, yesBtn])
    ]);
    const confirmInstance = new MympdBootstrap.Dialog(confirm, {"modal": false});
    const closeOnParentHide = function(event) {
        if (event.target === parentDialog) {
            confirm.classList.add("dialog-instant");
            confirmInstance.hide();
        }
    };
    confirm.addEventListener('shown.bs.dialog', function() {
        cancelBtn.focus();
    }, {once: true});
    confirm.addEventListener('hidden.bs.dialog', function() {
        if (parentDialog !== null) {
            parentDialog.removeEventListener('hide.bs.dialog', closeOnParentHide);
        }
        confirmInstance.dispose();
        confirm.remove();
    }, {once: true});
    cancelBtn.addEventListener('click', function(event) {
        event.stopPropagation();
        confirmInstance.hide();
    }, false);
    yesBtn.addEventListener('click', function(event) {
        event.stopPropagation();
        if (isFunction(callback) === true) {
            callback();
        }
        confirmInstance.hide();
    }, false);

    (parentDialog !== null ? parentDialog : document.body).appendChild(confirm);
    if (parentDialog !== null) {
        parentDialog.addEventListener('hide.bs.dialog', closeOnParentHide);
    }
    confirmInstance.show();
}

/**
 * Shows a tab in a modal
 * @param {string} tabId Tab ID to show
 * @param {string} footerId Footer ID to show
 * @returns {void}
 */
function showModalTab(tabId, footerId) {
    const showTab = elGetById(tabId);
    showTab.parentNode.querySelectorAll('.dialog-body > .tab-content > .tab-pane').forEach(tab => {
        tab.classList.remove("active");
    });
    showTab.classList.add("active");
    if (footerId !== undefined) {
        elGetById(footerId).parentNode.querySelectorAll('.dialog-footer').forEach(tab => {
            elHide(tab);
        });
        elShowId(footerId);
    }
}
