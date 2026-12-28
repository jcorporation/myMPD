"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module modalOverviewShortcut_js */

/**
 * Initializes the modalHomeIcon
 * @returns {void}
 */
function initModalOverviewShortcut() {
    const modalHomeIconCmdInput = elGetById('modalHomeIconCmdInput');
    modalHomeIconCmdInput.addEventListener('change', function() {
        showOverviewShortcutCommandOptions(undefined);
    }, false);

    elGetById('modalHomeIconBgcolorInput').addEventListener('change', function(event) {
        elGetById('modalHomeIconPreview').style.backgroundColor = event.target.value;
    }, false);

    elGetById('modalHomeIconColorInput').addEventListener('change', function(event) {
        elGetById('modalHomeIconPreview').style.color = event.target.value;
    }, false);

    elGetById('modalHomeIconImageInput').addEventListener('change', function(event) {
        const value = getData(event.target, 'value');
        if (value !== '') {
            elGetById('modalHomeIconPreview').style.backgroundImage = getCssImageUri(value);
            elHideId('divHomeIconIcon');
            elClearId('modalHomeIconPreview');
        }
        else {
            elGetById('modalHomeIconPreview').style.backgroundImage = '';
            elShowId('divHomeIconIcon');
            setIconClass(elGetById('modalHomeIconPreview'),
                elGetById('modalHomeIconIconInput').value);
        }
    }, false);

    setDataId('modalHomeIconImageInput', 'cb-filter', 'filterImageSelect');
    setDataId('modalHomeIconImageInput', 'cb-filter-options', ['modalHomeIconImageInput']);

    elGetById('modalHomeIconIconBtn').parentNode.addEventListener('show.bs.menu', function () {
        populateOverviewShortcutIcons();
        const selLig = elGetById('modalHomeIconIconInput').value;
        if (selLig !== '') {
            elGetById('modalHomeIconIconSearch').value = selLig;
            if (selLig !== '') {
                elShow(elGetById('modalHomeIconIconSearch').nextElementSibling);
            }
            else {
                elHide(elGetById('modalHomeIconIconSearch').nextElementSibling);
            }
            filterOverviewShortcutIcons();
        }
    }, false);

    elGetById('modalHomeIconIconList').addEventListener('click', function(event) {
        if (event.target.nodeName === 'BUTTON') {
            event.preventDefault();
            selectOverviewShortcutIcon(event.target);
            uiElements.modalHomeIconIconMenu.hide();
        }
    });

    elGetById('modalHomeIconIconSearch').addEventListener('click', function(event) {
        event.stopPropagation();
    }, false);

    const modalHomeIconSearchCat = elGetById('modalHomeIconSearchCat');
    modalHomeIconSearchCat.addEventListener('click', function(event) {
        event.stopPropagation();
    }, false);

    modalHomeIconSearchCat.addEventListener('change', function() {
        filterOverviewShortcutIcons();
    }, false);

    const modalHomeIconIconSearch = elGetById('modalHomeIconIconSearch');
    modalHomeIconIconSearch.addEventListener('keyup', function() {
        filterOverviewShortcutIcons();
    }, false);
}

/**
 * Opens the add to homescreen modal, this function is called by the add*ToHome functions above.
 * @param {string} cmd action
 * @param {string} name name for the home icon
 * @param {string} icon icon for the home icon
 * @param {string} image picture for the home icon
 * @param {object} options options array
 * @returns {void}
 */
