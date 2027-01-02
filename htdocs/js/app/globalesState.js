"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module globalesState_js */

/**
 * Converts values read from localStorage to their stored types.
 * @param {string} str localStorage value
 * @returns {boolean|number|string} parsed value
 */
function parseString(str) {
    return str === 'true'
        ? true
        : str === 'false'
            ? false
            // @ts-expect-error
            : str.trim() === '' || isNaN(str)
                ? str
                : Number(str);
}

//Get settings from localStorage
for (const key in localSettings) {
    let value;
    try {
        value = localStorage.getItem(key);
    }
    catch {
        // Browser policies can disable storage; keep the remaining defaults.
        break;
    }
    if (value !== null) {
        localSettings[key] = parseString(value);
    }
}

const userAgentData = {};

/**
 * Sets the userAgentData object from the user agent string
 * @returns {void}
 */
function setUserAgentDataFallback() {
    /** @type {boolean} */
    userAgentData.isMobile = localSettings.viewMode === 'mobile'
        ? true
        : localSettings.viewMode === 'desktop'
            ? false
            : /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent);
    /** @type {boolean} */
    userAgentData.isSafari = /Safari/i.test(navigator.userAgent) && ! /Chrome/i.test(navigator.userAgent);
    /** @type {boolean} */
    userAgentData.isAndroid = /Android/i.test(navigator.userAgent);
}

/**
 * Sets the useragentData object
 * @returns {void}
 */
function setUserAgentData() {
    //get interesting browser agent data
    //https://developer.mozilla.org/en-US/docs/Web/API/User-Agent_Client_Hints_API
    if (navigator.userAgentData) {
        navigator.userAgentData.getHighEntropyValues(["platform"]).then(ua => {
            /** @type {boolean} */
            userAgentData.isMobile = localSettings.viewMode === 'mobile'
                ? true
                : localSettings.viewMode === 'desktop'
                    ? false
                    : ua.mobile;
            //Safari does not support this API
            /** @type {boolean} */
            userAgentData.isSafari = false;
            /** @type {boolean} */
            userAgentData.isAndroid = /Android/i.test(ua.platform);
        }).catch(setUserAgentDataFallback);
    }
    else {
        setUserAgentDataFallback();
    }
}
setUserAgentData();

//minimum stable mpd version to support all myMPD features
const mpdVersion = {
    "major": 0,
    "minor": 24,
    "patch": 0
};

//remember offset for filesystem browsing uris
const browseFilesystemHistory = {};

//list of stickers for tags, playlists and filters (albums)
/** @type {Array} */
const stickerListAll = [
    'like',
    'rating'
];

//list of stickers for songs
/** @type {Array} */
const stickerListSongs = stickerListAll.concat([
    'playCount',
    'lastPlayed',
    'skipCount',
    'lastSkipped',
    'elapsed'
]);


