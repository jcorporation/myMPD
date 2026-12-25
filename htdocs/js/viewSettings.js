"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewSettings_js */

/**
 * Creates the column check list for views
 * @param {EventTarget} target event target
 * @param {HTMLElement} contextMenuTitle title element
 * @param {HTMLElement} contextMenuBody element to append the menu item
 * @param {HTMLElement} contextMenuFooter drawer footer for profile actions
 * @returns {void}
 */
function createMenuViewSettings(target, contextMenuTitle, contextMenuBody, contextMenuFooter) {
    const viewName = app.current.view;
    app.viewProfileDraft = createViewProfileDraft(viewName, app.current.profile);
    createViewProfileControls(contextMenuBody, contextMenuFooter, viewName);
    if (viewName !== 'Playback' && viewName !== 'BrowseDatabaseAlbumDetail') {
        contextMenuBody.appendChild(
            elCreateNodes('div', {'class': ["row"]}, [
                elCreateTextTn('label', {'class': ["col-4", "col-form-label"]}, 'Mode'),
                elCreateNode('div', {'class': ["col-8"]},
                    elCreateNodes('div', {'class': ["btn-group", "w-100"], "id": "viewSettingsMode"}, [
                        elCreateTextTn('button', {"class": ["btn-solid", "theme-secondary"], 'data-value': 'table'}, 'Table'),
                        elCreateTextTn('button', {"class": ["btn-solid", "theme-secondary"], 'data-value': 'grid'}, 'Grid'),
                        elCreateTextTn('button', {"class": ["btn-solid", "theme-secondary"], 'data-value': 'list'}, 'List')
                    ])
                )
            ])
        );
        toggleBtnGroupValueId('viewSettingsMode', app.viewProfileDraft['view' + viewName].mode);
        for (const btn of elGetById('viewSettingsMode').childNodes) {
            btn.addEventListener('click', function(event) {
                toggleBtnGroup(event.target);
                event.preventDefault();
                event.stopPropagation();
            }, false);
        }
    }

    contextMenuBody.classList.add("px-5");
    if (viewName === 'BrowseDatabaseAlbumDetail') {
        createMenuColumnsAppid('BrowseDatabaseAlbumDetailInfo', contextMenuBody);
        contextMenuBody.appendChild(elCreateTextTn('h3', {"class": ["drawer-title", "mt-9", "mb-3"]}, 'Song list'));
        createViewSortControls(contextMenuBody, app.viewProfileDraft['view' + viewName].sort);
    }
    createMenuColumnsAppid(viewName, contextMenuBody);
}

/**
 * Creates controls for selecting, saving and deleting view profiles.
 * @param {HTMLElement} contextMenuBody element to append the controls to
 * @param {HTMLElement} contextMenuFooter drawer footer for profile actions
 * @param {string} viewName route view ID
 * @returns {void}
 */
