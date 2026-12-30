"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module searchExpression_js */

//list of search tags that need no operator
/** @type {string[]} */
const searchTagsNoOp = [
    'base',
    'modified-since',
    'added-since'
];

//list of search tags that compare against an unix timestamp
/** @type {string[]} */
const searchTagsTimestamp = [
    'modified-since',
    'added-since'
];

/**
 * One parsed MPD search expression component.
 * @typedef {object} SearchExpressionPart
 * @property {string} tag Tag to search.
 * @property {string} op Search operator, or an empty string for operator-free tags.
 * @property {string} value Search value.
 */

/**
 * Toggles the advanced search bar
 * @param {Event} event Click event
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function toggleSearchExpr(event) {
    event.preventDefault();
    const target = event.target;
    if (target.nextElementSibling.classList.contains("d-none")) {
        elShow(target.nextElementSibling);
        elShow(target.parentNode.nextElementSibling);
    }
    else {
        elHide(target.nextElementSibling);
        elHide(target.parentNode.nextElementSibling);
    }
}

/**
 * Parses search expressions and update the ui for specified appid
 * @param {string} appid the application id
 * @returns {void}
 */
function handleSearchExpression(appid) {
    const searchStrEl = elGetById(appid + 'SearchStr');
    const searchCrumbEl = elGetById(appid + 'SearchCrumb');
    setFocus(searchStrEl);
    createSearchChips(app.current.search, searchStrEl, searchCrumbEl);
    if (app.current.search === '') {
        searchStrEl.value = '';
    }
    selectTag(appid + 'SearchTags', appid + 'SearchTagsDesc', app.current.filter);
    selectSearchMatch(appid);
}

/**
 * Toggles the state of the SearchMatch select, based on selected tag
 * @param {string} appid the application id
 * @returns {void}
 */
function selectSearchMatch(appid) {
    const searchMatchEl = elGetById(appid + 'SearchMatch');
    if (searchTagsNoOp.indexOf(app.current.filter) !== -1) {
        elDisable(searchMatchEl);
        searchMatchEl.value = '';
    }
    else {
        elEnable(searchMatchEl);
        if (getSelectValue(searchMatchEl) === undefined) {
            searchMatchEl.value = 'contains';
        }
    }
    setSearchExpressionPlaceholder(appid);
}

/**
 * Sets the placeholder string for the search expression input
 * @param {string} appid the application id
 * @returns {void}
 */
function setSearchExpressionPlaceholder(appid) {
    const searchMatchEl = elGetById(appid + 'SearchMatch');
    const searchTagEl = elGetById(appid + 'SearchTagsDesc');
    elGetById(appid + 'SearchStr').setAttribute('placeholder', searchTagEl.textContent + ' ' + tn(searchMatchEl.value));
}

/**
 * Removes the search timer
 * @returns {void}
 */
function clearSearchTimer() {
    if (searchTimer !== null) {
        clearTimeout(searchTimer);
        searchTimer = null;
    }
}

/**
 * Initializes advanced search elements for specified appid
 * @param {string} appid the application id
 * @returns {void}
 */
