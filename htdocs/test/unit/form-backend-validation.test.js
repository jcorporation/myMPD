"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');

/**
 * Creates a VM context that captures API requests.
 * @param {object} globals Additional globals used by a handler.
 * @returns {{context: object, requests: Array}} VM context and captured API requests.
 */
function createAPIContext(globals = {}) {
    const requests = [];
    const context = vm.createContext({
        sendAPI(method, params, callback, onerror) {
            requests.push({ method: method, params: params, callback: callback, onerror: onerror });
        },
        cleanupModalId() {},
        cleanupModal() {},
        btnWaiting() {},
        modalClose() {},
        ...globals
    });
    return { context: context, requests: requests };
}

test('stream URI input is sent to the API for backend validation', () => {
    const input = { value: 'not a URI' };
    const playlistForm = { classList: { contains: () => false } };
    const context = vm.createContext({
        cleanupModalId() {},
        getDataId(id, key) {
            return key === 'type' ? 'stream' : [];
        },
        getRadioBoxValueId() {
            return 'append';
        },
        elGetById(id) {
            return id === 'modalPlaylistAddToUrisInput' ? input : playlistForm;
        },
        btnWaiting() {},
        appendPlaylist(type, entities) {
            assert.equal(type, 'stream');
            assert.deepEqual(Array.from(entities), ['not a URI']);
        },
        insertPlaylist() {},
        replacePlaylist() {},
        appendQueue() {},
        appendPlayQueue() {},
        insertAfterCurrentQueue() {},
        insertPlayAfterCurrentQueue() {},
        replaceQueue() {},
        replacePlayQueue() {},
        modalClose() {}
    });
    loadScript(context, 'dialogs/modalPlaylistAddTo.js');

    context.addToPlaylist({});
});

test('random queue quantity is passed through for backend validation', () => {
    const quantityInput = { value: '1001' };
    const { context, requests } = createAPIContext({
        elGetById() {
            return quantityInput;
        },
        getSelectValueId() {
            return '1';
        },
        getDataId() {
            return 'Database';
        }
    });
    loadScript(context, 'dialogs/modalQueueAddTo.js');

    context.addRandomToQueue({});

    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_QUEUE_ADD_RANDOM');
    assert.equal(requests[0].params.quantity, 1001);
});

test('queue priority keeps the blank-to-zero guard but delegates its range to the backend', () => {
    const input = { value: '', classList: { add() {} } };
    const { context, requests } = createAPIContext({
        elGetById() {
            return input;
        },
        getData() {
            return 17;
        }
    });
    loadScript(context, 'dialogs/modalQueueSetSongPriority.js');

    context.setSongPriority({});
    assert.equal(requests.length, 0);

    input.value = '300';
    context.getData = () => 17;
    context.setSongPriority.call(context, {});
    assert.equal(requests.length, 1);
    assert.equal(requests[0].params.priority, 300);
    assert.deepEqual(Array.from(requests[0].params.songIds), [17]);
});

test('position conversion is sent to the API without duplicate range and integer checks', () => {
    const modal = {};
    const input = { value: '1.5', classList: { add() {} } };
    const { context, requests } = createAPIContext({
        elGetById(id) {
            return id === 'modalSetSongPos' ? modal : input;
        },
        getData(element, key) {
            return key === 'plist' ? 'queue' : 8;
        }
    });
    loadScript(context, 'dialogs/modalSetSongPos.js');

    context.setSongPos({});

    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'MYMPD_API_QUEUE_MOVE_POSITION');
    assert.equal(requests[0].params.to, 0.5);
});

test('smart playlist name goes to the backend and blank maxentries cannot become zero', () => {
    const inputs = {
        modalSmartPlaylistEditPlistInput: { value: '' },
        modalSmartPlaylistEditMaxentriesInput: { value: '', classList: { add() {} } }
    };
    const { context, requests } = createAPIContext({
        elGetById(id) {
            return inputs[id] ?? { value: '' };
        },
        getDataId() {
            return 'search';
        },
        getSelectValueId() {
            return 'Title';
        },
        getCheckboxValueId() {
            return false;
        },
        setIsInvalid() {}
    });
    loadScript(context, 'dialogs/modalSmartPlaylistEdit.js');

    assert.equal(context.createSmartPlaylistSubmission(), null);

    inputs.modalSmartPlaylistEditMaxentriesInput.value = '0';
    const submission = context.createSmartPlaylistSubmission();
    assert.equal(requests.length, 0);
    assert.equal(submission.requests[0].method, 'MYMPD_API_SMARTPLS_SEARCH_SAVE');
    assert.equal(submission.requests[0].params.plist, '');
    assert.equal(submission.requests[0].params.maxentries, 0);
});