function createViewProfileControls(contextMenuBody, contextMenuFooter, viewName) {
    const view = 'view' + viewName;
    let activeProfile = app.current.profile || 'Default';
    const profiles = settings.viewProfiles.filter(profile =>
        profile.view === view && profile.name !== 'Default'
    );
    const name = /** @type {HTMLInputElement} */ (elCreateEmpty('input', {
        "id": "viewProfileSelect",
        "class": ["form-control", "combobox-input"],
        "type": "text",
        "maxlength": 64,
        "required": true,
        "data-placeholder-phrase": "New profile name",
        "placeholder": tn('New profile name'),
        "aria-label": tn('Layout profile')
    }));
    const profileMenu = elCreateEmpty('div', {"class": ["menu"]});
    profileMenu.appendChild(elCreateTextTn('button', {"type": "button", "class": ["menu-item"], "data-bs-value": "Default"}, 'Default'));
    for (const profile of profiles) {
        profileMenu.appendChild(elCreateText('button', {"type": "button", "class": ["menu-item"], "data-bs-value": profile.name}, profile.name));
    }

    const showAllProfiles = function() {
        for (const option of profileMenu.querySelectorAll('.menu-item[data-bs-value]')) {
            option.style.display = '';
        }
    };
    name.addEventListener('focus', showAllProfiles);
    name.addEventListener('click', showAllProfiles);
    name.addEventListener('input', function() {
        if (name.checkValidity() === true) {
            name.classList.remove('is-invalid');
        }
    });
    const profileControl = elCreateNodes('div', {"data-bs-toggle": "combobox"}, [
        elCreateNode('div', {"class": ["input-group"]}, name)
    ]);
    const nameField = elCreateNodes('div', {"class": ["form-field", "mb-5"]}, [
        profileControl,
        profileMenu,
        elCreateTextTn('div', {"class": ["invalid-feedback"]}, 'Invalid name')
    ]);
    contextMenuBody.appendChild(nameField);
    const toolbar = elCreateEmpty('div', {"class": ["btn-toolbar", "flex-nowrap", "gap-2", "w-100", "mt-4", "justify-content-between"], "role": "toolbar"});

    const toolbarLeft = elCreateEmpty('div', {"class": ["gap-2"]});

    const save = elCreateTextTn('button', {
        "type": "button",
        "class": ["btn-solid", "theme-primary", "me-3"],
        "data-phrase": "Save and apply"
    }, tn('Save and apply'));
    save.addEventListener('click', function(event) {
        event.preventDefault();
        name.value = name.value.trim();
        if (name.value !== '' && name.checkValidity() === false) {
            name.classList.add('is-invalid');
            name.focus();
            return;
        }
        name.classList.remove('is-invalid');
        const selectedProfile = profileCombobox.getValues()[0];
        saveView(viewName, (selectedProfile ?? name.value) || activeProfile);
    });
    toolbarLeft.appendChild(save);

    const addHome = elCreateIcon('button', {
        "type": "button",
        "class": ["btn-solid", "theme-secondary", "myMPDicon"],
        "data-title-phrase": "Add view to homescreen",
        "title": tn('Add view to homescreen')
    }, 'house-add');
    addHome.addEventListener('click', function(event) {
        event.preventDefault();
        addViewToHome();
    });
    toolbarLeft.appendChild(addHome);
    toolbar.append(toolbarLeft);

    const remove = /** @type {HTMLButtonElement} */ (elCreateIcon('button', {
        "id": "viewProfileDelete",
        "type": "button",
        "class": ["btn-solid", "theme-secondary", "myMPDicon"],
        "data-title-phrase": "Delete profile",
        "title": tn('Delete profile')
    }, 'trash'));
    remove.disabled = true;
    remove.addEventListener('click', function(event) {
        event.preventDefault();
        const selectedProfiles = profileCombobox.getValues();
        const profileName = selectedProfiles[0];
        if (profileName === undefined || profileName === 'Default') {
            return;
        }
        sendAPI('MYMPD_API_VIEW_RM', {"view": view, "name": profileName}, function() {
            getSettings(function(obj) {
                if (parseSettings(obj) === false) {
                    return;
                }
                for (const option of profileMenu.querySelectorAll('.menu-item[data-bs-value]')) {
                    if (option.getAttribute('data-bs-value') === profileName) {
                        option.remove();
                        break;
                    }
                }
                profileCombobox.add('Default');
            });
        }, true);
    });
    toolbar.appendChild(remove);
    contextMenuFooter.appendChild(toolbar);

    // @ts-expect-error Combobox is exported by the Bootstrap bundle.
    const profileCombobox = MympdBootstrap.Combobox.getOrCreateInstance(profileControl);
    profileControl.addEventListener('change.bs.combobox', function() {
        const selectedProfiles = profileCombobox.getValues();
        if (selectedProfiles.length === 0) {
            remove.disabled = true;
            return;
        }
        showAllProfiles();
        const profileName = selectedProfiles[0];
        activeProfile = profileName;
        app.viewProfileDraft = createViewProfileDraft(viewName, profileName === 'Default' ? '' : profileName);
        name.value = profileName === 'Default' ? '' : profileName;
        name.classList.remove('is-invalid');
        remove.disabled = profileName === 'Default';
        updateViewSettingsControls(viewName);
    });
    const initialProfile = app.current.profile || 'Default';
    profileCombobox.add(initialProfile);
    if (initialProfile === 'Default') {
        name.value = '';
    }

}

