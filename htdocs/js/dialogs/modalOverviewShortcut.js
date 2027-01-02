"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalOverviewShortcut_js */

/**
 * Initializes the modalOverviewShortcut
 * @returns {void}
 */
function initModalOverviewShortcut() {
    const form = /** @type {HTMLFormElement} */ (elGetById('modalOverviewShortcutForm'));
    submitFormAPI(form, createOverviewShortcutSubmission);
    const modalOverviewShortcutCmdInput = elGetById('modalOverviewShortcutCmdInput');
    modalOverviewShortcutCmdInput.addEventListener('change', function() {
        showOverviewShortcutCommandOptions(undefined);
    }, false);

    elGetById('modalOverviewShortcutBgcolorInput').addEventListener('change', function(event) {
        elGetById('modalOverviewShortcutPreview').style.backgroundColor = event.target.value;
    }, false);

    elGetById('modalOverviewShortcutColorInput').addEventListener('change', function(event) {
        elGetById('modalOverviewShortcutPreview').style.color = event.target.value;
    }, false);

    elGetById('modalOverviewShortcutImageInput').addEventListener('change', function(event) {
        const value = getData(event.target, 'value');
        if (value !== '') {
            elGetById('modalOverviewShortcutPreview').style.backgroundImage = getCssImageUri(value);
            elHideId('divOverviewShortcutIcon');
            elClearId('modalOverviewShortcutPreview');
        }
        else {
            elGetById('modalOverviewShortcutPreview').style.backgroundImage = '';
            elShowId('divOverviewShortcutIcon');
            setIconClass(elGetById('modalOverviewShortcutPreview'),
                elGetById('modalOverviewShortcutIconInput').value);
        }
    }, false);

    setDataId('modalOverviewShortcutImageInput', 'cb-filter', 'filterImageSelect');
    setDataId('modalOverviewShortcutImageInput', 'cb-filter-options', ['modalOverviewShortcutImageInput']);

    elGetById('modalOverviewShortcutIconBtn').parentNode.addEventListener('show.bs.menu', function () {
        populateOverviewShortcutIcons();
        const selLig = elGetById('modalOverviewShortcutIconInput').value;
        if (selLig !== '') {
            elGetById('modalOverviewShortcutIconSearch').value = selLig;
            elShow(elGetById('modalOverviewShortcutIconSearch').nextElementSibling);
            filterOverviewShortcutIcons();
        }
    }, false);

    elGetById('modalOverviewShortcutIconList').addEventListener('click', function(event) {
        if (event.target.nodeName === 'BUTTON') {
            event.preventDefault();
            selectOverviewShortcutIcon(event.target);
            uiElements.modalOverviewShortcutIconMenu.hide();
        }
    });

    elGetById('modalOverviewShortcutIconSearch').addEventListener('click', function(event) {
        event.stopPropagation();
    }, false);

    const modalOverviewShortcutSearchCat = elGetById('modalOverviewShortcutSearchCat');
    modalOverviewShortcutSearchCat.addEventListener('click', function(event) {
        event.stopPropagation();
    }, false);

    modalOverviewShortcutSearchCat.addEventListener('change', function() {
        filterOverviewShortcutIcons();
    }, false);

    const modalOverviewShortcutIconSearch = elGetById('modalOverviewShortcutIconSearch');
    modalOverviewShortcutIconSearch.addEventListener('keyup', function() {
        filterOverviewShortcutIcons();
    }, false);
}

/**
 * Opens the add-to-overview shortcut modal, this function is called by the add*Shortcut functions above.
 * @param {string} cmd action
 * @param {string} name name for the overview shortcut
 * @param {string} icon icon for the overview shortcut
 * @param {string} image picture for the overview shortcut
 * @param {object} options options array
 * @returns {void}
 */