//application state
const app = {};
const createViewState = (filter, sortTag, tag) => ({
    "offset": 0,
    "limit": 100,
    "filter": filter,
    "sort": {"tag": sortTag, "desc": false},
    "tag": tag,
    "search": "",
    "scrollPos": 0
});
app.views = {
    "Home": {...createViewState("", "", ""), "navIds": ["navHome"]},
    "LibraryOverview": {...createViewState("", "", ""), "navIds": ["navLibrary"], "static": true},
    "LibrarySearch": {...createViewState("any", "Title", ""), "navIds": ["navSubviewLibrarySearchSongs", "navLibrary"]},
    "LibraryFilesystem": {...createViewState("/", "", "dir"), "navIds": ["navSubviewFiles", "navLibrary"]},
    "LibraryPlaylistList": {...createViewState("", "Name", ""), "navIds": ["navSubviewPlaylists", "navLibrary"]},
    "LibraryPlaylistDetail": {...createViewState("any", "", ""), "navIds": ["navSubviewPlaylists", "navLibrary"]},
    "LibraryDatabaseTagList": {...createViewState("any", "", "Artist"), "navIds": ["navSubviewTags", "navLibrary"]},
    "LibraryDatabaseAlbumList": {...createViewState("any", "", "Album"), "navIds": ["navSubviewAlbums", "navLibrary"]},
    "LibraryDatabaseAlbumDetail": {...createViewState("", "Track", ""), "navIds": ["navSubviewAlbums", "navLibrary"]},
    "PlaybackOverview": {...createViewState("", "", ""), "navIds": ["navPlaybackGroup"], "static": true},
    "PlaybackNowPlaying": {...createViewState("", "", ""), "navIds": ["navSubviewNowPlaying", "navPlaybackGroup"]},
    "PlaybackQueueCurrent": {...createViewState("any", "Priority", ""), "navIds": ["navSubviewCurrentQueue", "navPlaybackGroup"]},
    "PlaybackQueueLastPlayed": {...createViewState("any", "", ""), "navIds": ["navSubviewRecentlyPlayed", "navPlaybackGroup"]},
    "PlaybackQueueJukeboxSong": {...createViewState("any", "", ""), "navIds": ["navSubviewJukebox", "navPlaybackGroup"]},
    "PlaybackQueueJukeboxAlbum": {...createViewState("any", "", ""), "navIds": ["navSubviewJukebox", "navPlaybackGroup"]},
    "RadioFavorites": {...createViewState("any", "Name", ""), "navIds": ["navSubviewRadioFavorites", "navRadio"]},
    "RadioWebradiodb": {...createViewState("any", "Name", ""), "navIds": ["navSubviewRadioDirectory", "navRadio"]}
};
app.defaultViews = Object.fromEntries(Object.entries(app.views).map(([view, state]) => [view, {
    ...state,
    sort: {...state.sort}
}]));

app.current = {"view": "Home", "profile": "", ...createViewState("", "", "")};
app.last = {"view": ""};
app.defaultStartupView = 'Home';

//features
const features = {
    "featCacert": false,
    "featConsumeOneshot": false,
    "featFingerprint": false,
    "featLibrary": false,
    "featLocalPlayback": false,
    "featLyrics": false,
    "featMediaSession": false,
    "featMounts": true,
    "featNeighbors": true,
    "featPlaylistDirAuto": false,
    "featPlaylists": true,
    "featScripting": true,
    "featSession": false,
    "featSmartpls": true,
    "featSmartplsAvailable": true,
    "featStickers": false,
    "featTags": true,
    "featTimer": true
};