/**
 * Creates sort controls for the album-detail song list.
 * @param {HTMLElement} contextMenuBody element to append controls to
 * @param {object} sort current sort settings
 * @returns {void}
 */
function createViewSortControls(contextMenuBody, sort) {
    const select = elCreateEmpty('select', { "id": "viewSettingsSort", "class": ["form-control", "mb-3"] });
    const row1 = elCreateNodes('div', { "class": ["row"] }, [
        elCreateTextTn('label', { "for": "viewSettingsSort", "class": ["sm:col-4", "col-form-label"] }, 'Sort by'),
        elCreateNode('div', { "class": ["sm:col-8"] },
            select
        )
    ]);
    contextMenuBody.appendChild(row1);
    addTagListSelect('viewSettingsSort', 'tagList');
    select.value = sort.tag;

    const desc = elCreateCheckbox(sort.desc);
    desc.id = 'viewSettingsSortDesc';
    contextMenuBody.appendChild(
        elCreateNodes('div', { "class": ["row"] }, [
            elCreateTextTn('label', { "for": "viewSettingsSortDesc", "class": ["sm:col-4", "col-form-label"] }, 'Descending'),
            elCreateNode('div', { "class": ["sm:col-8"] }, desc)
        ])
    );
}

/**
 * Re-populates the view settings controls for the selected draft profile.
 * @param {string} viewName route view ID
 * @returns {void}
 */
function updateViewSettingsControls(viewName) {
    const mode = elGetById('viewSettingsMode');
    if (mode !== null) {
        toggleBtnGroupValueId('viewSettingsMode', app.viewProfileDraft['view' + viewName].mode);
    }
    for (const target of getViewProfileTargets(viewName)) {
        const fieldsForm = elGetById(target + 'FieldsSelect');
        if (fieldsForm !== null) {
            elClear(fieldsForm);
            setViewOptions(target, fieldsForm, app.viewProfileDraft['view' + target]);
        }
    }
    const sort = elGetById('viewSettingsSort');
    if (sort !== null) {
        const config = app.viewProfileDraft['view' + viewName].sort;
        sort.value = config.tag;
        setCheckboxValueId('viewSettingsSortDesc', config.desc);
    }
}

/**
 * Creates the column check list for a view.
 * @param {string} appid application view ID
 * @param {HTMLElement} contextMenuBody element to append the menu
 * @returns {void}
 */
function createMenuColumnsAppid(appid, contextMenuBody) {
    const form = elCreateEmpty('form', {"id": appid + 'FieldsSelect'});
    setViewOptions(appid, form, app.viewProfileDraft['view' + appid]);
    contextMenuBody.appendChild(form);
}

/**
 * Returns view settings that are edited and saved as one profile.
 * @param {string} viewName route view ID
 * @returns {Array<string>} setting view IDs
 */
function getViewProfileTargets(viewName) {
    return viewName === 'BrowseDatabaseAlbumDetail'
        ? ['BrowseDatabaseAlbumDetailInfo', viewName]
        : [viewName];
}

/**
 * Copies a view settings object for use as a profile draft.
 * @param {object} config view settings
 * @returns {object} copied settings
 */
function cloneViewSettings(config) {
    return {
        ...config,
        fields: config.fields.slice(),
        ...(config.sort === undefined ? {} : {sort: {...config.sort}})
    };
}

/**
 * Loads the settings draft for a profile without applying it to the current view.
 * @param {string} viewName route view ID
 * @param {string} profileName selected profile name
 * @returns {object} draft settings keyed by settings view ID
 */
function createViewProfileDraft(viewName, profileName) {
    const owner = 'view' + viewName;
    const name = profileName === '' ? 'Default' : profileName;
    const profile = settings.viewProfiles.find(item => item.view === owner && item.name === name);
    const draft = {};
    for (const target of getViewProfileTargets(viewName)) {
        const key = 'view' + target;
        const defaultViewSettings = settings.viewDefaults[key];
        const stored = profile?.settings?.[key];
        draft[key] = {
            ...cloneViewSettings(defaultViewSettings),
            ...(stored ?? {}),
            fields: stored?.fields?.slice() ?? defaultViewSettings.fields.slice()
        };
        if (target === viewName) {
            draft[key].sort = stored?.sort?.tag
                ? {...stored.sort}
                : {...app.defaultViews[viewName].sort};
        }
    }
    return draft;
}