function _addOverviewShortcut(cmd, name, icon, image, options) {
    const modal = elGetById('modalHomeIcon');
    elGetById('modalHomeIconTitle').textContent = tn('Add to homescreen');
    const pageId = /** @type {Window & {getCurrentOverviewPageId: () => string}} */ (/** @type {unknown} */ (window)).getCurrentOverviewPageId();
    setData(modal, 'replace', false);
    setData(modal, 'oldpos', 0);
    setData(modal, 'pageId', pageId);
    const pageSelect = /** @type {HTMLSelectElement} */ (elGetById('modalHomeIconPageInput'));
    /** @type {Window & {populateOverviewPageSelect: (select: HTMLSelectElement, selectedPageId: string) => void}} */ (/** @type {unknown} */ (window)).populateOverviewPageSelect(pageSelect, pageId);
    pageSelect.disabled = false;
    elGetById('modalHomeIconNameInput').value = name;
    elGetById('modalHomeIconBgcolorInput').value = defaults.PARTITION_HIGHLIGHT_COLOR;
    elGetById('modalHomeIconColorInput').value = defaults.PARTITION_HIGHLIGHT_COLOR_CONTRAST;

    populateOverviewShortcutCommandSelect(cmd, options[0]);
    elGetById('modalHomeIconCmdInput').value = cmd;
    elClearId('modalHomeIconCmdOptions');
    showOverviewShortcutCommandOptions(options);
    getOverviewShortcutPictureList();
    const modalHomeIconPreviewEl = elGetById('modalHomeIconPreview');
    const homeIconImageInput = elGetById('modalHomeIconImageInput');
    if (image !== '') {
        homeIconImageInput.value = image;
        setData(homeIconImageInput, 'value', image);
        elGetById('modalHomeIconIconInput').value = '';
        elClear(modalHomeIconPreviewEl);
        modalHomeIconPreviewEl.style.backgroundImage = getCssImageUri(image);
        elHideId('divHomeIconIcon');
    }
    else {
        //use icon
        homeIconImageInput.value = tn('Use icon');
        setData(homeIconImageInput, 'value', '');
        elGetById('modalHomeIconIconInput').value = icon;
        setIconClass(modalHomeIconPreviewEl, icon);
        modalHomeIconPreviewEl.style.backgroundImage = '';
        elShowId('divHomeIconIcon');
    }

    modalHomeIconPreviewEl.style.backgroundColor = defaults.PARTITION_HIGHLIGHT_COLOR;
    modalHomeIconPreviewEl.style.color = defaults.PARTITION_HIGHLIGHT_COLOR_CONTRAST;
    uiElements.modalHomeIcon.show();
}

/**
 * The real edit home icon function
 * @param {number} pos home icon position
 * @param {boolean} replace true = replace existing home icon, false = duplicate home icon
 * @param {string} title title for the modal
 * @param {string} pageId overview page containing the item
 * @returns {void}
 */
function _editOverviewShortcut(pos, replace, title, pageId) {
    elGetById('modalHomeIconTitle').textContent = tn(title);
    sendAPI("MYMPD_API_OVERVIEW_ITEM_GET", {"pageId": pageId, "pos": pos}, function(obj) {
        const modal = elGetById('modalHomeIcon');
        setData(modal, 'replace', replace);
        setData(modal, 'oldpos', pos);
        setData(modal, 'pageId', pageId);
        const pageSelect = /** @type {HTMLSelectElement} */ (elGetById('modalHomeIconPageInput'));
        /** @type {Window & {populateOverviewPageSelect: (select: HTMLSelectElement, selectedPageId: string) => void}} */ (/** @type {unknown} */ (window)).populateOverviewPageSelect(pageSelect, pageId);
        pageSelect.disabled = replace;
        elGetById('modalHomeIconNameInput').value = obj.result.data.name;
        elGetById('modalHomeIconIconInput').value = obj.result.data.icon;
        elGetById('modalHomeIconBgcolorInput').value = obj.result.data.bgcolor;
        elGetById('modalHomeIconColorInput').value = obj.result.data.color;

        populateOverviewShortcutCommandSelect(obj.result.data.cmd, obj.result.data.options[0]);
        elGetById('modalHomeIconCmdInput').value = obj.result.data.cmd;
        showOverviewShortcutCommandOptions(obj.result.data.cmd === 'appGoto'
            ? [JSON.stringify(obj.result.data.route)]
            : obj.result.data.options);
        getOverviewShortcutPictureList();
        elGetById('modalHomeIconImageInput').value = obj.result.data.image === ''
            ? tn('Use icon')
            : obj.result.data.image;
        setData(elGetById('modalHomeIconImageInput'),'value', obj.result.data.image);

        setIconClass(elGetById('modalHomeIconPreview'), obj.result.data.icon);
        elGetById('modalHomeIconPreview').style.backgroundColor = obj.result.data.bgcolor;
        elGetById('modalHomeIconPreview').style.color = obj.result.data.color;

        if (obj.result.data.image === '') {
            elShowId('divHomeIconIcon');
            elGetById('modalHomeIconPreview').style.backgroundImage = '';
        }
        else {
            elHideId('divHomeIconIcon');
            elGetById('modalHomeIconPreview').style.backgroundImage = getCssImageUri(obj.result.data.image);
        }
        //reset icon selection
        elGetById('modalHomeIconIconSearch').value = '';
        elGetById('modalHomeIconSearchCat').value = 'all';
        filterOverviewShortcutIcons();
        //show modal
        cleanupModalId('modalHomeIcon');
        uiElements.modalHomeIcon.show();
    }, false);
}

