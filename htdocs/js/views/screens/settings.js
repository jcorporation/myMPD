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
    if (viewName !== 'PlaybackNowPlaying' && viewName !== 'LibraryDatabaseAlbumDetail') {
        contextMenuBody.appendChild(
            elCreateNodes('div', {'class': ["row"]}, [
                elCreateTextTn('label', {'class': ["col-4", "col-form-label"]}, 'Mode'),
                elCreateNodes('div', {"class": ["col-8"]}, [
                    elCreateNodes('div', {"class": ["btn-group", "w-100"], "id": "viewSettingsMode"}, [
                        elCreateTextTn('button', {"class": ["btn-solid", "theme-secondary"], 'data-value': 'table'}, 'Table'),
                        elCreateTextTn('button', {"class": ["btn-solid", "theme-secondary"], 'data-value': 'grid'}, 'Grid'),
                        elCreateTextTn('button', {"class": ["btn-solid", "theme-secondary"], 'data-value': 'list'}, 'List')
                    ]),
                    elCreateTextTn('small', {"class": ["myMPDhelp"]}, 'helpViewSettingsMode')
                ])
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
    if (viewName === 'LibraryDatabaseAlbumDetail') {
        createMenuColumnsAppid('LibraryDatabaseAlbumDetailInfo', contextMenuBody);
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
    const profiles = settings.viewProfiles.filter(profile =>
        profile.view === view && profile.name !== 'Default'
    );
    const profileSelect = /** @type {HTMLSelectElement} */ (elCreateEmpty('select', {
        "id": "viewProfileSelect",
        "class": ["form-control", "mb-5"],
        "aria-label": tn('Layout profile')
    }));
    profileSelect.appendChild(elCreateTextTn('option', {"value": "Default"}, 'Default'));
    for (const profile of profiles) {
        profileSelect.appendChild(elCreateText('option', {"value": profile.name}, profile.name));
    }
    const profileApplyForm = /** @type {HTMLFormElement} */ (elCreateNodes('form', {"id": 'viewProfileApplyForm', "novalidate": "novalidate"}, [
        profileSelect,
        elCreateTextTn('small', {"class": ["myMPDhelp"]}, 'helpViewSettingsProfile')
    ]));
    contextMenuBody.appendChild(profileApplyForm);
    const toolbar = elCreateEmpty('div', {"class": ["btn-toolbar", "flex-nowrap", "gap-2", "w-100", "mt-4", "justify-content-between"], "role": "toolbar"});

    const toolbarLeft = elCreateEmpty('div', {"class": ["gap-2"]});

    const apply = elCreateTextTn('button', {
        "id": 'viewProfileApplyButton',
        "type": "submit",
        "form": profileApplyForm.id,
        "class": ["btn-solid", "theme-primary", "me-3"],
        "data-phrase": "Apply"
    }, 'Apply');
    toolbarLeft.appendChild(apply);

    const saveAsGroup = elCreateEmpty('div', {"class": ["btn-group", "me-3"]});
    const saveAs = elCreateTextTn('button', {
        "type": "button",
        "class": ["btn-solid", "theme-secondary"],
        "data-bs-toggle": "menu",
        "aria-expanded": "false"
    }, 'Save as');
    const nameId = 'viewProfileSaveAsName';
    const name = /** @type {HTMLInputElement} */ (elCreateEmpty('input', {
        "id": nameId,
        "data-validation-path": "name",
        "class": ["form-control"],
        "type": "text",
        "placeholder": tn('New profile name'),
        "aria-label": tn('New profile name')
    }));
    const saveAsForm = /** @type {HTMLFormElement} */ (elCreateNodes('form', {"id": 'viewProfileSaveAsForm'}, [
        elCreateTextTn('label', {"for": nameId, "class": ["form-label"]}, 'New profile name'),
        name,
        elCreateTextTn('div', {"class": ["invalid-feedback"]}, 'Invalid name'),
        elCreateNodes('div', {"class": ["d-flex", "justify-content-end", "mt-3"]}, [
            elCreateTextTn('button', {"type": "submit", "class": ["btn-solid", "theme-primary"]}, 'Save')
        ])
    ]));
    const saveAsMenu = elCreateNodes('div', {"class": ["menu", "p-3"]}, [saveAsForm]);
    saveAsMenu.style.setProperty('--bs-menu-min-width', '18rem');
    saveAsGroup.append(saveAs, saveAsMenu);
    toolbarLeft.appendChild(saveAsGroup);
    const saveAsMenuReference = {
        "contextElement": saveAs,
        "getBoundingClientRect": function() {
            const drawerRect = contextMenuBody.getBoundingClientRect();
            const buttonRect = saveAs.getBoundingClientRect();
            const centerX = drawerRect.left + drawerRect.width / 2;
            return {
                "x": centerX,
                "y": buttonRect.top,
                "width": 0,
                "height": 0,
                "top": buttonRect.top,
                "right": centerX,
                "bottom": buttonRect.top,
                "left": centerX
            };
        }
    };
    const saveAsMenuInstance = MympdBootstrap.Menu.getOrCreateInstance(saveAs, {
        "placement": "top",
        "reference": saveAsMenuReference
    });
    submitFormAPI(profileApplyForm, function(form) {
        return createViewProfileSaveSubmission(viewName, profileSelect.value, undefined, form.id);
    });
    submitFormAPI(saveAsForm, function(form) {
        name.value = name.value.trim();
        return createViewProfileSaveSubmission(viewName, name.value, function() {
            saveAsMenuInstance.hide();
        }, form.id);
    });

    const addHome = elCreateIcon('button', {
        "type": "button",
        "class": ["btn-solid", "theme-secondary", "myMPDicon"],
        "data-title-phrase": "Add to overview",
        "title": tn('Add to overview')
    }, 'house-add');
    addHome.addEventListener('click', function(event) {
        event.preventDefault();
        addViewShortcut();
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
        const profileName = profileSelect.value;
        if (profileName === 'Default') {
            return;
        }
        sendAPI('MYMPD_API_VIEW_RM', {"view": view, "name": profileName}, function() {
            getSettings(function(obj) {
                if (parseSettings(obj) === false) {
                    return;
                }
                for (const option of profileSelect.options) {
                    if (option.value === profileName) {
                        option.remove();
                        break;
                    }
                }
                profileSelect.value = 'Default';
                app.viewProfileDraft = createViewProfileDraft(viewName, '');
                remove.disabled = true;
                updateViewSettingsControls(viewName);
            });
        }, false);
    });
    toolbar.appendChild(remove);
    contextMenuFooter.appendChild(toolbar);

    profileSelect.addEventListener('change', function() {
        const profileName = profileSelect.value;
        app.viewProfileDraft = createViewProfileDraft(viewName, profileName === 'Default' ? '' : profileName);
        remove.disabled = profileName === 'Default';
        updateViewSettingsControls(viewName);
    });
    const initialProfile = app.current.profile || 'Default';
    profileSelect.value = initialProfile;
    remove.disabled = initialProfile === 'Default';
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

    contextMenuBody.appendChild(
        elCreateTextTn('small', {"class": ["myMPDhelp"]}, 'helpViewSettingsSort')
    );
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
    return viewName === 'LibraryDatabaseAlbumDetail'
        ? ['LibraryDatabaseAlbumDetailInfo', viewName]
        : [viewName];
}

/**
 * Copies a view settings object for use as a profile draft.
 * @param {object} config view settings
 * @returns {object} copied settings
 */
function cloneViewSettings(config) {
    return {
        mode: config.mode,
        fields: config.fields.slice(),
        ...(config.sort === undefined ? {} : {sort: {tag: config.sort.tag, desc: config.sort.desc}})
    };
}

/**
 * Checks whether a saved sort option is currently available in the Web UI.
 * @param {string} viewName route view ID
 * @param {object} sort sort settings
 * @returns {boolean} true when the sort settings are valid
 */
function isValidViewProfileSort(viewName, sort) {
    if (viewName !== 'LibraryDatabaseAlbumDetail' ||
        sort === null || typeof sort !== 'object' || Array.isArray(sort) ||
        Object.keys(sort).some(key => ['tag', 'desc'].indexOf(key) === -1) ||
        typeof sort.tag !== 'string' || typeof sort.desc !== 'boolean')
    {
        return false;
    }
    const allowedTags = Array.isArray(settings.tagList)
        ? settings.tagList.filter(tag => typeof tag === 'string' && isMusicBrainzTag(tag) === false)
        : [];
    allowedTags.push('Last-Modified');
    if (features.featDbAdded === true) {
        allowedTags.push('Added');
    }
    return allowedTags.indexOf(sort.tag) !== -1;
}

/**
 * Validates a view-specific settings map before submitting it to the API.
 * @param {string} viewName route view ID
 * @param {object} profileSettings settings keyed by view ID
 * @returns {boolean} true when every setting is supported by the Web UI
 */
function validateViewProfileSettings(viewName, profileSettings) {
    if (profileSettings === null || typeof profileSettings !== 'object' || Array.isArray(profileSettings)) {
        return false;
    }
    const targets = getViewProfileTargets(viewName);
    const expectedKeys = targets.map(target => 'view' + target);
    const keys = Object.keys(profileSettings);
    if (keys.length !== expectedKeys.length || keys.some(key => expectedKeys.indexOf(key) === -1)) {
        return false;
    }
    for (const target of targets) {
        const config = profileSettings['view' + target];
        if (config === null || typeof config !== 'object' || Array.isArray(config) ||
            Object.keys(config).some(key => ['mode', 'fields', 'sort'].indexOf(key) === -1) ||
            ['table', 'grid', 'list'].indexOf(config.mode) === -1 ||
            !Array.isArray(config.fields) || new Set(config.fields).size !== config.fields.length)
        {
            return false;
        }
        const availableFields = new Set(setFields(target));
        if (config.fields.some(field => typeof field !== 'string' || availableFields.has(field) === false))
        {
            return false;
        }
        if (config.sort !== undefined &&
            (target !== viewName || isValidViewProfileSort(viewName, config.sort) === false))
        {
            return false;
        }
        if (viewName === 'LibraryDatabaseAlbumDetail' && target === viewName && config.sort === undefined) {
            return false;
        }
    }
    return true;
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
        const config = cloneViewSettings(defaultViewSettings);
        if (stored !== null && typeof stored === 'object' && Array.isArray(stored) === false) {
            if (['table', 'grid', 'list'].indexOf(stored.mode) !== -1) {
                config.mode = stored.mode;
            }
            if (Array.isArray(stored.fields)) {
                const availableFields = new Set(setFields(target));
                config.fields = Array.from(new Set(stored.fields.filter(field =>
                    typeof field === 'string' && availableFields.has(field)
                )));
            }
            if (target === viewName && isValidViewProfileSort(viewName, stored.sort)) {
                config.sort = {...stored.sort};
            }
        }
        draft[key] = config;
        if (viewName === 'LibraryDatabaseAlbumDetail' && target === viewName &&
            isValidViewProfileSort(viewName, draft[key].sort) === false)
        {
            draft[key].sort = {...app.defaultViews[viewName].sort};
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
            if (viewName === 'LibraryDatabaseAlbumDetail') {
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
 * Builds the API submission for saving and applying a view profile.
 * @param {string} viewName route view ID
 * @param {string} [profileName] profile name, or empty for the reserved default profile
 * @param {Function} [onSuccess] callback after successful save
 * @param {string} [errorPrefix] form id used to resolve API field errors
 * @returns {object} form API submission descriptor
 */
function createViewProfileSaveSubmission(viewName, profileName, onSuccess, errorPrefix) {
    const settingsByView = collectViewProfileSettings(viewName);
    if (validateViewProfileSettings(viewName, settingsByView) === false) {
        showNotification(tn('Invalid value'), 'general', 'error');
        return null;
    }
    const applySavedView = function() {
        getSettings(function(obj) {
            if (parseSettings(obj) === true) {
                const route = {
                    ...app.current,
                    profile: profileName === 'Default' ? '' : profileName ?? ''
                };
                if (viewName === 'LibraryDatabaseAlbumDetail') {
                    route.sort = settingsByView['view' + viewName].sort;
                }
                appGoto(route);
                MympdBootstrap.Drawer.getOrCreateInstance(elGetById('offcanvasContext')).hide();
            }
        });
    };
    return {
        "requests": [{
            "method": 'MYMPD_API_VIEW_SAVE',
            "params": {
                "view": 'view' + viewName,
                "name": profileName === undefined || profileName === '' ? 'Default' : profileName,
                "settings": settingsByView
            }
        }],
        "errorPrefix": errorPrefix,
        "onSuccess": function() {
            applySavedView();
            if (typeof onSuccess === 'function') {
                onSuccess();
            }
        }
    };
}