test('playlist copy and move pass blank names to backend validation', () => {
    const elements = {
        modalPlaylistCopy: {},
        modalPlaylistCopyDstPlistInput: { value: '   ' },
        modalPlaylistMoveTo: {},
        modalPlaylistMoveToDstPlistInput: { value: '   ' }
    };
    const { context, requests } = createAPIContext({
        elGetById(id) {
            return elements[id];
        },
        getData(_element, key) {
            const values = { srcPlists: ['Original'], srcPlist: 'Original', positions: [0] };
            return values[key];
        },
        getRadioBoxValueId() {
            return '0';
        }
    });
    loadScript(context, 'dialogs/modalPlaylistCopy.js');
    loadScript(context, 'dialogs/modalPlaylistMoveTo.js');

    const copySubmission = context.createPlaylistCopySubmission();
    const moveSubmission = context.createPlaylistMoveSubmission();

    assert.deepEqual(requests, []);
    assert.equal(copySubmission.errorPrefix, 'modalPlaylistCopy');
    assert.equal(copySubmission.requests[0].method, 'MYMPD_API_PLAYLIST_COPY');
    assert.equal(copySubmission.requests[0].params.dstPlist, '');
    assert.equal(moveSubmission.errorPrefix, 'modalPlaylistMoveTo');
    assert.equal(moveSubmission.requests[0].method, 'MYMPD_API_PLAYLIST_CONTENT_MOVE_TO_PLAYLIST');
    assert.equal(moveSubmission.requests[0].params.dstPlist, '');
});

test('queue save passes an empty playlist name to backend validation', () => {
    const { context, requests } = createAPIContext({
        getDataId() {
            return '';
        },
        getBtnGroupValueId() {
            return 'create';
        }
    });
    loadScript(context, 'dialogs/modalQueueSave.js');

    const submission = context.createQueueSaveSubmission();

    assert.deepEqual(requests, []);
    assert.equal(submission.errorPrefix, 'modalQueueSave');
    assert.equal(submission.requests[0].method, 'MYMPD_API_QUEUE_SAVE');
    assert.equal(submission.requests[0].params.plist, '');
});

test('radio favorite delegates name, URI and bitrate range while retaining blank-to-zero protection', () => {
    const elements = {
        modalRadioFavoriteEditBitrateInput: { value: '', classList: { add() {} } },
        modalRadioFavoriteEditNameInput: { value: '' },
        modalRadioFavoriteEditStreamUriInput: { value: '' },
        modalRadioFavoriteEditGenresInput: { value: '' },
        modalRadioFavoriteEditImageInput: { value: '' },
        modalRadioFavoriteEditHomepageInput: { value: '' },
        modalRadioFavoriteEditCountryInput: { value: '' },
        modalRadioFavoriteEditRegionInput: { value: '' },
        modalRadioFavoriteEditLanguagesInput: { value: '' },
        modalRadioFavoriteEditCodecInput: { value: '' },
        modalRadioFavoriteEditDescriptionInput: { value: '' }
    };
    const { context, requests } = createAPIContext({
        elGetById(id) {
            return elements[id];
        },
        getDataId() {
            return '';
        },
        stringToArray() {
            return [];
        },
        setIsInvalid() {}
    });
    loadScript(context, 'dialogs/modalRadioFavoriteEdit.js');

    assert.equal(context.createRadioFavoriteSubmission(), null);

    elements.modalRadioFavoriteEditBitrateInput.value = '4096';
    const submission = context.createRadioFavoriteSubmission();

    assert.equal(requests.length, 0);
    assert.equal(submission.requests[0].method, 'MYMPD_API_WEBRADIO_FAVORITE_SAVE');
    assert.equal(submission.requests[0].params.name, '');
    assert.equal(submission.requests[0].params.streamUri, '');
    assert.equal(submission.requests[0].params.bitrate, 4096);
});

test('empty timer name goes to backend validation and selected weekdays remain in the payload', () => {
    const inputs = {
        modalTimerNameInput: { value: '' },
        modalTimerActionInput: { selectedIndex: 0, options: [{ parentNode: {} }] },
        modalTimerIntervalInput: {},
        modalTimerIntervalRepeatInput: { value: '1' },
        modalTimerVolumeInput: { value: '50' },
        modalTimerEditTab: {}
    };
    const { context, requests } = createAPIContext({
        elGetById(id) {
            return inputs[id] ?? {};
        },
        getCheckboxValueId(id) {
            return id === 'modalTimerMonBtn';
        },
        getSelectValueId(id) {
            const values = {
                modalTimerIntervalInput: '-2',
                modalTimerIntervalRepeatUnit: '60',
                modalTimerstartHourInput: '10',
                modalTimerstartMinuteInput: '0',
                modalTimerPresetInput: ''
            };
            return values[id];
        },
        getData() {
            return 'playback';
        },
        getDataId() {
            return 0;
        },
        getSelectValue() {
            return 'play';
        },
        formToScriptArgs() {
            return {};
        }
    });
    loadScript(context, 'dialogs/modalTimer.js');

    const submission = context.createTimerSubmission();

    assert.equal(requests.length, 0);
    assert.equal(submission.requests[0].method, 'MYMPD_API_TIMER_SAVE');
    assert.equal(submission.requests[0].params.name, '');
    assert.equal(submission.requests[0].params.interval, 60);
    assert.equal(submission.requests[0].params.weekdays[0], true);
});