function initSearchExpression(appid) {
    elGetById(appid + 'SearchTags').addEventListener('click', function(event) {
        if (event.target.nodeName === 'BUTTON') {
            app.current.filter = getData(event.target, 'tag');
            selectSearchMatch(appid);
            execSearchExpression(elGetById(appid + 'SearchStr').value, 0);
        }
    }, false);

    elGetById(appid + 'SearchStr').addEventListener('keydown', function(event) {
        //handle Enter key on keydown for IME composing compatibility
        if (event.key !== 'Enter') {
            return;
        }
        clearSearchTimer();
        const value = event.target.value.trim();
        if (value !== '') {
            const op = getSelectValueId(appid + 'SearchMatch');
            const crumbEl = elGetById(appid + 'SearchCrumb');
            crumbEl.appendChild(createSearchChip(app.current.filter, op, value));
            elShow(crumbEl);
            event.target.value = '';
        }
        execSearchExpression('', 0);
    }, false);

    // Android does not support search on type
    if (userAgentData.isAndroid === false) {
        elGetById(appid + 'SearchStr').addEventListener('keyup', function(event) {
            if (ignoreKeys(event) === true) {
                return;
            }
            const value = event.target.value.trim();
            if (searchTagsTimestamp.indexOf(app.current.filter) !== -1 &&
                isNaN(parseDateFromText(value)) === true)
            {
                // disable search on type for timestamps
                return;
            }
            clearSearchTimer();
            searchTimer = setTimeout(function() {
                execSearchExpression(value, 0);
            }, searchTimerTimeout);
        }, false);
    }

    elGetById(appid + 'SearchCrumb').addEventListener('click', function(event) {
        if (event.target.classList.contains("chip-dismiss")) {
            //remove search expression
            event.preventDefault();
            event.stopPropagation();
            event.target.parentNode.remove();
            execSearchExpression('', 0);
            elGetById(appid + 'SearchStr').updateBtn();
        }
        else if (event.target.classList.contains("chip")) {
            //edit search expression
            event.preventDefault();
            event.stopPropagation();
            const searchStrEl = elGetById(appid + 'SearchStr');
            searchStrEl.value = unescapeMPD(getData(event.target, 'filter-value'));
            selectTag(appid + 'SearchTags', appid + 'SearchTagsDesc', getData(event.target, 'filter-tag'));
            elGetById(appid + 'SearchMatch').value = getData(event.target, 'filter-op');
            event.target.remove();
            app.current.filter = getData(event.target,'filter-tag');
            execSearchExpression(searchStrEl.value, 0);
            if (elGetById(appid + 'SearchCrumb').childElementCount === 0) {
                elHideId(appid + 'SearchCrumb');
            }
            searchStrEl.updateBtn();
        }
    }, false);

    elGetById(appid + 'SearchMatch').addEventListener('change', function() {
        execSearchExpression(elGetById(appid + 'SearchStr').value, 0);
    }, false);
    setSearchExpressionPlaceholder(appid);
}

/**
 * Executes the search expression for the current displayed view
 * @param {string} value search value
 * @param {number} offset list offset
 * @returns {void}
 */
function execSearchExpression(value, offset) {
    const expression = createSearchExpression(elGetById(app.current.view + 'SearchCrumb'), app.current.filter, getSelectValueId(app.current.view + 'SearchMatch'), value);
    appGoto({...app.current, offset: offset, search: expression, scrollPos: 0});
}

/**
 * Parses one MPD search expression component without logging or touching UI state.
 * @param {string} expression MPD filter component.
 * @returns {SearchExpressionPart | null} Parsed fields, or null for empty or invalid input.
 */
function parseSearchExpressionComponent(expression) {
    if (expression.length === 0) {
        return null;
    }
    let fields = expression.match(/^\((\w+)\s+(\S+)\s+'(.*)'\)$/);
    if (fields !== null &&
        fields.length === 4)
    {
        return {
            'tag': fields[1],
            'op': fields[2],
            'value': String(unescapeMPD(fields[3]))
        };
    }
    // Support expressions without an operator, e.g. base.
    fields = expression.match(/^\(([\w-]+)\s+'(.*)'\)$/);
    if (fields !== null &&
        fields.length === 3)
    {
        return {
            'tag': fields[1],
            'op': '',
            'value': String(unescapeMPD(fields[2]))
        };
    }
    return null;
}

/**
 * Parses a component and reports malformed non-empty input.
 * @param {string} expression MPD filter component.
 * @returns {SearchExpressionPart | null} Parsed fields, or null when invalid.
 */
function parseExpression(expression) {
    const fields = parseSearchExpressionComponent(expression);
    if (fields === null && expression.length > 0) {
        logError('Failure parsing expression: ' + expression);
    }
    return fields;
}

/**
 * Creates the search breadcrumbs from a mpd search expression
 * @param {string} searchStr the search expression
 * @param {HTMLElement} searchEl search input element
 * @param {HTMLElement} crumbEl element to add the crumbs
 * @returns {void}
 */
function createSearchChips(searchStr, searchEl, crumbEl) {
    elClear(crumbEl);
    const elements = searchStr.substring(1, searchStr.length - 1).split(' AND ');
    //add all but last element to crumbs
    for (let i = 0, j = elements.length - 1; i < j; i++) {
        const fields = parseExpression(elements[i]);
        if (fields !== null) {
            crumbEl.appendChild(createSearchChip(fields.tag, fields.op, fields.value));
        }
    }
    //check if we should add the last element to the crumbs
    if (searchEl.value === '' &&
        elements.length >= 1)
    {
        const fields = parseExpression(elements[elements.length - 1]);
        if (fields !== null) {
            crumbEl.appendChild(createSearchChip(fields.tag, fields.op, fields.value));
        }
    }
    crumbEl.childElementCount > 0
        ? elShow(crumbEl)
        : elHide(crumbEl);
}