/**
 * Collects view settings from the drawer editor.
 * @param {string} viewName route view ID
 * @returns {object} profile settings object
 */
function collectViewProfileSettings(viewName) {
    const profileSettings = {};
    for (const target of getViewProfileTargets(viewName)) {
        const key = 'view' + target;
        const config = cloneViewSettings(app.viewProfileDraft[key]);
        config.fields = Array.from(elGetById(target + 'FieldsSelect').querySelectorAll('.myMPDfieldsEnabled > li'), field =>
            field.getAttribute('data-field')
        );
        if (target === viewName) {
            const mode = elGetById('viewSettingsMode');
            if (mode !== null) {
                config.mode = getBtnGroupValueId('viewSettingsMode');
            }
            if (viewName === 'BrowseDatabaseAlbumDetail') {
                config.sort = {
                    tag: elGetById('viewSettingsSort').value,
                    desc: getCheckboxValueId('viewSettingsSortDesc')
                };
            }
        }
        profileSettings[key] = config;
    }
    return profileSettings;
}

/**
 * Saves view settings or a named profile, then applies it.
 * @param {string} viewName route view ID
 * @param {string} [profileName] profile name, or empty for the reserved default profile
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function saveView(viewName, profileName) {
    const settingsByView = collectViewProfileSettings(viewName);
    const applySavedView = function() {
        getSettings(function(obj) {
            if (parseSettings(obj) === true) {
                const route = {
                    ...app.current,
                    profile: profileName === 'Default' ? '' : profileName ?? ''
                };
                if (viewName === 'BrowseDatabaseAlbumDetail') {
                    route.sort = settingsByView['view' + viewName].sort;
                }
                appGoto(route);
                MympdBootstrap.Drawer.getOrCreateInstance(elGetById('offcanvasContext')).hide();
            }
        });
    };
    sendAPI('MYMPD_API_VIEW_SAVE', {
        "view": 'view' + viewName,
        "name": profileName === undefined || profileName === '' ? 'Default' : profileName,
        "settings": settingsByView
    }, applySavedView, true);
}

/**
 * Filters the selected fields by available fields
 * @param {string} tableName the table name
 * @returns {void}
 */
function filterFields(tableName) {
    //set available tags
    const fields = setFields(tableName);
    //column name
    const set = "view" + tableName;
    settings[set].fields = settings[set].fields.filter(function(value) {
        return fields.includes(value);
    });
}

/**
 * Creates a selected-field row with reorder and remove controls.
 * @param {string} field field name
 * @returns {HTMLElement} list item
 */
function createFieldItem(field) {
    return elCreateNodes('li', {"class": ["list-group-item", "myMPDclickable"], "draggable": "true", "data-field": field}, [
        document.createTextNode(tn(field)),
        elCreateNodes('div', {'class': ["btn-group", "float-end", "myMPDfieldsEnabledBtns"]}, [
            elCreateIcon('button', {"type": "button", "class": ["btn-solid", "btn-sm", "myMPDicon", "myMPDiconSm", "pt-0", "pb-0"], 'data-action':'remove', 'title': tn('Remove')}, 'x-lg'),
            elCreateIcon('button', {"type": "button", "class": ["btn-solid", "btn-sm", "myMPDicon", "myMPDiconSm", "pt-0", "pb-0"], 'data-action':'up', 'title': tn('Move up')}, 'arrow-up'),
            elCreateIcon('button', {"type": "button", "class": ["btn-solid", "btn-sm", "myMPDicon", "myMPDiconSm", "pt-0", "pb-0"], 'data-action':'down', 'title': tn('Move down')}, 'arrow-down')
        ])
    ]);
}

/**
 * Updates available field options after selected fields change.
 * @param {string} tableName view ID
 * @param {HTMLElement} form field settings form
 * @returns {void}
 */