function _addOverviewShortcut(cmd, name, icon, image, options) {
    const modal = elGetById('modalOverviewShortcut');
    elGetById('modalOverviewShortcutTitle').textContent = tn('Add to overview');
    const pageId = /** @type {Window & {getCurrentOverviewPageId: () => string}} */ (/** @type {unknown} */ (window)).getCurrentOverviewPageId();
    setData(modal, 'replace', false);
    setData(modal, 'pos', 0);
    setData(modal, 'pageId', pageId);
    const pageSelect = /** @type {HTMLSelectElement} */ (elGetById('modalOverviewShortcutPageInput'));
    /** @type {Window & {populateOverviewPageSelect: (select: HTMLSelectElement, selectedPageId: string) => void}} */ (/** @type {unknown} */ (window)).populateOverviewPageSelect(pageSelect, pageId);
    pageSelect.disabled = false;
    elGetById('modalOverviewShortcutNameInput').value = name;
    elGetById('modalOverviewShortcutBgcolorInput').value = defaults.PARTITION_HIGHLIGHT_COLOR;
    elGetById('modalOverviewShortcutColorInput').value = defaults.PARTITION_HIGHLIGHT_COLOR_CONTRAST;

    populateOverviewShortcutCommandSelect(cmd, options[0]);
    elGetById('modalOverviewShortcutCmdInput').value = cmd;
    elClearId('modalOverviewShortcutCmdOptions');
    showOverviewShortcutCommandOptions(options);
    getOverviewShortcutPictureList();
    const modalOverviewShortcutPreviewEl = elGetById('modalOverviewShortcutPreview');
    const overviewShortcutImageInput = elGetById('modalOverviewShortcutImageInput');
    if (image !== '') {
        overviewShortcutImageInput.value = image;
        setData(overviewShortcutImageInput, 'value', image);
        elGetById('modalOverviewShortcutIconInput').value = '';
        elClear(modalOverviewShortcutPreviewEl);
        modalOverviewShortcutPreviewEl.style.backgroundImage = getCssImageUri(image);
        elHideId('divOverviewShortcutIcon');
    }
    else {
        //use icon
        overviewShortcutImageInput.value = tn('Use icon');
        setData(overviewShortcutImageInput, 'value', '');
        elGetById('modalOverviewShortcutIconInput').value = icon;
        setIconClass(modalOverviewShortcutPreviewEl, icon);
        modalOverviewShortcutPreviewEl.style.backgroundImage = '';
        elShowId('divOverviewShortcutIcon');
    }

    modalOverviewShortcutPreviewEl.style.backgroundColor = defaults.PARTITION_HIGHLIGHT_COLOR;
    modalOverviewShortcutPreviewEl.style.color = defaults.PARTITION_HIGHLIGHT_COLOR_CONTRAST;
    uiElements.modalOverviewShortcut.show();
}

/**
 * The real edit overview shortcut function
 * @param {number} pos overview shortcut position
 * @param {boolean} replace true = replace existing overview shortcut, false = duplicate overview shortcut
 * @param {string} title title for the modal
 * @param {string} pageId overview page containing the item
 * @returns {void}
 */