//keyboard shortcuts
const keymap = {
    "playback": {"order": 0, "desc": "Playback"},
        " ": {"order": 1, "cmd": "togglePlay", "options": [], "desc": "Toggle play / pause", "key": "␣"},
        "s": {"order": 2, "cmd": "clickStop", "options": [], "desc": "Stop playing"},
        "ArrowLeft": {"order": 3, "cmd": "clickPrev", "options": [], "desc": "Previous song", "key": "←"},
        "ArrowRight": {"order": 4, "cmd": "clickNext", "options": [], "desc": "Next song", "key": "→"},
        "−": {"order": 5, "cmd": "volumeStep", "options": ["down"], "desc": "Volume down"},
        "+": {"order": 6, "cmd": "volumeStep", "options": ["up"], "desc": "Volume up"},
        "r": {"order": 7, "cmd": "togglePlaymode", "options": ["random"], "desc": "Toggle random"},
        "c": {"order": 8, "cmd": "togglePlaymode", "options": ["consume"], "desc": "Toggle consume"},
        "p": {"order": 9, "cmd": "togglePlaymode", "options": ["repeat"], "desc": "Toggle repeat"},
        "i": {"order": 9, "cmd": "togglePlaymode", "options": ["single"], "desc": "Toggle single mode"},
    "modals": {"order": 200, "desc": "Dialogs"},
        "A": {"order": 207, "cmd": "showAddToPlaylist", "options": ["stream", []], "desc": "Add stream"},
        "C": {"order": 207, "cmd": "openModal", "options": ["modalConnection"], "desc": "Open MPD connection"},
        "D": {"order": 207, "cmd": "clickTitle", "options": [], "desc": "Open current song details"},
        "G": {"order": 207, "cmd": "openModal", "options": ["modalTrigger"], "desc": "Open trigger", "feature": "featScripting"},
        "H": {"order": 207, "cmd": "showMainMenu", "options": [], "desc": "myMPD menu"},
        "I": {"order": 207, "cmd": "openModal", "options": ["modalTimer"], "desc": "Open timer", "feature": "featTimer"},
        "L": {"order": 207, "cmd": "loginOrLogout", "options": [], "desc": "Login or logout", "feature": "featSession"},
        "M": {"order": 207, "cmd": "openModal", "options": ["modalMaintenance"], "desc": "Open maintenance"},
        "N": {"order": 207, "cmd": "openModal", "options": ["modalNotifications"], "desc": "Open notifications"},
        "O": {"order": 207, "cmd": "openModal", "options": ["modalMounts"], "desc": "Open mounts"},
        "P": {"order": 207, "cmd": "openModal", "options": ["modalPartitions"], "desc": "Open partitions"},
        "Q": {"order": 207, "cmd": "openModal", "options": ["modalPlayback"], "desc": "Open playback settings"},
        "S": {"order": 207, "cmd": "showListScriptModal", "options": [], "desc": "Open scripts", "feature": "featScripting"},
        "T": {"order": 207, "cmd": "openModal", "options": ["modalSettings"], "desc": "Open settings"},
        "V": {"order": 207, "cmd": "showListVariablesModal", "options": [], "desc": "Open variables", "feature": "featScripting"},
        "?": {"order": 207, "cmd": "openModal", "options": ["modalAbout"], "desc": "Open about"},

    "navigation": {"order": 300, "desc": "Navigation"},
        "0": {"order": 301, "cmd": "appGoto", "options": [{"view": "Home"}], "desc": "Show home"},
        "1": {"order": 302, "cmd": "appGoto", "options": [{"view": "PlaybackNowPlaying"}], "desc": "Show playback"},
        "2": {"order": 303, "cmd": "appGoto", "options": [{"view": "PlaybackQueueCurrent"}], "desc": "Show queue"},
        "3": {"order": 304, "cmd": "appGoto", "options": [{"view": "PlaybackQueueLastPlayed"}], "desc": "Show last played"},
        "4": {"order": 305, "cmd": "gotoJukebox", "options": [], "desc": "Show jukebox queue"},
        "5": {"order": 306, "cmd": "appGoto", "options": [{"view": "LibraryOverview"}], "desc": "Show library"},
        "6": {"order": 307, "cmd": "appGoto", "options": [{"view": "LibraryPlaylistList"}], "desc": "Show browse playlists", "feature": "featPlaylists"},
        "7": {"order": 308, "cmd": "appGoto", "options": [{"view": "LibraryFilesystem"}], "desc": "Show browse filesystem"},
        "8": {"order": 308, "cmd": "appGoto", "options": [{"view": "RadioFavorites"}], "desc": "Show radio favorites"},
        "9": {"order": 309, "cmd": "appGoto", "options": [{"view": "LibrarySearch"}], "desc": "Show song search", "feature": "featTags"},
        "/": {"order": 310, "cmd": "focusSearch", "options": [], "desc": "Focus search"}
};

//cache often accessed dom elements
const domCache = {};
domCache.body = document.querySelector('body');
domCache.counter = elGetById('counter');
domCache.footer = document.querySelector('footer');
domCache.main = document.querySelector('main');
domCache.progress = elGetById('footerProgress');
domCache.progressBar = elGetById('footerProgressBar');
domCache.progressPos = elGetById('footerProgressPos');
domCache.volumeBar = elGetById('volumeBar');
domCache.localPlayerProgress = elGetById('localPlayerProgress');

//Get Bootstrap object references for fast access

// @ts-expect-error Range is exported by the Bootstrap bundle.
domCache.volumeBarInstance = MympdBootstrap.Range.getOrCreateInstance(domCache.volumeBar.parentElement);
// @ts-expect-error Range is exported by the Bootstrap bundle.
domCache.localPlaybackVolumeBarInstance = MympdBootstrap.Range.getOrCreateInstance(elGetById('localPlaybackVolumeBar').parentElement);