/**
 * Saves the home icon
 * @param {Element} target triggering element
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function saveOverviewShortcut(target) {
    cleanupModalId('modalHomeIcon');
    btnWaiting(target, true);
    const options = [];
    const optionEls = document.querySelectorAll('#modalHomeIconCmdOptions input, #modalHomeIconCmdOptions select');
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
    const image = getDataId('modalHomeIconImageInput', 'value');
    const modal = elGetById('modalHomeIcon');
    const cmd = elGetById('modalHomeIconCmdInput').value;
    let route;
    if (cmd === 'appGoto') {
        const viewSelect = /** @type {HTMLSelectElement} */ (elGetById('modalHomeIconCmdOptions').querySelector('[name="View"]'));
        route = {...getData(viewSelect, 'route'), "view": viewSelect.value, "profile": options[1] ?? ''};
    }
    const item = {
        "type": "icon",
        "name": elGetById('modalHomeIconNameInput').value,
        "icon": (image === '' ? elGetById('modalHomeIconIconInput').value : ''),
        "bgcolor": elGetById('modalHomeIconBgcolorInput').value,
        "color": elGetById('modalHomeIconColorInput').value,
        "image": image,
        "cmd": cmd,
        "options": cmd === 'appGoto' ? [] : options,
        "layout": {"size": "1x1"}
    };
    if (route !== undefined) {
        item.route = route;
    }
    sendAPI("MYMPD_API_OVERVIEW_ITEM_SAVE", {
        "pageId": getData(modal, 'replace') === true
            ? getData(modal, 'pageId')
            : getSelectValueId('modalHomeIconPageInput'),
        "replace": getData(modal, 'replace'),
        "oldpos": getData(modal, 'oldpos'),
        "item": item
    }, modalClose, true);
}

/**
 * Populates the icon picker
 * @returns {void}
 */
