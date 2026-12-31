"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module viewSettingsFields_js */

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
            elCreateIcon('button', {"type": "button", "class": ["btn-solid", "btn-sm", "theme-secondary", "myMPDicon", "myMPDiconSm", "pt-0", "pb-0"], 'data-action':'remove', 'title': tn('Remove')}, 'x-lg'),
            elCreateIcon('button', {"type": "button", "class": ["btn-solid", "btn-sm", "theme-secondary", "myMPDicon", "myMPDiconSm", "pt-0", "pb-0"], 'data-action':'up', 'title': tn('Move up')}, 'arrow-up'),
            elCreateIcon('button', {"type": "button", "class": ["btn-solid", "btn-sm", "theme-secondary", "myMPDicon", "myMPDiconSm", "pt-0", "pb-0"], 'data-action':'down', 'title': tn('Move down')}, 'arrow-down')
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
    form.appendChild(
        elCreateTextTn('small', {"class": ["myMPDhelp"]}, 'helpViewSettingsFields')
    );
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
        case 'LibraryPlaylistList': {
            const tags = ["Type", "Name", "Last-Modified", "Thumbnail"];
            setFieldsStickers(tags, stickerListAll);
            return tags;
        }
        case 'RadioFavorites':
        case 'RadioWebradiodb':
            return webradioFields.concat([
                "Name",
                "Thumbnail"
            ]);
        case 'LibraryDatabaseTagList':
            return ["Value", "Thumbnail"];
        case 'LibraryDatabaseAlbumList':
        case 'PlaybackQueueJukeboxAlbum': {
            const tags = settings.tagListAlbum.slice();
            if (tableName === 'PlaybackQueueJukeboxAlbum') {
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
        case 'LibraryDatabaseAlbumDetailInfo': {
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
    if (tableName !== 'PlaybackNowPlaying') {
        tags.push('Thumbnail');
    }
    if (features.featDbAdded === true) {
        tags.push('Added');
    }

    switch(tableName) {
        case 'PlaybackQueueCurrent':
            tags.push('AudioFormat', 'Priority');
            //fall through
        case 'LibraryPlaylistDetail':
        case 'PlaybackQueueJukeboxSong':
            tags.push('Pos');
            break;
        case 'LibraryFilesystem':
            tags.push('Type', 'Filename');
            break;
        case 'PlaybackNowPlaying':
            tags.push('AudioFormat');
            if (features.featLyrics === true) {
                tags.push('Lyrics');
            }
            break;
        case 'PlaybackQueueLastPlayed':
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