const uiElements = {};
//all dialogs
for (const dialog of document.querySelectorAll('dialog.dialog')) {
    dialog.classList.add('dialog-scrollable');
    uiElements[dialog.id] = MympdBootstrap.Dialog.getOrCreateInstance(dialog);
    if (dialog.id === 'modalSongDetails') {
        continue;
    }
    dialog.addEventListener('shown.bs.dialog', function (event) {
        focusFirstInput(event.target);
    }, false);
}
//other directly accessed Bootstrap objects
uiElements.modalOverviewShortcutIconMenu = MympdBootstrap.Menu.getOrCreateInstance(elGetById('modalOverviewShortcutIconBtn'));
uiElements.modalMountsNeighborsMenu = MympdBootstrap.Menu.getOrCreateInstance(
    elGetById('modalMountsNeighborsBtn'),
    { boundary: 'viewport', container: elGetById('modalMounts') }
);

const LUAfunctions = {
    "json.decode": {
        "desc": "Parses a Json string to a Lua table.",
        "func": "local data = json.decode(str)",
        "feat": ""
    },
    "json.encode": {
        "desc": "Encodes a Lua table as Json string.",
        "func": "local str = json.encode(data)",
        "feat": ""
    },
    "mympd.cache_cover_write": {
        "desc": "Write a file for the cover cache.",
        "func": "local rc, filename = mympd.cache_cover_write(src, uri)",
        "feat": ""
    },
    "mympd.cache_lyrics_write": {
        "desc": "Write the lyrics entry object to the lyrics cache.",
        "func": "local rc, filename = mympd.cache_lyrics_write(json.encode(entry), song_uri)",
        "feat": ""
    },
    "mympd.cache_misc_write": {
        "desc": "Write a file for the misc cache.",
        "func": "local rc, filename = mympd.cache_misc_write(src, name)",
        "feat": ""
    },
    "mympd.cache_thumbs_write": {
        "desc": "Write a file for the thumbs cache.",
        "func": "local rc, filename = mympd.cache_thumbs_write(src, tagvalue)",
        "feat": ""
    },
    "mympd.dialog": {
        "desc": "Returns an Jsonrpc response for a script dialog.",
        "func": "return mympd.dialog(title, data, callback)",
        "feat": ""
    },
    "mympd.hash_md5": {
        "desc": "MD5 hash of string.",
        "func": "local hash = mympd.hash_md5(string)",
        "feat": ""
    },
    "mympd.hash_sha1": {
        "desc": "SHA1 hash of string.",
        "func": "local hash = mympd.hash_sha1(string)",
        "feat": ""
    },
    "mympd.hash_sha256": {
        "desc": "SHA256 hash of string.",
        "func": "local hash = mympd.hash_sha256(string)",
        "feat": ""
    },
    "mympd.http_client": {
        "desc": "HTTP client",
        "func": "local rc, code, headers, body = mympd.http_client(method, uri, extra_headers, payload, cache)",
        "feat": ""
    },
    "mympd.http_download": {
        "desc": "HTTP download",
        "func": "local rc, code, headers, filename = mympd.http_download(uri, extra_headers, out)",
        "feat": ""
    },
    "mympd.http_header_get": {
        "desc": "Lookup HTTP header",
        "func": "local value = mympd.http_header_get(headers, name)",
        "feat": ""
    },
    "mympd.http_jsonrpc_error": {
        "desc": "Sends a JSONRPC 2.0 error.",
        "func": "return mympd.http_jsonrpc_error(method, msg)",
        "feat": ""
    },
    "mympd.http_jsonrpc_response": {
        "desc": "Sends a JSONRPC 2.0 response.",
        "func": "return mympd.http_jsonrpc_response(obj)",
        "feat": ""
    },
    "mympd.http_jsonrpc_warn": {
        "desc": "Sends a JSONRPC 2.0 warning.",
        "func": "return mympd.http_jsonrpc_warn(method, msg)",
        "feat": ""
    },
    "mympd.http_redirect": {
        "desc": "Sends a HTTP redirect.",
        "func": "return mympd.http_reply(location)",
        "feat": ""
    },
    "mympd.http_reply": {
        "desc": "Sends a HTTP reply.",
        "func": "return mympd.http_reply(status, header, body)",
        "feat": ""
    },
    "mympd.http_serve_file": {
        "desc": "Serves a file from the filesystem. Only files from the diskcache are allowed.",
        "func": "return mympd.http_serve_file(file)",
        "feat": ""
    },
    "mympd.http_serve_file_rm": {
        "desc": "Serves a file from the filesystem and removes it afterwards. Only files from the diskcache are allowed.",
        "func": "return mympd.http_serve_file_rm(file)",
        "feat": ""
    },
    "mympd.http_serve_file_from_cache": {
        "desc": "Serves a file from the http client cache.",
        "func": "return mympd.http_serve_file_from_cache(file)",
        "feat": ""
    },
    "mympd.init": {
        "desc": "Initializes the global lua table mympd_state.",
        "func": "mympd.init()",
        "feat": ""
    },
    "mympd.log": {
        "desc": "Logs messages to the myMPD log.",
        "func": "mympd.log(loglevel, message)",
        "feat": ""
    },
    "mympd.jsonrpc_error": {
        "desc": "Creates a JSONRPC 2.0 error.",
        "func": "return mympd.jsonrpc_error(msg)",
        "feat": ""
    },
    "mympd.jsonrpc_notification": {
        "desc": "Creates a JSONRPC 2.0 notification.",
        "func": "return mympd.jsonrpc_notification(severity, msg)",
        "feat": ""
    },
    "mympd.jsonrpc_warn": {
        "desc": "Creates a JSONRPC 2.0 warning.",
        "func": "return mympd.jsonrpc_warn(msg)",
        "feat": ""
    },
    "mympd.tmp_file": {
        "desc": "Creates a tmp file for the misc cache.",
        "func": "local tmp_file = mympd.tmp_file()",
        "feat": ""
    },
    "mympd.urldecode": {
        "desc": "URL decodes a string.",
        "func": "local decoded = mympd.urlencode(string, false)",
        "feat": ""
    },
    "mympd.update_mtime": {
        "desc":	"Updates the timestamp of a file.",
        "func": "local rc = mympd.update_mtime(filename)",
        "feat": ""
    },
    "mympd.urlencode": {
        "desc":	"URL encodes a string.",
        "func": "local encoded = mympd.urlencode(string)",
        "feat": ""
    },
    "mympd.os_capture": {
        "desc": "Executes a system command and capture its output.",
        "func": "local output = mympd.os_capture(command)",
        "feat": ""
    },
    "mympd.gpio_blink": {
        "desc": "Blinks a GPIO with given timeout and interval.",
        "func": "local rc = mympd.gpio_blink(gpio, timeout_ms, interval_ms)",
        "feat": ""
    },
    "mympd.gpio_get": {
        "desc": "Returns the active state of a GPIO.",
        "func": "local rc = mympd.gpio_get(gpio)",
        "feat": ""
    },
    "mympd.gpio_set": {
        "desc": "Sets the active state of a GPIO.",
        "func": "local rc = mympd.gpio_set(gpio, value)",
        "feat": ""
    },
    "mympd.gpio_toggle": {
        "desc": "Toggles the active state of a GPIO.",
        "func": "local rc = mympd.gpio_toggle(gpio)",
        "feat": ""
    },
    "mympd.notify_client": {
        "desc": "Sends a notification to the client that started this script.",
        "func": "mympd.notify_client(severity, message)",
        "feat": ""
    },
    "mympd.notify_partition": {
        "desc": "Sends a notification to all clients in the current partition.",
        "func": "mympd.notify_partition(severity, message)",
        "feat": ""
    },
    "mympd.splitlines": {
        "desc": "Split a multiline string in lines.",
        "func": "local lines = mympd.splitlines(str)",
        "feat": ""
    },
    "mympd.trim": {
        "desc": "Trims a string.",
        "func": "local trimed = mympd.trim(str)",
        "feat": ""
    },
    "mympd.isnilorempty": {
        "desc": "Checks for empty string or nil.",
        "func": "if mympd.isnilorempty(str) then\n\nend\n",
        "feat": ""
    },
    "mympd.sleep": {
        "desc": "Sleeps number of milliseconds.",
        "func": "sleep(ms)",
        "feat": ""
    },
    "mympd.read_file": {
        "desc": "Read an ascii file.",
        "func": "local content = mympd.read_file(path)",
        "feat": ""
    },
    "mympd.remove_file": {
        "desc": "Deletes a file or empty directory.",
        "func": "local rc, errorstr = mympd.remove_file(path)",
        "feat": ""
    },
    "mympd.tmpvar_set": {
        "desc": "Set a tmp variable.",
        "func": "local rc, result = mympd.tmpvar_set(key, value, lifetime)",
        "feat": ""
    },
    "mympd.tmpvar_get": {
        "desc": "Get a tmp variable.",
        "func": "local value, expiration = mympd.tmpvar_get(key)",
        "feat": ""
    },
    "mympd.tmpvar_list": {
        "desc": "List all tmp variables.",
        "func": "local vars = mympd.tmpvar_list()",
        "feat": ""
    },
    "mympd.tmpvar_delete": {
        "desc": "Delete a tmp variable.",
        "func": "local rc, result = mympd.tmpvar_delete(key)",
        "feat": ""
    },
    "mympd.check_arguments": {
        "desc": "Checks arguments from the mympd_arguments global variable.",
        "func": "local rc, msg = mympd.check_arguments({uri = \"notempty\"})\nif rc == false then\n  return msg\nend",
        "feat": ""
    },
    "mympd.tblvalue_in_list": {
        "desc": "Checks a Lua table of tags against a comma separated list.",
        "func": "if mympd.tblvalue_in_list(list_str, tbl) == true then\n  -- Handle match\n\nend",
        "feat": ""
    }
};