function updateAvailableFieldOptions(tableName, form) {
    const selected = new Set(Array.from(form.querySelectorAll('.myMPDfieldsEnabled > li'), field =>
        field.getAttribute('data-field')
    ));
    const select = /** @type {HTMLSelectElement} */ (form.querySelector('.myMPDfieldsAvailable'));
    elClear(select);
    select.appendChild(elCreateText('option', {"value": ""}, tn('Select a field')));
    for (const field of setFields(tableName)) {
        if (selected.has(field) === false) {
            select.appendChild(elCreateText('option', {"value": field}, tn(field)));
        }
    }
}

/**
 * Handles changes to selected fields.
 * @param {Event} event change or click event
 * @param {string} tableName view ID
 * @returns {void}
 */
function fieldClick(event, tableName) {
    event.stopPropagation();
    event.preventDefault();
    const target = event.target instanceof Element ? event.target : null;
    if (target === null) {
        return;
    }
    const item = target.closest('li');
    const list = item?.closest('ul');
    if (item === null || list == null) {
        return;
    }
    if (target === item) {
        item.remove();
        const form = list.closest('form');
        if (form !== null) {
            updateAvailableFieldOptions(tableName, form);
        }
        return;
    }
    if (target.nodeName !== 'BUTTON') {
        return;
    }
    switch(target.getAttribute('data-action')) {
        case 'remove': {
            item.remove();
            const form = list.closest('form');
            if (form !== null) {
                updateAvailableFieldOptions(tableName, form);
            }
            break;
        }
        case 'up':
            if (item.previousElementSibling !== null) {
                list.insertBefore(item, item.previousElementSibling);
            }
            break;
        case 'down': {
            const next = item.nextElementSibling;
            if (next !== null) {
                list.insertBefore(item, next.nextElementSibling);
            }
            break;
        }
        // No default
    }
}

/**
 * Populates the selected-field layout and available-field select.
 * @param {string} tableName view ID
 * @param {HTMLElement} form field settings form
 * @param {object} config view settings
 * @returns {void}
 */
function setViewOptions(tableName, form, config = settings['view' + tableName]) {
    form.appendChild(elCreateTextTn('h4', {"class": ["mt-5", "mb-4"]}, 'Selected fields'));
    const enabledList = elCreateEmpty('ul', {"class": ["list-group", "myMPDfieldsEnabled"]});
    for (const field of config.fields) {
        enabledList.appendChild(createFieldItem(field));
    }
    form.appendChild(enabledList);
    enabledList.addEventListener('click', function(event) {
        fieldClick(event, tableName);
    });
    dragAndDropFieldList(enabledList);

    form.appendChild(elCreateTextTn('h4', {"class": ["mt-5", "mb-4"]}, 'Available fields'));
    const availableFields = /** @type {HTMLSelectElement} */ (elCreateEmpty('select', {
        "class": ["form-control", "myMPDfieldsAvailable"],
        "aria-label": tn('Available fields')
    }));
    form.appendChild(availableFields);
    updateAvailableFieldOptions(tableName, form);
    availableFields.addEventListener('change', function() {
        if (availableFields.value === '') {
            return;
        }
        enabledList.appendChild(createFieldItem(availableFields.value));
        updateAvailableFieldOptions(tableName, form);
    });
}

/**
 * Initializes a selected-field list for drag and drop.
 * @param {HTMLElement} list list to enable drag and drop
 * @returns {void}
 */
function dragFieldList(list) {
    list.addEventListener('dragstart', function(event) {
        const target = event.target instanceof Element ? event.target.closest('li') : null;
        if (target === null || event.dataTransfer === null) {
            return;
        }
        target.classList.add("myMPDopacity05");
        event.dataTransfer.setDragImage(target, 0, 0);
        event.dataTransfer.effectAllowed = 'move';
        dragEl = target;
    });
}

/**
 * Initializes drag and drop ordering for selected fields.
 * @param {HTMLElement} list list to enable drag and drop
 * @returns {void}
 */
