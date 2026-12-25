"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module customElements_js */

/**
 * Creates the pre-generated elements
 * @returns {void}
 */
function createPreGeneratedElements() {
    pEl.selectBtn = elCreateIcon('a', {"href": "#", "class": ["myMPDicon", "myMPDselect"], "data-title-phrase": "Select"}, 'circle');
    pEl.selectAllBtn = elCreateIcon('a', {"href": "#", "class": ["myMPDicon", "myMPDselect"], "data-title-phrase": "Select all"}, 'circle');
    pEl.actionsBtn = elCreateIcon('a', {"data-action": "popover", "href": "#", "class": ["myMPDicon", "myMPDaction"], "data-title-phrase": "Actions"}, iconNames['more']);
    pEl.actionsDiscBtn = elCreateIcon('a', {"data-action": "popover", "data-contextmenu": "disc", "href": "#", "class": ["myMPDicon", "myMPDaction"], "data-title-phrase": "Actions"}, iconNames['more']);
    pEl.actionsWorkBtn = elCreateIcon('a', {"data-action": "popover", "data-contextmenu": "work", "href": "#", "class": ["myMPDicon", "myMPDaction"], "data-title-phrase": "Actions"}, iconNames['more']);
    pEl.removeBtn = elCreateIcon('a', {"data-action": "quickRemove", "href": "#", "class": ["myMPDicon", "myMPDaction", "me-1"], "data-title-phrase": "Remove"}, 'x');
    pEl.playBtn = elCreateIcon('a', {"data-action": "quickPlay", "href": "#", "class": ["myMPDicon", "myMPDaction"], "data-title-phrase": "Quick play"}, 'play-fill');
    pEl.showSongsBtn = elCreateIcon('a', {"data-action": "showSongsByTag", "class": ["myMPDicon", "myMPDaction"], "href": "#", "data-title-phrase": "Show songs"}, 'music-note');
    pEl.showAlbumsBtn = elCreateIcon('a', {"data-action": "showAlbumsByTag", "class": ["myMPDicon", "myMPDaction"], "href": "#", "data-title-phrase": "Show albums"}, 'disc');
    pEl.showStickersBtn = elCreateIcon('a', {"data-action": "showStickersByTag", "class": ["myMPDicon", "myMPDfeatStickerAdv", "myMPDaction"], "href": "#", "data-title-phrase": "Sticker"}, 'pin-angle');

    pEl.actionMenu = [
        pEl.actionsBtn,
        pEl.selectBtn
    ];
    pEl.actionMenuPlay = [
        pEl.playBtn,
        pEl.actionsBtn,
        pEl.selectBtn
    ];
    pEl.actionMenuRemove = [
        pEl.removeBtn,
        pEl.actionsBtn,
        pEl.selectBtn
    ];
    pEl.actionMenuPlayRemove = [
        pEl.playBtn,
        pEl.removeBtn,
        pEl.actionsBtn,
        pEl.selectBtn
    ];
    pEl.actionMenuBrowseDatabaseTagSongs = [
        pEl.showSongsBtn
    ];
    pEl.actionMenuBrowseDatabaseTagSongsStickers = [
        pEl.showSongsBtn,
        pEl.showStickersBtn
    ];
    pEl.actionMenuBrowseDatabaseTagSongsAlbums = [
        pEl.showSongsBtn,
        pEl.showAlbumsBtn
    ];
    pEl.actionMenuBrowseDatabaseTagSongsAlbumsStickers = [
        pEl.showSongsBtn,
        pEl.showAlbumsBtn,
        pEl.showStickersBtn
    ];
    pEl.actionMenuDisc = [
        pEl.actionsDiscBtn
    ];
    pEl.actionMenuWork = [
        pEl.actionsWorkBtn
    ];
    pEl.actionMenuDiscPlay = [
        pEl.playBtn,
        pEl.actionsDiscBtn
    ];
    pEl.actionMenuWorkPlay = [
        pEl.playBtn,
        pEl.actionsWorkBtn
    ];

    pEl.actionIcons = pEl.actionMenu;
    pEl.actionDiscIcons = pEl.actionMenuDisc;
    pEl.actionWorkIcons = pEl.actionMenuWork;
    pEl.actionQueueIcons = pEl.actionMenu;
    pEl.actionJukeboxIcons = pEl.actionMenu;
    pEl.actionPlaylistDetailIcons = pEl.actionMenu;
    pEl.actionPlaylistIcons = pEl.actionMenu;

    pEl.viewTable = elCreateNode('div', {'class': ["table-responsive", "myMPDscrollContainer"]},
        elCreateNodes('table', {'class': ["table", "table-hover", "table-sm"]}, [
            elCreateNode('thead', {},
                elCreateEmpty('tr', {})
            ),
            elCreateEmpty('tbody', {'class': ["myMPDclickable"]}),
            elCreateEmpty('tfoot')
        ])
    );
    pEl.viewGrid = elCreateNode('div', {'class': ["container-fluid", "myMPDcardsContainer", "myMPDscrollContainer"]},
        elCreateEmpty('div', {'class': ["row", "myMPDgrid"]})
    );
    pEl.viewList = elCreateNode('div', {'class': ["myMPDscrollContainer", "myMPDlistContainer"]},
        elCreateEmpty('div', {'class': ["list-group"]})
    );
    pEl.resumeBtn = elCreateNodes('div', {'class': ["btn-group"]}, [
        elCreateIcon('button', {'type': 'button', 'data-title-phrase': 'Resume', 'data-bs-toggle': 'menu', 'class': ["btn-solid", "btn-sm", "theme-secondary", "myMPDicon", "myMPDiconSm"]}, 'arrow-counterclockwise'),
        elCreateNode('div', {'class': ["menu", "px-3"]},
            elCreateNodes('div', {'class': ["d-grid", "gap-3"]}, [
                elCreateTextTn('button', {'class': ["btn-solid", "btn-sm", "theme-secondary"], 'data-action': 'append'}, 'Append to queue'),
                elCreateTextTn('button', {'class': ["btn-solid", "btn-sm", "theme-secondary"], 'data-action': 'insert'}, 'Insert at start of queue'),
                elCreateTextTn('button', {'class': ["btn-solid", "btn-sm", "theme-secondary"], 'data-action': 'replace'}, 'Replace queue'),
            ])
        )
    ]);
}