const typeFriendly = {
    'album': 'Album',
    'dir': 'Directory',
    'externalLink': 'External link',
    'openExternalLink': 'External link',
    'modal': 'Modal',
    'openModal': 'Modal',
    'plist': 'Playlist',
    'script': 'Script',
    'execScriptFromOptions': 'Script',
    'search': 'Search',
    'smartpls': 'Smart playlist',
    'song': 'Song',
    'stream': 'Stream',
    'view': 'View',
    'appGoto': 'View',
    'webradio': 'Webradio',
    'viewSettings': 'View settings',
    'disc': 'Disc',
    'work': 'Work'
};

const contextMenuIconNames = {
    'album': 'disc',
    'dir': 'folder2-open',
    'externalLink': 'box-arrow-up-right',
    'openExternalLink': 'box-arrow-up-right',
    'modal': 'window',
    'openModal': 'window',
    'plist': 'list',
    'script': 'code-slash',
    'execScriptFromOptions': 'code-slash',
    'search': 'search',
    'smartpls': 'music-note-list',
    'song': 'music-note',
    'stream': 'broadcast-pin',
    'view': 'eye',
    'appGoto': 'eye',
    'webradio': 'broadcast',
    'viewSettings': 'display',
    'disc': 'disc',
    'work': 'briefcase'
};

