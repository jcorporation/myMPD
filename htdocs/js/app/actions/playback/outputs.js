"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module outputs_js */

/**
 * Initializes the outputs html elements
 * @returns {void}
 */
function initOutputs() {
    domCache.volumeBar.addEventListener('change', function() {
        setVolume();
    }, false);

    elGetById('volumeMenu').parentNode.addEventListener('show.bs.menu', function() {
        sendAPI("MYMPD_API_PLAYER_OUTPUT_LIST", {
            "offset": 0,
            "limit": 100
        }, parseOutputs, true);
    });

    registerWebsocketNotification('update_outputs', handleOutputsUpdatedNotification);
    registerWebsocketNotification('update_volume', handleVolumeUpdatedNotification);

    elGetById('outputs').addEventListener('click', function(event) {
        const attributesBtn = event.target.closest('.myMPDoutputAttributes');
        if (attributesBtn !== null) {
            event.preventDefault();
            MympdBootstrap.Menu.getOrCreateInstance(elGetById('volumeMenu')).toggle();
            showModalOutputAttributes(getData(attributesBtn, 'output-name'));
        }
        else {
            const target = event.target.nodeName === 'BUTTON' ? event.target : event.target.parentNode;
            event.preventDefault();
            sendAPI("MYMPD_API_PLAYER_OUTPUT_TOGGLE", {
                "outputId": Number(getData(target, 'output-id')),
                "enabled": (target.classList.contains("active") ? false : true)
            }, null, false);
            toggleBtn(target, undefined);
        }
    }, false);
}

/**
 * Refreshes the output list after an output notification.
 * @returns {void}
 */
function handleOutputsUpdatedNotification() {
    sendAPI('MYMPD_API_PLAYER_OUTPUT_LIST', {
        "offset": 0,
        "limit": 100
    }, parseOutputs, false);
}

/**
 * Handles a volume update notification.
 * @param {object} obj JSON-RPC notification
 * @returns {void}
 */
function handleVolumeUpdatedNotification(obj) {
    obj.result = obj.params;
    delete obj.params;
    parseVolume(obj);
}

/**
 * Parses the response of MYMPD_API_PLAYER_OUTPUT_LIST
 * @param {object} obj jsonrpc response
 * @returns {void}
 */
function parseOutputs(obj) {
    const outputList = elGetById('outputs');
    elClear(outputList);
    if (obj.error) {
        outputList.appendChild(
            elCreateTextTn('div', {"class": ["list-group-item", "alert", "theme-danger", "bi", "bi-exclamation-circle"]}, obj.error.message, obj.error.data)
        );
        return;
    }
    if (obj.result.returnedEntities === 0) {
        outputList.appendChild(
            elCreateTextTn('div', {"class": ["list-group-item", "alert", "theme-secondary", "bi", "bi-info-circle"]}, 'No outputs found')
        );
        return;
    }

    for (let i = 0; i < obj.result.returnedEntities; i++) {
        if (obj.result.data[i].plugin === 'dummy') {
            continue;
        }
        const titlePhrase = 'Show attributes';
        const icon = settings.webuiSettings.outputIcons[obj.result.data[i].plugin] !== undefined
            ? settings.webuiSettings.outputIcons[obj.result.data[i].plugin]
            : settings.webuiSettings.outputIcons.default;
        const buttonTitle = tn('Plugin') + ': ' + tn(obj.result.data[i].plugin);
        const btn = elCreateNodes('button', {"type": "button", "class": ["btn-solid", "theme-secondary", "d-flex", "justify-content-between", "flex-grow-1"], "title": buttonTitle, "id": "btnOutput" + obj.result.data[i].id}, [
            elCreateIcon('span', {"class": ["myMPDicon", "align-self-center"]}, icon),
            elCreateText('span', {"class": ["mx-3", "align-self-center"]}, obj.result.data[i].name)
        ]);
        setData(btn, 'output-name', obj.result.data[i].name);
        setData(btn, 'output-id', obj.result.data[i].id);
        if (obj.result.data[i].enabled === true) {
            btn.classList.add("active");
        }
        const attributesBtn = elCreateIcon('button', {"type": "button", "class": ["btn-solid", "theme-secondary", "myMPDicon", "myMPDoutputAttributes", "ms-2"], "data-title-phrase": titlePhrase, "title": tn(titlePhrase)}, 'gear');
        setData(attributesBtn, 'output-name', obj.result.data[i].name);
        outputList.appendChild(elCreateNodes('div', {"class": ["d-flex"]}, [btn, attributesBtn]));
    }
    //prevent overflow of dropup
    const outputsEl = elGetById('outputs');
    const posY = getYpos(elGetById('outputsDropdown'));
    outputsEl.style.maxHeight = posY < 0
        ? (outputsEl.offsetHeight + posY) + 'px'
        : outputsEl.style.maxHeight = 'none';
}

/**
 * Parses the response of MYMPD_API_PLAYER_VOLUME_GET
 * @param {object} obj jsonrpc response
 * @returns {void}
 */
function parseVolume(obj) {
    if (obj.result.volume === -1) {
        elGetById('volumePrct').textContent = tn('Volumecontrol disabled');
        elHideId('volumeControl');
        elClear(
            elGetById('volumeMenu').lastElementChild
        );
    }
    else {
        elShowId('volumeControl');
        elGetById('volumePrct').textContent = obj.result.volume + ' %';
        const volumeMenu = elGetById('volumeMenu');
        const volumeIcon = /** @type {HTMLElement} */ (volumeMenu.firstElementChild);
        if (obj.result.volume === 0) {
            setIconClass(volumeIcon, 'volume-off');
        }
        else if (obj.result.volume < 50) {
            setIconClass(volumeIcon, 'volume-down');
        }
        else {
            setIconClass(volumeIcon, 'volume-up');
        }
        volumeMenu.lastElementChild.textContent = obj.result.volume + smallSpace + '%';
    }
    domCache.volumeBar.value = obj.result.volume;
    domCache.volumeBarInstance.update();
}

/**
 * Changes the relative volume
 * @param {string} dir direction: up or down
 * @returns {void}
 */
//eslint-disable-next-line no-unused-vars
function volumeStep(dir) {
    const step = dir === 'up'
        ? settings.volumeStep
        : 0 - settings.volumeStep;
    sendAPI("MYMPD_API_PLAYER_VOLUME_CHANGE", {
        "volume": step
    }, null, false);
}

/**
 * Sets the volume to an absolute value
 * @returns {void}
 */
function setVolume() {
    sendAPI("MYMPD_API_PLAYER_VOLUME_SET", {
        "volume": Number(domCache.volumeBar.value)
    }, null, false);
}