/**
 * Initializes all elements with data-is attribute
 * We do not use the custom element is="" feature - safari does not support it
 * @param {Element} parent root element to find custom elements
 * @returns {void}
 */
function initElements(parent) {
    for (const el of parent.querySelectorAll('[data-is]')) {
        initElement(el, el.getAttribute('data-is'));
    }
}

/**
 * Initializes a custom element
 * @param {Element} el elment
 * @param {string} elType type of the custom element
 * @returns {void}
 */
function initElement(el, elType) {
    switch(elType) {
        case 'mympd-input-clear':
            setInputClear(el);
            break;
        case 'mympd-input-reset':
            setInputReset(el);
            break;
        case 'mympd-input-password':
            setInputPassword(el);
            break;
        case 'mympd-select-search':
            setSelectSearch(el);
            break;
        case 'mympd-select-new':
            setSelectNew(el);
            break;
        default:
            logError('Invalid element type: ' + elType);
    }
    el.removeAttribute('data-is');
}

/**
 * Creates an input element with clear button
 * @param {Element} el element
 * @returns {void}
 */
function setInputClear(el) {
    const button = elCreateIcon('button', {"data-title-phrase": "Clear", "class": ["myMPDicon", "myMPDiconSm", "myMPDinputInnerButton"]}, 'x-lg');
    el.button = button;
    el.classList.add("myMPDinnerButton");
    if (el.classList.contains("myMPDalwaysEnabled")) {
        el.button.classList.add("myMPDalwaysEnabled");
    }
    if (el.parentNode.classList.contains("col")) {
        el.button.style.right = '1rem';
    }
    el.parentNode.insertBefore(el.button, el.nextElementSibling);
    el.updateBtn = function() {
        if (el.value === '') {
            elHide(el.button);
        }
        else {
            elShow(el.button);
        }
    };
    el.updateBtn();

    el.addEventListener('keyup', function() {
        el.updateBtn();
    }, false);

    el.button.addEventListener('click', function(event) {
        event.preventDefault();
        event.stopPropagation();
    }, false);

    el.button.addEventListener('mouseup', function(event) {
        event.target.previousElementSibling.value = '';
        const dataClearEvent = event.target.previousElementSibling.getAttribute('data-clear-event');
        if (dataClearEvent !== null) {
            const clearEvent = new KeyboardEvent(dataClearEvent, {key: 'Enter'});
            event.target.previousElementSibling.dispatchEvent(clearEvent);
        }
    }, false);
}