const friendlyActions = {
    'appendPlayQueueAlbum': 'Append to queue and play',
    'appendPlayQueue': 'Append to queue and play',
    'appendQueueAlbum': 'Append to queue',
    'appendQueue': 'Append to queue',
    'appGoto': 'Goto view',
    'execScriptFromOptions': 'Execute script',
    'overviewShortcutGoto': 'Show',
    'insertAfterCurrentQueueAlbum': 'Insert after current playing song',
    'insertAfterCurrentQueue': 'Insert after current playing song',
    'openExternalLink': 'Open external link',
    'openModal': 'Open modal',
    'replacePlayQueueAlbum': 'Replace queue and play',
    'replacePlayQueue': 'Replace queue and play',
    'replaceQueueAlbum': 'Replace queue',
    'replaceQueue': 'Replace queue'
};

const actionIcons = {
    'appendPlayQueueAlbum': 'music-note-list',
    'appendPlayQueue': 'music-note-list',
    'appendQueueAlbum': 'music-note-list',
    'appendQueue': 'music-note-list',
    'appGoto': 'eye',
    'execScriptFromOptions': 'file-play',
    'overviewShortcutGoto': 'eye',
    'insertAfterCurrentQueueAlbum': 'list-check',
    'insertAfterCurrentQueue': 'list-check',
    'openExternalLink': 'box-arrow-up-right',
    'openModal': 'box-arrow-up-right',
    'replacePlayQueueAlbum': 'music-note-list',
    'replacePlayQueue': 'music-note-list',
    'replaceQueueAlbum': 'music-note-list',
    'replaceQueue': 'music-note-list'
};

const bgImageValues = [
    {"value": "", "text": "None"},
    {"value": "/assets/mympd-background-dark.svg", "text": "Default image dark"},
    {"value": "/assets/mympd-background-light.svg", "text": "Default image light"}
];