function _editOverviewShortcut(pos, replace, title, pageId) {
    elGetById('modalOverviewShortcutTitle').textContent = tn(title);
    sendAPI("MYMPD_API_OVERVIEW_ITEM_GET", {"pageId": pageId, "pos": pos}, function(obj) {
        const modal = elGetById('modalOverviewShortcut');
        setData(modal, 'replace', replace);
        setData(modal, 'pos', pos);
        setData(modal, 'pageId', pageId);
        const pageSelect = /** @type {HTMLSelectElement} */ (elGetById('modalOverviewShortcutPageInput'));
        /** @type {Window & {populateOverviewPageSelect: (select: HTMLSelectElement, selectedPageId: string) => void}} */ (/** @type {unknown} */ (window)).populateOverviewPageSelect(pageSelect, pageId);
        pageSelect.disabled = replace;
        elGetById('modalOverviewShortcutNameInput').value = obj.result.data.name;
        elGetById('modalOverviewShortcutIconInput').value = obj.result.data.icon;
        elGetById('modalOverviewShortcutBgcolorInput').value = obj.result.data.bgcolor;
        elGetById('modalOverviewShortcutColorInput').value = obj.result.data.color;

        populateOverviewShortcutCommandSelect(obj.result.data.cmd, obj.result.data.options[0]);
        elGetById('modalOverviewShortcutCmdInput').value = obj.result.data.cmd;
        showOverviewShortcutCommandOptions(obj.result.data.cmd === 'appGoto'
            ? [JSON.stringify(obj.result.data.route)]
            : obj.result.data.options);
        getOverviewShortcutPictureList();
        elGetById('modalOverviewShortcutImageInput').value = obj.result.data.image === ''
            ? tn('Use icon')
            : obj.result.data.image;
        setData(elGetById('modalOverviewShortcutImageInput'),'value', obj.result.data.image);

        setIconClass(elGetById('modalOverviewShortcutPreview'), obj.result.data.icon);
        elGetById('modalOverviewShortcutPreview').style.backgroundColor = obj.result.data.bgcolor;
        elGetById('modalOverviewShortcutPreview').style.color = obj.result.data.color;

        if (obj.result.data.image === '') {
            elShowId('divOverviewShortcutIcon');
            elGetById('modalOverviewShortcutPreview').style.backgroundImage = '';
        }
        else {
            elHideId('divOverviewShortcutIcon');
            elGetById('modalOverviewShortcutPreview').style.backgroundImage = getCssImageUri(obj.result.data.image);
        }
        //reset icon selection
        elGetById('modalOverviewShortcutIconSearch').value = '';
        elGetById('modalOverviewShortcutSearchCat').value = 'all';
        filterOverviewShortcutIcons();
        //show modal
        cleanupModalId('modalOverviewShortcut');
        uiElements.modalOverviewShortcut.show();
    }, false);
}

/**
 * Creates the overview shortcut save request.
 * @returns {object} API submission
 */
function createOverviewShortcutSubmission() {
    const options = [];
    const optionEls = document.querySelectorAll('#modalOverviewShortcutCmdOptions input, #modalOverviewShortcutCmdOptions select');
    for (const optionEl of optionEls) {
        if (optionEl.nodeName === 'SELECT') {
            options.push(getSelectValue(optionEl));
        }
        else if (optionEl.type === 'checkbox') {
            options.push(boolToStr(getCheckboxValue(optionEl)));
        }
        else {
            options.push(optionEl.value);
        }
    }
    const image = getDataId('modalOverviewShortcutImageInput', 'value');
    const modal = elGetById('modalOverviewShortcut');
    const cmd = elGetById('modalOverviewShortcutCmdInput').value;
    let route;
    if (cmd === 'appGoto') {
        const viewSelect = /** @type {HTMLSelectElement} */ (elGetById('modalOverviewShortcutCmdOptions').querySelector('[name="View"]'));
        route = {...getData(viewSelect, 'route'), "view": viewSelect.value, "profile": options[1] ?? ''};
        for (const name of ['Filter', 'Sort', 'Offset', 'Limit', 'Tag', 'Search']) {
            const optionEl = elGetById('modalOverviewShortcutCmdOptions').querySelector('[name="' + name + '"]');
            const key = name.toLowerCase();
            const value = optionEl.value;
            if ((name === 'Offset' || name === 'Limit') && value === '') {
                delete route[key];
            }
            else if (name === 'Offset' || name === 'Limit') {
                route[key] = Number(value);
            }
            else if (name === 'Sort' && value === '') {
                delete route[key];
            }
            else if (name === 'Sort' || ((name === 'Tag' || name === 'Search') && value.startsWith('['))) {
                try {
                    route[key] = JSON.parse(value);
                }
                catch {
                    route[key] = value;
                }
            }
            else {
                route[key] = value;
            }
        }
    }
    const item = {
        "type": "icon",
        "name": elGetById('modalOverviewShortcutNameInput').value,
        "icon": (image === '' ? elGetById('modalOverviewShortcutIconInput').value : ''),
        "bgcolor": elGetById('modalOverviewShortcutBgcolorInput').value,
        "color": elGetById('modalOverviewShortcutColorInput').value,
        "image": image,
        "cmd": cmd,
        "options": cmd === 'appGoto' ? [] : options,
        "layout": {"size": "1x1"}
    };
    if (route !== undefined) {
        item.route = route;
    }
    return {
        "errorPrefix": 'modalOverviewShortcut',
        "requests": [{
            "method": 'MYMPD_API_OVERVIEW_ITEM_SAVE',
            "params": {
                "pageId": getData(modal, 'replace') === true
                    ? getData(modal, 'pageId')
                    : getSelectValueId('modalOverviewShortcutPageInput'),
                "replace": getData(modal, 'replace'),
                "pos": getData(modal, 'pos'),
                "item": item
            }
        }]
    };
}

