"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { loadScript } = require('./helpers/load-script.js');
const context = vm.createContext({
    navigator: {},
    window: { isSecureContext: false },
    HTMLAudioElement: function() {},
    logDebug() {}
});
loadScript(context, 'app/capabilities.js');
const featureDetectors = vm.runInContext(`({
    detectFeatureMediaSession,
    detectFeatureMediaSessionSetPositionState,
    detectFeatureLocalPlaybackOutput
})`, context);

test('media session detection requires both an action handler and MediaMetadata', () => {
    assert.equal(featureDetectors.detectFeatureMediaSession(), false);
    context.navigator.mediaSession = { setActionHandler() {} };
    assert.equal(featureDetectors.detectFeatureMediaSession(), false);
    context.MediaMetadata = function() {};
    assert.equal(featureDetectors.detectFeatureMediaSession(), true);
});

test('position-state detection checks for the optional method', () => {
    context.navigator.mediaSession = { setActionHandler() {} };
    assert.equal(featureDetectors.detectFeatureMediaSessionSetPositionState(), false);
    context.navigator.mediaSession.setPositionState = function() {};
    assert.equal(featureDetectors.detectFeatureMediaSessionSetPositionState(), true);
});

test('local playback output requires secure context and all device APIs', () => {
    context.navigator.mediaDevices = {
        getUserMedia() {},
        enumerateDevices() {}
    };
    context.HTMLAudioElement.prototype.setSinkId = function() {};
    assert.equal(featureDetectors.detectFeatureLocalPlaybackOutput(), false);

    context.window.isSecureContext = true;
    assert.equal(featureDetectors.detectFeatureLocalPlaybackOutput(), true);

    delete context.navigator.mediaDevices.getUserMedia;
    assert.equal(featureDetectors.detectFeatureLocalPlaybackOutput(), false);
    context.navigator.mediaDevices.getUserMedia = function() {};

    delete context.navigator.mediaDevices.enumerateDevices;
    assert.equal(featureDetectors.detectFeatureLocalPlaybackOutput(), false);
    context.navigator.mediaDevices.enumerateDevices = function() {};

    delete context.HTMLAudioElement.prototype.setSinkId;
    assert.equal(featureDetectors.detectFeatureLocalPlaybackOutput(), false);
});
