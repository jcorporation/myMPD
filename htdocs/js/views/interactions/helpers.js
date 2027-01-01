"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module helpers_js */

/**
 * Ignore keys for inputs
 * @param {KeyboardEvent} event triggering key event
 * @returns {boolean} true if key event should be ignored, else false
 */
function ignoreKeys(event) {
    if (event === undefined) {
        return true;
    }
    switch (event.key) {
        case undefined:
        case 'Unidentified':
            return true;
        case 'Escape':
            // @ts-expect-error
            event.target.blur();
            return true;
        case 'Backspace':
        case 'Delete':
            // do not ignore some special keys
            return false;
        // No Default
    }
    if (event.key.length > 1) {
        // ignore all special keys
        return true;
    }
    return false;
}

/**
 * Checks if event should be executed
 * @param {EventTarget} target triggering event target
 * @returns {boolean} true if target is clickable else false
 */
function checkTargetClick(target) {
    if (target === null ||
        target.classList.contains("myMPDnotClickable") ||
        target.parentNode.nodeName === 'TH')
    {
        return false;
    }
    return true;
}

/**
 * Sets the updating indicator(s) for a view with the given id
 * @param {string} id element id
 * @returns {void}
 */
function setUpdateViewId(id) {
    setUpdateView(elGetById(id));
}

/**
 * Sets the updating indicator(s) for the element
 * @param {Element | null} el element
 * @returns {void}
 */
function setUpdateView(el) {
    el?.classList.add("myMPDopacity05");
    domCache.main.classList.add("myMPDborderProgress");
}

/**
 * Removes the updating indicator(s) for a view with the given id
 * @param {string} id element id
 * @returns {void}
 */
function unsetUpdateViewId(id) {
    unsetUpdateView(elGetById(id));
}

/**
 * Removes the updating indicator(s) for the element
 * @param {Element | ParentNode | null} el element
 * @returns {void}
 */
function unsetUpdateView(el) {
    el?.classList.remove("myMPDopacity05");
    domCache.main.classList.remove("myMPDborderProgress");
}

/**
 * View specific focus of the search input
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function focusSearch() {
    const searchInput = elGetById(app.current.view + 'SearchStr');
    if (searchInput !== null) {
        searchInput.focus();
    }
    else {
        appGoto({view: 'LibrarySearch'});
    }
}

/**
 * Sets the viewport tag scaling option
 * @returns {void}
 */
function setViewport() {
    document.querySelector("meta[name=viewport]").setAttribute('content', 'width=device-width, initial-scale=' +
        localSettings.scaleRatio + ', maximum-scale=' + localSettings.scaleRatio);
}

/**
 * Sets the height of the container for scrolling
 * @param {HTMLElement} container scrolling container element
 * @returns {void}
 */
function setScrollViewHeight(container) {
    const scrollContainer = container.closest('.myMPDscrollContainer');
    if (scrollContainer === null) {
        return;
    }
    if (userAgentData.isMobile === true) {
        //no scrolling container in the mobile view
        scrollContainer.style.maxHeight = '';
        return;
    }
    const footerHeight = domCache.footer.offsetHeight;
    const tpos = getYpos(scrollContainer);
    const maxHeight = window.innerHeight - tpos - footerHeight;
    scrollContainer.style.maxHeight = maxHeight + 'px';
}

/**
 * Restores the scrolling position
 * @param {number} offset List offset
 * @param {Element|ParentNode} container Scrolling container
 * @param {number} scrollPos Scrolling position to restore
 * @returns {void}
 */
function restoreScrollPos(offset, container, scrollPos) {
    if (features.featPagination === true ||
        offset === 0)
    {
        scrollToPosY(container, scrollPos);
    }
}

/**
 * Enables the mobile view for specific user agents
 * @returns {void}
 */
function setMobileView() {
    if (userAgentData.isMobile === true) {
        setViewport();
        domCache.body.classList.remove("myMPDnotMobile");
        domCache.body.classList.add("myMPDmobile");
    }
    else {
        domCache.body.classList.remove("myMPDmobile");
        domCache.body.classList.add("myMPDnotMobile");
    }
}

/**
 * Initializes elements with data-href attribute
 * @param {Node} root root of the elements to initialize
 * @returns {void}
 */
function initLinks(root) {
    const hrefs = root.querySelectorAll('[data-href]');
    for (const href of hrefs) {
        if (href.nodeName !== 'A' &&
            href.nodeName !== 'BUTTON' &&
            href.classList.contains("myMPDnotClickable") === false)
        {
            href.classList.add("myMPDclickable");
        }
        if (href.parentNode.classList.contains("myMPDnoInitChilds") ||
            href.parentNode.parentNode.classList.contains("myMPDnoInitChilds"))
        {
            //handler on parentnode
            continue;
        }
        href.addEventListener('click', function(event) {
            parseCmdFromJSON(event, getData(href, 'href'));
        }, false);
    }
}