/**
 * Populates the icon picker
 * @returns {void}
 */
function populateOverviewShortcutIcons() {
    const modalOverviewShortcutIconList = elGetById('modalOverviewShortcutIconList');
    const modalOverviewShortcutSearchCat = elGetById('modalOverviewShortcutSearchCat');
    if (modalOverviewShortcutSearchCat.firstChild !== null) {
        return;
    }
    elClear(modalOverviewShortcutIconList);
    elClear(modalOverviewShortcutSearchCat);
    modalOverviewShortcutSearchCat.appendChild(
        elCreateTextTn('option', {"value": "all"}, 'icon-all')
    );
    for (const icon of bootstrapIconNames) {
        modalOverviewShortcutIconList.appendChild(
            elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "btn-sm", "myMPDicon", "m-1"], "title": icon, "data-cat": "all"}, icon)
        );
    }
}

/**
 * Event handler for selecting a icon
 * @param {EventTarget} el selected element
 * @returns {void}
 */
function selectOverviewShortcutIcon(el) {
    elGetById('modalOverviewShortcutIconInput').value = el.getAttribute('title');
    setIconClass(elGetById('modalOverviewShortcutPreview'), el.getAttribute('title'));
    elGetById('modalOverviewShortcutPreview').style.backgroundImage = '';
    elGetById('modalOverviewShortcutImageInput').value = tn('Use icon');
    setData(elGetById('modalOverviewShortcutImageInput'), 'value', '');
}

/**
 * Event handler for icon search
 * @returns {void}
 */
function filterOverviewShortcutIcons() {
    const str = elGetById('modalOverviewShortcutIconSearch').value.toLowerCase();
    const cat = getSelectValueId('modalOverviewShortcutSearchCat');
    const els = document.querySelectorAll('#modalOverviewShortcutIconList button');
    for (let i = 0, j = els.length; i < j; i++) {
        if ((str === '' || els[i].getAttribute('title').indexOf(str) > -1) &&
            (cat === 'all' || els[i].getAttribute('data-cat') === cat))
        {
            elShow(els[i]);
            if (els[i].getAttribute('title') === str) {
                els[i].classList.add("active");
            }
            else {
                els[i].classList.remove("active");
            }
        }
        else {
            elHide(els[i]);
            els[i].classList.remove("active");
        }
    }
}

/**
 * Populates the cmd select box in the Add to overview dialog
 * @param {string} cmd command
 * @param {string} type one of album, song, dir, search, plist, smartpls
 * @returns {void}
 */