/**
 * Creates an input element with reset to default button
 * @param {Element} el element
 * @returns {void}
 */
function setInputReset(el) {
    const button = elCreateIcon('button', {"data-title-phrase": "Reset to default", "class": ["myMPDicon", "myMPDiconSm", "myMPDinputInnerButton"]}, 'arrow-counterclockwise');
    el.button = button;
    el.classList.add("myMPDinnerButton");
    if (el.classList.contains("myMPDalwaysEnabled")) {
        el.button.classList.add("myMPDalwaysEnabled");
    }
    if (el.nextElementSibling) {
        el.parentNode.insertBefore(el.button, el.nextElementSibling);
    }
    else {
        el.parentNode.appendChild(el.button);
    }
    el.button.addEventListener('click', function(event) {
        event.preventDefault();
        event.stopPropagation();
        const input = event.target.previousElementSibling;
        input.value = getData(input, 'default') !== undefined ? getData(input, 'default') :
            (input.getAttribute('placeholder') !== null ? input.getAttribute('placeholder') : '');
    }, false);
}

/**
 * Creates an password input element with show button
 * @param {Element} el element
 * @returns {void}
 */
function setInputPassword(el) {
    const button = elCreateIcon('button', {"data-title-phrase": "Show or hide", "class": ["myMPDicon", "myMPDiconSm", "myMPDinputInnerButton"]}, 'eye');
    el.button = button;
    el.classList.add("myMPDinnerButton");
    if (el.classList.contains("myMPDalwaysEnabled")) {
        el.button.classList.add("myMPDalwaysEnabled");
    }
    if (el.parentNode.classList.contains("sm:col-8")) {
        el.button.style.right = '1rem';
    }
    if (el.nextElementSibling) {
        el.parentNode.insertBefore(el.button, el.nextElementSibling);
    }
    else {
        el.parentNode.appendChild(el.button);
    }
    el.button.addEventListener('click', function(event) {
        event.preventDefault();
        event.stopPropagation();
        const input = event.target.previousElementSibling;
        if (input.type === 'password') {
            input.type = 'text';
            setIconClass(/** @type {HTMLElement} */ (event.target), 'eye-slash');
        }
        else {
            input.type = 'password';
            setIconClass(/** @type {HTMLElement} */ (event.target), 'eye');
        }
    }, false);
}

/**
 * Creates a searchable combined select + input element from an input element
 * @param {Element} el element
 * @returns {void}
 */
function setSelectSearch(el) {
    const filterInput = elCreateEmpty('input', {"class": ["form-control", "form-control-sm", "mb-1"], "data-placeholder-phrase": "Filter", "placeholder": tn('Filter')});
    const filterResult = elCreateEmpty('ul', {"class": ["list-group", "myMPDlistGroupScroll"]});
    const dropdown = elCreateNodes('div', {"class": ["menu", "p-3", "w-100"]}, [
        filterInput,
        filterResult
    ]);
    el.parentNode.insertBefore(dropdown, el.nextElementSibling);

    const button = elCreateEmpty('button', {"type": "button", "class": ["myMPDinputInnerButton", "myMPDselectInnerButton"], "data-bs-toggle": "menu"});
    if (el.parentNode.classList.contains("sm:col-8")) {
        button.style.right = '1rem';
    }
    button.style.cursor = 'default';
    el.parentNode.insertBefore(button, el.nextElementSibling);
    el.dropdownButton = button;
    el.filterInput = filterInput;
    el.filterResult = filterResult;
    el.classList.add("myMPDinnerButton");
    if (el.classList.contains("myMPDalwaysEnabled")) {
        button.classList.add("myMPDalwaysEnabled");
    }
    setData(el, 'value', el.value);
    el.setValue = function(value, valueTn) {
        el.value = valueTn;
        setData(el, 'value', value);
    };
    el.addEventListener('keyup', function(event) {
        setData(el, 'value', event.target.value);
    }, false);
    el.filterResult.addEventListener('click', function(event) {
        event.preventDefault();
        event.stopPropagation();
        el.value = event.target.textContent;
        setData(el, 'value', getData(event.target, 'value'));
        MympdBootstrap.Menu.getOrCreateInstance(el.nextElementSibling).hide();
        const changeEvent = new Event('change');
        el.dispatchEvent(changeEvent);
    }, false);
    el.filterInput.addEventListener('keyup', function(event) {
        const cb = getData(el, 'cb-filter');
        const cbOptions = getData(el, 'cb-filter-options');
        // @ts-expect-error
        window[cb](... cbOptions, event.target.value);
    }, false);
    el.filterInput.addEventListener('click', function(event) {
        event.stopPropagation();
    }, false);
    el.addFilterResult = function(text, value) {
        const item = elCreateTextTn('li', {"class": ["list-group-item", "list-group-item-action", "myMPDclickable"]}, text);
        setData(item, 'value', value);
        el.filterResult.appendChild(item);
    };
    el.addFilterResultPlain = function(value) {
        const item = elCreateText('li', {"class": ["list-group-item", "list-group-item-action", "myMPDclickable"]}, value);
        setData(item, 'value', value);
        el.filterResult.appendChild(item);
    };
    MympdBootstrap.Menu.getOrCreateInstance(el.dropdownButton);
    if (el.getAttribute('readonly') === 'readonly') {
        el.addEventListener('click', function(event) {
            event.preventDefault();
            event.stopPropagation();
            MympdBootstrap.Menu.getOrCreateInstance(event.target.nextElementSibling).toggle();
        }, false);
    }
    if (userAgentData.isMobile === true) {
        //scrolling optimization for mobile browsers
        el.parentNode.addEventListener('shown.bs.menu', function() {
            domCache.body.style.overflow = 'hidden';
        }, false);
        el.parentNode.addEventListener('hidden.bs.menu', function() {
            domCache.body.style.overflow = 'initial';
        }, false);
    }
}