/**
 * Creates a search crumb element
 * @param {string} filter the tag
 * @param {string} op search operator
 * @param {string} value filter value
 * @returns {HTMLElement} search crumb element
 */
function createSearchChip(filter, op, value) {
    if (op === undefined) {
        op = '';
    }
    const chip = elCreateNodes('button', {"type": "button", "class": ["chip"]}, [
        document.createTextNode(tn(filter) + ' ' + tn(op) + ' \'' + value + '\''),
        elCreateText('button', {"class": ["chip-dismiss"]}, '×')
    ]);
    setData(chip, 'filter-tag', filter);
    setData(chip, 'filter-op', op);
    setData(chip, 'filter-value', value);
    return chip;
}

/**
 * Formats one search expression component for the given MPD capabilities.
 * @param {string} tag Tag to search.
 * @param {string} op Search operator.
 * @param {string} value Value to search.
 * @param {string} view Current view name.
 * @param {boolean} supportsStartsWith Whether MPD supports starts_with.
 * @param {boolean} supportsRegex Whether MPD supports regular expressions.
 * @returns {string} Formatted search expression component.
 */
function formatSearchExpressionComponent(tag, op, value, view, supportsStartsWith, supportsRegex) {
    if (op === 'starts_with' &&
        view !== 'LibraryDatabaseAlbumList' &&
        supportsStartsWith === false)
    {
        // MPD does not support starts_with, convert it to regex
        if (supportsRegex === true) {
            op = '=~';
            value = '^' + value;
        }
        else {
            op = 'contains';
        }
    }
    if (searchTagsNoOp.indexOf(tag) !== -1) {
        // These tags need no operator.
        return "(" + tag + " '" + escapeMPD(value) + "')";
    }
    return '(' + tag + ' ' + op + ' ' +
        (op === '>='
            ? value
            : '\'' + escapeMPD(value) + '\''
        ) + ')';
}

/**
 * Creates the MPD search expression component using current application state.
 * @param {string} tag Tag to search.
 * @param {string} op Search operator.
 * @param {string} value Value to search.
 * @returns {string} The search expression component.
 */
function createSearchExpressionComponent(tag, op, value) {
    return formatSearchExpressionComponent(tag, op, value, app.current.view,
        features.featStartsWith, features.featPcre);
}

/**
 * Formats search components and an optional current input value.
 * @param {SearchExpressionPart[]} components Existing crumb components.
 * @param {string} tag Tag selected for the current input.
 * @param {string} op Operator selected for the current input.
 * @param {string} value Current input value.
 * @param {string} view Current view name.
 * @param {boolean} supportsStartsWith Whether MPD supports starts_with.
 * @param {boolean} supportsRegex Whether MPD supports regular expressions.
 * @returns {string} Combined MPD expression, or an empty string when there are no components.
 */
function formatSearchExpression(components, tag, op, value, view, supportsStartsWith, supportsRegex) {
    const expressions = components.map((component) =>
        formatSearchExpressionComponent(component.tag, component.op, component.value,
            view, supportsStartsWith, supportsRegex)
    );
    if (value !== '') {
        expressions.push(formatSearchExpressionComponent(tag, op, value,
            view, supportsStartsWith, supportsRegex));
    }
    return expressions.length > 0
        ? '(' + expressions.join(' AND ') + ')'
        : '';
}

/**
 * Creates the MPD search expression from DOM crumbs and current input.
 * @param {HTMLElement} crumbsEl Crumbs container element.
 * @param {string} tag Tag selected for the current input.
 * @param {string} op Operator selected for the current input.
 * @param {string} value Current input value.
 * @returns {string} Combined MPD search expression.
 */
function createSearchExpression(crumbsEl, tag, op, value) {
    const components = Array.from(crumbsEl.children, (crumb) => ({
        tag: getData(crumb, 'filter-tag'),
        op: getData(crumb, 'filter-op'),
        value: getData(crumb, 'filter-value')
    }));
    return formatSearchExpression(components, tag, op, value, app.current.view,
        features.featStartsWith, features.featPcre);
}

/**
 * Creates a mpd filter expression consisting of base and any tag search
 * @param {string} base the base path
 * @param {string} value value to search in any tag
 * @returns {string} the mpd search expression
 */
function createBaseSearchExpression(base, value) {
    let expression = '(base \'' + escapeMPD(base) + '\')';
    if (isEmptyTag(value) === false) {
        expression += ' AND ' + createSearchExpressionComponent('any', 'contains', value);
    }
    return '(' + expression + ')';
}