function populateOverviewShortcutCommandSelect(cmd, type) {
    const modalOverviewShortcutCmdInput = elGetById('modalOverviewShortcutCmdInput');
    elClear(modalOverviewShortcutCmdInput);
    switch(cmd) {
        case 'appGoto': {
            modalOverviewShortcutCmdInput.appendChild(
                elCreateTextTn('option', {"value": "appGoto"}, 'Goto view')
            );
            setData(modalOverviewShortcutCmdInput.lastChild, 'options', {"options": ["View", "Profile", "Filter", "Sort", "Offset", "Limit", "Tag", "Search"]});
            break;
        }
        case 'openExternalLink': {
            modalOverviewShortcutCmdInput.appendChild(
                elCreateTextTn('option', {"value": "openExternalLink"}, 'Open external link')
            );
            setData(modalOverviewShortcutCmdInput.lastChild, 'options', {"options": ["Uri", "newWindow"]});
            break;
        }
        case 'openModal': {
            modalOverviewShortcutCmdInput.appendChild(
                elCreateTextTn('option', {"value": "openModal"}, 'Open modal')
            );
            setData(modalOverviewShortcutCmdInput.lastChild, 'options', {"options": ["Modal"]});
            break;
        }
        case 'execScriptFromOptions': {
            modalOverviewShortcutCmdInput.appendChild(
                elCreateTextTn('option', {"value": "execScriptFromOptions"}, 'Execute script')
            );
            setData(modalOverviewShortcutCmdInput.lastChild, 'options', {"options":["Script", "Arguments"]});
            break;
        }
        default: {
            const options = ["Type"];
            if (type === 'search') {
                options.push('Expression', 'Sort', 'Sortdesc');
            }
            else if (type === 'album') {
                options.push('AlbumId');
            }
            else {
                options.push('Uri');
            }
            modalOverviewShortcutCmdInput.appendChild(
                elCreateTextTn('option', {"value": "replaceQueue"}, 'Replace queue')
            );
            setData(modalOverviewShortcutCmdInput.lastChild, 'options', {"options": options});
            modalOverviewShortcutCmdInput.appendChild(
                elCreateTextTn('option', {"value": "replacePlayQueue"}, 'Replace queue and play')
            );
            setData(modalOverviewShortcutCmdInput.lastChild, 'options', {"options": options});
            modalOverviewShortcutCmdInput.appendChild(
                elCreateTextTn('option', {"value": "insertAfterCurrentQueue"}, 'Insert after current playing song')
            );
            setData(modalOverviewShortcutCmdInput.lastChild, 'options', {"options": options});
            modalOverviewShortcutCmdInput.appendChild(
                elCreateTextTn('option', {"value": "appendQueue"}, 'Append to queue')
            );
            setData(modalOverviewShortcutCmdInput.lastChild, 'options', {"options": options});
            modalOverviewShortcutCmdInput.appendChild(
                elCreateTextTn('option', {"value": "appendPlayQueue"}, 'Append to queue and play')
            );
            setData(modalOverviewShortcutCmdInput.lastChild, 'options', {"options": options});
            if (type === 'dir' ||
                type === 'search' ||
                type === 'plist' ||
                type === 'smartpls' ||
                type === 'album')
            {
                const title = type === 'dir'
                    ? 'Open directory'
                    : type === 'search'
                        ? 'Show search'
                        : type === 'album'
                            ? 'Album details'
                            : 'View playlist';
                modalOverviewShortcutCmdInput.appendChild(
                    elCreateTextTn('option', {"value": "overviewShortcutGoto"}, title)
                );
                setData(modalOverviewShortcutCmdInput.lastChild, 'options', {"options": options});
            }
        }
    }
}

/**
 * Changes the options in the overview shortcut edit modal for the selected cmd.
 * @param {Array} values values to set for the options
 * @returns {void}
 */