/**
 * Creates a combined select + input element from an input element
 * @param {Element} el element
 * @returns {void}
 */
 function setSelectNew(el) {
    const filterResult = elCreateEmpty('ul', {"class": ["list-group", "myMPDlistGroupScroll", "border"]});
    const dropdown = elCreateNodes('div', {"class": ["menu", "p-3", "w-100"]}, [
        filterResult
    ]);
    el.parentNode.insertBefore(dropdown, el.nextElementSibling);

    const button = elCreateEmpty('button', {"type": "button", "class": ["myMPDinputInnerButton", "myMPDselectInnerButton"], "data-bs-toggle": "menu"});
    if (el.parentNode.classList.contains("sm:col-8")) {
        button.style.right = '1rem';
    }
    button.style.cursor = 'default';
    el.parentNode.insertBefore(button, el.nextElementSibling);
    el.dropdownButton = button;
    el.filterResult = filterResult;
    el.classList.add("myMPDinnerButton");
    if (el.classList.contains("myMPDalwaysEnabled")) {
        button.classList.add("myMPDalwaysEnabled");
    }
    setData(el, 'value', el.value);
    el.setValue = function(value, valueTn) {
        el.value = valueTn;
        setData(el, 'value', value);
    };
    el.addEventListener('keyup', function(event) {
        setData(el, 'value', event.target.value);
    }, false);
    el.filterResult.addEventListener('click', function(event) {
        event.preventDefault();
        event.stopPropagation();
        el.value = event.target.textContent;
        setData(el, 'value', getData(event.target, 'value'));
        MympdBootstrap.Menu.getOrCreateInstance(el.nextElementSibling).hide();
        const changeEvent = new Event('change');
        el.dispatchEvent(changeEvent);
    }, false);
    el.addFilterResult = function(text, value) {
        const item = elCreateTextTn('li', {"class": ["list-group-item", "list-group-item-action", "myMPDclickable"]}, text);
        setData(item, 'value', value);
        el.filterResult.appendChild(item);
    };
    el.addFilterResultPlain = function(value) {
        const item = elCreateText('li', {"class": ["list-group-item", "list-group-item-action", "myMPDclickable"]}, value);
        setData(item, 'value', value);
        el.filterResult.appendChild(item);
    };
    MympdBootstrap.Menu.getOrCreateInstance(el.dropdownButton);
    if (userAgentData.isMobile === true) {
        //scrolling optimization for mobile browsers
        el.parentNode.addEventListener('shown.bs.menu', function() {
            domCache.body.style.overflow = 'hidden';
        }, false);
        el.parentNode.addEventListener('hidden.bs.menu', function() {
            domCache.body.style.overflow = 'initial';
        }, false);
    }
}
