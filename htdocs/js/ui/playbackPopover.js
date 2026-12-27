"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module playbackPopover_js */

/**
 * Shows or hides the advanced playback controls popover.
 * @param {Event} event triggering event
 * @returns {void}
 */
function toggleAdvPlaycontrolsPopover(event) {
    if (event.target.closest('.menu') !== null) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (domCache.footer.getAttribute('aria-describedby') !== null) {
        hidePopover();
        return;
    }
    if (MympdBootstrap.Popover.getInstance(domCache.footer) === null) {
        domCache.footer.addEventListener('updated.bs.popover', function() {
            updatePlaybackControls();
        }, false);
        domCache.footer.addEventListener('show.bs.popover', function() {
            elGetById('advPlaybackControlsBtn').classList.add("active");
        }, false);
        domCache.footer.addEventListener('hidden.bs.popover', function() {
            elGetById('advPlaybackControlsBtn').classList.remove("active");
        }, false);
    }
    showPopover(domCache.footer, 'Playback controls', addActionsPopoverFooter);
}

/**
 * Populates the playback controls popover.
 * @param {EventTarget} target the triggering target
 * @param {Element} popoverBody the popover body
 * @returns {void}
 */
function addActionsPopoverFooter(target, popoverBody) {
    const elapsed = currentState !== null
        ? fmtSongDuration(currentState.elapsedTime)
        : '0:00';
    popoverBody.appendChild(
        elCreateNodes('form', {"class": ["px-5"]}, [
            elCreateNodes('div', {"class": ["btn-group-vertical", "myMPDplaybackPopoverBtns"]}, [
                elCreateNodes('div', {"class": ["btn-group"]}, [
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon", "rounded-start"], "id": "popoverFooterPrevBtn", "data-title-phrase": "Previous", "data-href": '{"cmd": "clickPrev", "options": []}'}, 'skip-start'),
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon"], "id": "popoverFooterPlayBtn", "data-title-phrase": "Play", "data-href": '{"cmd": "togglePlay", "options": []}'}, 'play-fill'),
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon"], "id": "popoverFooterStopBtn", "data-title-phrase": "Stop", "data-href": '{"cmd": "clickStop", "options": []}'}, 'stop'),
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon", "rounded-end"], "id": "popoverFooterNextBtn", "data-title-phrase": "Next", "data-href": '{"cmd": "clickNext", "options": []}'}, 'skip-end')
                ]),
                elCreateTextTn('div', {"class": ["w-100", "text-center", "p-3"]}, 'Seek seconds'),
                elCreateNodes('div', {"class": ["btn-group"]}, [
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon", "rounded-start"], "id": "popoverFooterFastRewindBtn", "data-title-phrase": "Fast rewind", "data-href": '{"cmd": "clickFastRewindValue", "options": []}'}, 'rewind'),
                    elCreateEmpty('input', {"class": ["form-control", "rounded-0", "text-center"], "id": "popoverFooterSeekInput", "aria-label": tn('Seek seconds'), "value": lastSeekStep.toString()}),
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon", "rounded-end"], "id": "popoverFooterFastForwardBtn", "data-title-phrase": "Fast forward", "data-href": '{"cmd": "clickFastForwardValue", "options": []}'}, 'fast-forward')
                ]),
                elCreateTextTn('div', {"class": ["w-100", "text-center", "p-3"]}, 'Goto position'),
                elCreateNodes('div', {"class": ["btn-group"]}, [
                    elCreateEmpty('input', {"class": ["form-control", "rounded-start", "rounded-end-0"], "id": "popoverFooterGotoInput", "aria-label": tn('Goto position'), "value": elapsed}),
                    elCreateIcon('button', {"class": ["btn-solid", "theme-secondary", "myMPDicon", "rounded-end"], "id": "popoverFooterGotoBtn", "data-title-phrase": "Goto position", "data-href": '{"cmd": "clickGotoPos", "options": []}'}, 'file-play')
                ])
            ])
        ])
    );
}