function showOverviewShortcutCommandOptions(values) {
    const oldValues = {};
    const optionEls = document.querySelectorAll('#modalOverviewShortcutCmdOptions input, #modalOverviewShortcutCmdOptions select');
    for (const optionEl of optionEls) {
        oldValues[optionEl.name] = optionEl.type === 'checkbox'
            ? boolToStr(getCheckboxValue(optionEl))
            : optionEl.value;
    }
    const modalOverviewShortcutCmdOptions = elGetById('modalOverviewShortcutCmdOptions');
    elClear(modalOverviewShortcutCmdOptions);
    const options = getSelectedOptionDataId('modalOverviewShortcutCmdInput', 'options');
    const route = options?.options.includes('View')
        ? getOverviewShortcutRoute(values?.[0] ?? oldValues.View)
        : undefined;
    if (options !== undefined) {
        for (let i = 0, j = options.options.length; i < j; i++) {
            let value = values !== undefined
                ? values[i] !== undefined
                    ? values[i]
                    : ''
                : '';
            if (options.options[i] === 'View') {
                value = route.view;
            }
            else if (options.options[i] === 'Profile') {
                value = route.profile || 'Default';
            }
            else if (['Filter', 'Sort', 'Offset', 'Limit', 'Tag', 'Search'].includes(options.options[i])) {
                value = route[options.options[i].toLowerCase()] ?? '';
            }
            else if (value === '' && oldValues[options.options[i]] !== undefined) {
                value = oldValues[options.options[i]];
            }
            if (typeof value === 'object') {
                value = JSON.stringify(value);
            }
            const option = createOverviewShortcutCommandOptionElement(options.options[i], value);
            if (options.options[i] === 'View') {
                setData(option, 'route', route);
            }
            const row = elCreateNodes('div', {"class": ["mb-5", "row"]}, [
                elCreateTextTn('label', {"class": ["sm:col-4"]}, options.options[i] === 'Profile' ? 'Layout profile' : options.options[i]),
                elCreateNode('div', {"class": ["sm:col-8"]}, option)
            ]);
            modalOverviewShortcutCmdOptions.appendChild(row);
        }
    }

    const viewSelect = modalOverviewShortcutCmdOptions.querySelector('[name="View"]');
    const profileSelect = modalOverviewShortcutCmdOptions.querySelector('[name="Profile"]');
    if (viewSelect !== null && profileSelect !== null) {
        updateOverviewShortcutProfileSelect(viewSelect, profileSelect);
        viewSelect.addEventListener('change', function() {
            const viewRoute = normalizeRoute({"view": viewSelect.value});
            setData(viewSelect, 'route', viewRoute);
            for (const name of ['Filter', 'Sort', 'Offset', 'Limit', 'Tag', 'Search']) {
                const optionEl = modalOverviewShortcutCmdOptions.querySelector('[name="' + name + '"]');
                const value = viewRoute[name.toLowerCase()];
                optionEl.value = typeof value === 'object'
                    ? JSON.stringify(value)
                    : String(value ?? '');
            }
            updateOverviewShortcutProfileSelect(viewSelect, profileSelect, 'Default');
        });
    }
}

/**
 * Gets the overview shortcut route from its editor value.
 * @param {object|string|undefined} value route object or serialized route
 * @returns {object} route object
 */
function getOverviewShortcutRoute(value) {
    let route = value;
    if (typeof route === 'string') {
        try {
            route = JSON.parse(route);
        }
        catch {
            route = Object.prototype.hasOwnProperty.call(app.views, route)
                ? {"view": route}
                : undefined;
        }
    }
    if (route === null || typeof route !== 'object' || Array.isArray(route) ||
        typeof route.view !== 'string' || Object.prototype.hasOwnProperty.call(app.views, route.view) === false)
    {
        return normalizeRoute({"view": app.current.view});
    }
    return normalizeRoute(route);
}

/**
 * Updates the overview shortcut profile choices for the selected view.
 * @param {HTMLSelectElement} viewSelect view selector
 * @param {HTMLSelectElement} profileSelect profile selector
 * @param {string} [selectedProfile] profile to select, if provided
 * @returns {void}
 */