function dragAndDropFieldList(list) {
    dragFieldList(list);
    list.addEventListener('dragover', function(event) {
        event.preventDefault();
        if (event.dataTransfer !== null) {
            event.dataTransfer.dropEffect = 'move';
        }
    });
    list.addEventListener('drop', function(event) {
        event.preventDefault();
        const source = dragEl;
        const target = event.target instanceof Element ? event.target.closest('li') : null;
        if (source === undefined || target === null || source === target || source.parentNode !== list) {
            return;
        }
        const rect = target.getBoundingClientRect();
        list.insertBefore(source, event.clientY < rect.top + rect.height / 2 ? target : target.nextElementSibling);
    });
    list.addEventListener('dragend', function() {
        dragEl?.classList.remove("myMPDopacity05");
        dragEl = undefined;
    });
}

/**
 * Sets the available fields
 * @param {string} tableName table name
 * @returns {object} array of available columns
 */
function setFields(tableName) {
    switch(tableName) {
        case 'BrowsePlaylistList': {
            const tags = ["Type", "Name", "Last-Modified", "Thumbnail"];
            setFieldsStickers(tags, stickerListAll);
            return tags;
        }
        case 'BrowseRadioFavorites':
        case 'BrowseRadioWebradiodb':
            return webradioFields.concat([
                "Name",
                "Thumbnail"
            ]);
        case 'BrowseDatabaseTagList':
            return ["Value", "Thumbnail"];
        case 'BrowseDatabaseAlbumList':
        case 'QueueJukeboxAlbum': {
            const tags = settings.tagListAlbum.slice();
            if (tableName === 'QueueJukeboxAlbum') {
                tags.push('Pos');
            }
            tags.push('Thumbnail');
            if (settings.albumMode === 'adv') {
                tags.push(...albumFields);
                if (features.featDbAdded === true) {
                    tags.push('Added');
                }
            }
            setFieldsStickers(tags, stickerListAll);
            return tags.filter(function(value) {
                return value !== 'Disc';
            });
        }
        case 'BrowseDatabaseAlbumDetailInfo': {
            if (settings.albumMode === 'adv') {
                const tags = settings.tagListAlbum.slice();
                tags.push(...albumFields);
                if (features.featDbAdded === true) {
                    tags.push('Added');
                }
                setFieldsStickers(tags, stickerListAll);
                return tags.filter(function(value) {
                    return value !== 'Disc' &&
                        value !== 'Album';
                });
            }
            else {
                const tags = settings.tagListAlbum.slice();
                setFieldsStickers(tags, stickerListAll);
                return tags;
            }
        }
        // No Default
    }

    const tags = settings.tagList.slice();
    if (features.featTags === false) {
        tags.push('Title');
    }
    tags.push('Duration', 'Last-Modified', 'Filetype');
    if (tableName !== 'Playback') {
        tags.push('Thumbnail');
    }
    if (features.featDbAdded === true) {
        tags.push('Added');
    }

    switch(tableName) {
        case 'QueueCurrent':
            tags.push('AudioFormat', 'Priority');
            //fall through
        case 'BrowsePlaylistDetail':
        case 'QueueJukeboxSong':
            tags.push('Pos');
            break;
        case 'BrowseFilesystem':
            tags.push('Type', 'Filename');
            break;
        case 'Playback':
            tags.push('AudioFormat');
            if (features.featLyrics === true) {
                tags.push('Lyrics');
            }
            break;
        case 'QueueLastPlayed':
            tags.push('Pos', 'LastPlayed');
            break;
        // No Default
    }
    //sort tags
    tags.sort();
    //append stickers
    setFieldsStickers(tags, stickerListSongs);
    return tags;
}

/**
 * Adds the sticker names to the fields array for songs
 * @param {Array} tags fields array to populate
 * @param {Array} stickers stickers array to add
 * @returns {void}
 */
function setFieldsStickers(tags, stickers) {
    if (features.featStickers === false) {
        return;
    }
    for (const sticker of stickers) {
        if (sticker === 'like' && features.featLike === false) {
            continue;
        }
        if (sticker === 'rating' && features.featRating === false) {
            continue;
        }
        tags.push(sticker);
    }
    if (features.featStickerAdv === true) {
        tags.push('userDefinedSticker');
    }
}