function populateOverviewShortcutIcons() {
    const modalHomeIconIconList = elGetById('modalHomeIconIconList');
    const modalHomeIconSearchCat = elGetById('modalHomeIconSearchCat');
    if (modalHomeIconSearchCat.firstChild !== null) {
        return;
    }
    elClear(modalHomeIconIconList);
    elClear(modalHomeIconSearchCat);
    modalHomeIconSearchCat.appendChild(
        elCreateTextTn('option', {"value": "all"}, 'icon-all')
    );
    for (const icon of bootstrapIconNames) {
        modalHomeIconIconList.appendChild(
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
    elGetById('modalHomeIconIconInput').value = el.getAttribute('title');
    setIconClass(elGetById('modalHomeIconPreview'), el.getAttribute('title'));
    elGetById('modalHomeIconPreview').style.backgroundImage = '';
    elGetById('modalHomeIconImageInput').value = tn('Use icon');
    setData(elGetById('modalHomeIconImageInput'), 'value', '');
}

/**
 * Event handler for icon search
 * @returns {void}
 */
function filterOverviewShortcutIcons() {
    const str = elGetById('modalHomeIconIconSearch').value.toLowerCase();
    const cat = getSelectValueId('modalHomeIconSearchCat');
    const els = document.querySelectorAll('#modalHomeIconIconList button');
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
 * Populates the cmd select box in the add to homescreen dialog
 * @param {string} cmd command
 * @param {string} type one of album, song, dir, search, plist, smartpls
 * @returns {void}
 */
function populateOverviewShortcutCommandSelect(cmd, type) {
    const modalHomeIconCmdInput = elGetById('modalHomeIconCmdInput');
    elClear(modalHomeIconCmdInput);
    switch(cmd) {
        case 'appGoto': {
            modalHomeIconCmdInput.appendChild(
                elCreateTextTn('option', {"value": "appGoto"}, 'Goto view')
            );
            setData(modalHomeIconCmdInput.lastChild, 'options', {"options": ["View", "Profile"]});
            break;
        }
        case 'openExternalLink': {
            modalHomeIconCmdInput.appendChild(
                elCreateTextTn('option', {"value": "openExternalLink"}, 'Open external link')
            );
            setData(modalHomeIconCmdInput.lastChild, 'options', {"options": ["Uri", "newWindow"]});
            break;
        }
        case 'openModal': {
            modalHomeIconCmdInput.appendChild(
                elCreateTextTn('option', {"value": "openModal"}, 'Open modal')
            );
            setData(modalHomeIconCmdInput.lastChild, 'options', {"options": ["Modal"]});
            break;
        }
        case 'execScriptFromOptions': {
            modalHomeIconCmdInput.appendChild(
                elCreateTextTn('option', {"value": "execScriptFromOptions"}, 'Execute script')
            );
            setData(modalHomeIconCmdInput.lastChild, 'options', {"options":["Script", "Arguments"]});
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
            modalHomeIconCmdInput.appendChild(
                elCreateTextTn('option', {"value": "replaceQueue"}, 'Replace queue')
            );
            setData(modalHomeIconCmdInput.lastChild, 'options', {"options": options});
            modalHomeIconCmdInput.appendChild(
                elCreateTextTn('option', {"value": "replacePlayQueue"}, 'Replace queue and play')
            );
            setData(modalHomeIconCmdInput.lastChild, 'options', {"options": options});
            modalHomeIconCmdInput.appendChild(
                elCreateTextTn('option', {"value": "insertAfterCurrentQueue"}, 'Insert after current playing song')
            );
            setData(modalHomeIconCmdInput.lastChild, 'options', {"options": options});
            modalHomeIconCmdInput.appendChild(
                elCreateTextTn('option', {"value": "appendQueue"}, 'Append to queue')
            );
            setData(modalHomeIconCmdInput.lastChild, 'options', {"options": options});
            modalHomeIconCmdInput.appendChild(
                elCreateTextTn('option', {"value": "appendPlayQueue"}, 'Append to queue and play')
            );
            setData(modalHomeIconCmdInput.lastChild, 'options', {"options": options});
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
                modalHomeIconCmdInput.appendChild(
                    elCreateTextTn('option', {"value": "overviewShortcutGoto"}, title)
                );
                setData(modalHomeIconCmdInput.lastChild, 'options', {"options": options});
            }
        }
    }
}

/**
 * Changes the options in the home icon edit modal for the selected cmd.
 * @param {Array} values values to set for the options
 * @returns {void}
 */
function showOverviewShortcutCommandOptions(values) {
    const oldValues = {};
    const optionEls = document.querySelectorAll('#modalHomeIconCmdOptions input, #modalHomeIconCmdOptions select');
    for (const optionEl of optionEls) {
        oldValues[optionEl.name] = optionEl.type === 'checkbox'
            ? boolToStr(getCheckboxValue(optionEl))
            : optionEl.value;
    }
    const modalHomeIconCmdOptions = elGetById('modalHomeIconCmdOptions');
    elClear(modalHomeIconCmdOptions);
    const options = getSelectedOptionDataId('modalHomeIconCmdInput', 'options');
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
            modalHomeIconCmdOptions.appendChild(row);
        }
    }

    const viewSelect = modalHomeIconCmdOptions.querySelector('[name="View"]');
    const profileSelect = modalHomeIconCmdOptions.querySelector('[name="Profile"]');
    if (viewSelect !== null && profileSelect !== null) {
        updateOverviewShortcutProfileSelect(viewSelect, profileSelect);
        viewSelect.addEventListener('change', function() {
            setData(viewSelect, 'route', {"view": viewSelect.value});
            updateOverviewShortcutProfileSelect(viewSelect, profileSelect, 'Default');
        });
    }
}

/**
 * Gets the home icon route from its editor value.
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
        return {"view": app.current.view};
    }
    return {...route};
}

/**
 * Updates the home icon profile choices for the selected view.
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
 * Creates the form element to select the option value for home icon cmd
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
 * Populates the picture list in the home icon edit modal
 * @returns {void}
 */
function getOverviewShortcutPictureList() {
    const selectHomeIconImage = elGetById('modalHomeIconImageInput');
    getImageList(selectHomeIconImage, [{"value": "", "text": tn('Use icon')}], 'thumbs');
}