function updateOverviewShortcutProfileSelect(viewSelect, profileSelect, selectedProfile) {
    const route = getData(viewSelect, 'route');
    elClear(profileSelect);
    profileSelect.appendChild(elCreateTextTn('option', {"value": "Default"}, 'Default layout'));
    for (const profile of settings.viewProfiles.filter(item =>
        item.view === 'view' + viewSelect.value && item.name !== 'Default'
    )) {
        profileSelect.appendChild(elCreateText('option', {"value": profile.name}, profile.name));
    }
    const profile = selectedProfile ?? (typeof route.profile === 'string' && route.profile !== ''
        ? route.profile
        : 'Default');
    profileSelect.value = profile;
    if (profileSelect.value !== profile) {
        profileSelect.value = 'Default';
    }
}

/**
 * Creates the form element to select the option value for overview shortcut cmd
 * @param {string} name name of the element
 * @param {string} value value of the element
 * @returns {HTMLElement} the created form element
 */
function createOverviewShortcutCommandOptionElement(name, value) {
    switch(name) {
        case 'View': {
            const viewLabels = {
                "Home": 'Home',
                "LibraryOverview": 'Library',
                "LibrarySearch": 'Search songs',
                "LibraryFilesystem": 'Filesystem',
                "LibraryPlaylistList": 'Playlists',
                "LibraryPlaylistDetail": 'Playlist',
                "LibraryDatabaseTagList": 'Tags',
                "LibraryDatabaseAlbumList": 'Albums',
                "LibraryDatabaseAlbumDetail": 'Album details',
                "PlaybackOverview": 'Playback',
                "PlaybackNowPlaying": 'Now playing',
                "PlaybackQueueCurrent": 'Current queue',
                "PlaybackQueueLastPlayed": 'Last played',
                "PlaybackQueueJukeboxSong": 'Jukebox Queue (songs)',
                "PlaybackQueueJukeboxAlbum": 'Jukebox Queue (albums)',
                "RadioFavorites": 'Radio favorites',
                "RadioWebradiodb": 'WebradioDB'
            };
            const select = elCreateEmpty('select', {"class": ["form-control", "border-secondary"], "name": name});
            for (const view of Object.keys(viewLabels)) {
                if (Object.prototype.hasOwnProperty.call(app.views, view)) {
                    select.appendChild(elCreateTextTn('option', {"value": view}, viewLabels[view]));
                }
            }
            select.value = value;
            return select;
        }
        case 'Profile':
            return elCreateEmpty('select', {"class": ["form-control", "border-secondary"], "name": name});
        case 'Offset':
        case 'Limit': {
            const input = /** @type {HTMLInputElement} */ (elCreateEmpty('input', {"class": ["form-control", "border-secondary"], "name": name, "value": value}));
            input.type = 'number';
            input.min = '0';
            return input;
        }
        case 'Modal': {
            const sel = elCreateEmpty('select', {"class": ["form-control", "border-secondary"], "name": name});
            for (const v of ["modalConnection", "modalSettings", "modalMaintenance", "modalScripts",
                             "modalTimer", "modalTrigger", "modalMounts", "modalAbout"])
            {
                sel.appendChild(
                    elCreateTextTn('option', {"value": v}, v)
                );
            }
            sel.value = value;
            if (sel.selectedIndex === -1) {
                sel.selectedIndex = 0;
            }
            return sel;
        }
        case 'newWindow': {
            return elCreateCheckbox(value !== 'false', {"name": name});
        }
        default:
            return elCreateEmpty('input', {"class": ["form-control", "border-secondary"], "name": name, "value": value});
    }
}

/**
 * Populates the picture list in the overview shortcut edit modal
 * @returns {void}
 */
function getOverviewShortcutPictureList() {
    const selectOverviewShortcutImage = elGetById('modalOverviewShortcutImageInput');
    getImageList(selectOverviewShortcutImage, [{"value": "", "text": tn('Use icon')}], 'thumbs');
}
