"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module globales_js */

/** @type {number} */
const startTime = Date.now();

// generate uniq id for this browser session
/** @type {number} */
const jsonrpcClientIdMin = 100000;
const jsonrpcClientIdMax = 999999;
const jsonrpcClientId = Math.floor(Math.random() * (jsonrpcClientIdMax - jsonrpcClientIdMin + 1) + jsonrpcClientIdMin);
let jsonrpcRequestId = 0;

// jsonrpc error template
const jsonRpcError = {
    "jsonrpc": "2.0",
    "id": 0,
    "error": {
        "method": "",
        "facility": "general",
        "severity": "error",
        "message": "",
        "data": {}
    }
};

// Websocket
let socket = null;

let websocketConnectTimer = null;
const websocketConnectTimeout = 3000;

let websocketReconnectTimer = null;
const websocketReconnectDelayMin = 100;
const websocketReconnectDelayMax = 3000;
let websocketReconnectDelay = websocketReconnectDelayMin;

let websocketKeepAliveTimer = null;
let websocketLastPong = null;

// Local Playback
let localPlaybackRetryTimer = null;
const localPlaybackRetryDelayMin = 1000;
const localPlaybackRetryDelayMax = 10000;
let localPlaybackRetryDelay = localPlaybackRetryDelayMin;

// Global timers
let searchTimer = null;
let progressTimer = null;

/** @type {number} */
const searchTimerTimeout = 500;

/** @type {object} */
let currentSongObj = {};

/** @type {object} */
let currentState = {};

/** @type {object} */
let settings = {
    /** @type {number} */
    "loglevel": 2,
    "partition": {}
};

/**
 * Severities
 * @type {object}
 */
const severities = {
    "emerg": {
        "icon": "lightning-charge",
        "class": "fg-danger",
        "bgclass": "theme-danger",
        "severity": 0,
        "delay": 5000
    },
    "alert": {
        "icon": "lightning-charge",
        "class": "fg-danger",
        "bgclass": "theme-danger",
        "severity": 1,
        "delay": 5000
    },
    "crit": {
        "icon": "x-circle-fill",
        "class": "fg-danger",
        "bgclass": "theme-danger",
        "severity": 2,
        "delay": 5000
    },
    "error": {
        "icon": "x-circle-fill",
        "class": "fg-danger",
        "bgclass": "theme-danger",
        "severity": 3,
        "delay": 5000
    },
    "warn": {
        "icon": "exclamation-triangle",
        "class": "fg-warning",
        "bgclass": "theme-warning",
        "severity": 4,
        "delay": 5000
    },
    "notice": {
        "icon": "info-circle",
        "class": "fg-success",
        "bgclass": "theme-success",
        "severity": 5,
        "delay": 2500
    },
    "info": {
        "icon": "info-circle",
        "class": "fg-success",
        "bgclass": "theme-success",
        "severity": 6,
        "delay": 2500
    },
    "debug": {
        "icon": "bug",
        "class": "fg-info",
        "bgclass": "bg-secondary",
        "severity": 7,
        "delay": 2500
    }
};

/** @type {Array} */
const severityNames = Object.keys(severities);

/** @type {boolean} */
let myMPDready = false;

/**
 * Startup order: settingsParsed becomes 'parsed' or 'error' when the settings
 * response is handled, then appInited is set to true once appInit() has run.
 * Code that needs the UI or routing must check appInited; code that needs
 * the settings must check settingsParsed.
 * @type {boolean}
 */
let appInited = false;

/** @type {boolean} */
let scriptsInited = false;

/** @type {boolean} */
let uiEnabled = true;

/**
 * Settings state: 'no' (not requested or pending), 'parsed' or 'error'.
 * @type {string}
 */
let settingsParsed = 'no';

// Reference to dom node for drag & drop
/** @type {HTMLElement | undefined} */
let dragEl = undefined;

/** @type {boolean} */
let showSyncedLyrics = false;

/** @type {boolean} */
let scrollSyncedLyrics = true;

/** @type {string} */
const subdir = window.location.pathname.replace('/index.html', '').replace(/\/$/, '');

/** @type {object} */
const iconNames = {
    'checked': 'check-circle',
    'more': 'list',
    'unchecked': 'circle',
    'partitionSpecific': 'border-all',
    'browserSpecific': 'window',
    'stared': 'star-fill',
    'star': 'star'
};


// pre-generated elements
/** @type {object} */
const pEl = {};

/** @type {string} */
const smallSpace = '\u2009';

/** @type {string} */
const nDash = '\u2013';

/** @type {string} */
let tagAlbumArtist = 'AlbumArtist';

/** @type {object} */
const albumFilters = [
    'AlbumArtist',
    'Composer',
    'Performer',
    'Conductor',
    'Ensemble'
];

/** @type {object} */
const webradioFields = [
    'StreamUri',
    'Homepage',
    'Genres',
    'Country',
    'Region',
    'Languages',
    'Codec',
    'Bitrate',
    'Description',
    'Added',
    'Last-Modified'
];

/** @type {object} */
const albumFields = [
    'DiscCount',
    'SongCount',
    'Duration',
    'Last-Modified'
];

/** @type {object} */
const session = {
    "token": "",
    "timeout": 0
};

/** @type {number} */
const sessionLifetime = 1780;

/** @type {number} */
const sessionRenewInterval = sessionLifetime * 500;

let sessionTimer = null;

/** log buffer */
const logs = [];
/** @type {number} */
const logsMax = 1000;

/** log message buffer */
const messages = [];
/** @type {number} */
const messagesMax = 100;

/** @type {boolean} */
const debugMode = document.querySelector("script").src.replace(/^.*[/]/, '') === 'combined.js' ? false : true;

/** @type {object} */
const imageExtensions = ['webp', 'png', 'jpg', 'jxl', 'jpeg', 'svg', 'avif'];

/** @type {string} */
let locale = navigator.language || navigator.userLanguage;



const localeMap = {
    'de': 'de-DE',
    'es': 'es-ES',
    'fi': 'fi-FI',
    'fr': 'fr-FR',
    'it': 'it-IT',
    'ja': 'ja-JP',
    'ko': 'ko-KR',
    'nl': 'nl-NL',
    'zh': 'zh-Hans',
    'zh-CN': 'zh-Hans',
    'zh-TW': 'zh-Hans',
    'zh-Hant': 'zh-Hans'
};

/** @type {object} */
let phrasesDefault = null;
/** @type {object} */
let phrases = null;

/** @type {object} */
let openRPCschema = null;

/** @type {number} */
let lastSeekStep = 10;

/** @type {number} */
const maxElementsPerPage = 1000;
