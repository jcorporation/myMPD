"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module init_js */

/**
 * Initializes / starts the myMPD app
 */

/**
 * Shows an error message on the splashscreen
 * @param {string} text message to display (untranslated)
 * @returns {void}
 */
 function showAppInitAlert(text) {
    const spa = elGetById('splashScreenAlert');
    elClear(spa);
    spa.appendChild(
        elCreateTextTn('p', {"class": ["fg-white"]}, text)
    );
    const reloadBtn = elCreateTextTn('button', {"class": ["btn-solid", "theme-inverse", "me-3", "myMPDalwaysEnabled"]}, 'Reload');
    reloadBtn.addEventListener('click', function() {
        clearAndReload();
    }, false);
    const resetBtn = elCreateTextTn('button', {"class": ["btn-solid", "theme-inverse", "myMPDalwaysEnabled"]}, 'Reset');
    resetBtn.addEventListener('click', function() {
        resetLocalSettings();
        clearAndReload();
    }, false);
    spa.appendChild(
        elCreateNodes('p', {}, [
            reloadBtn,
            resetBtn
        ])
    );
}

/**
 * Clears the service worker caches
 * @returns {Promise<void>}
 */
function clearCache() {
    const cachePrefix = 'myMPD-cache-' + (subdir === '' ? 'root' : encodeURIComponent(subdir)) + '-';
    if ('caches' in window) {
        return caches.keys().then(function(cacheNames) {
            return Promise.all(cacheNames.filter(function(cacheName) {
                return cacheName.startsWith(cachePrefix);
            }).map(function(cacheName) {
                return caches.delete(cacheName);
            })).then(function() {});
        });
    }
    return Promise.resolve();
}

/**
 * Clears the service worker caches and reloads the app
 * @returns {Promise<void>}
 */
function clearAndReload() {
    return clearCache().catch(function(err) {
        logError('Clearing the cache failed', err);
    }).then(function() {
        location.reload();
    });
}

/**
 * Starts the app
 * @returns {Promise<void>}
 */
async function appInitStart() {
    if (await getAssets() === false) {
        showAppInitAlert('Failure fetching assets');
        return;
    }
    //add app routing event handler
    window.addEventListener('hashchange', function() {
        appRoute();
    }, false);

    // create pre-generated elements
    createPreGeneratedElements();

    //webapp manifest shortcuts
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    switch(action) {
        case 'clickPlay':
            clickPlay();
            break;
        case 'clickStop':
            clickStop();
            break;
        case 'clickNext':
            clickNext();
            break;
        // No Default
    }

    //update table height on window resize
    window.addEventListener('resize', function() {
        requestAnimationFrame(() => {
            const list = elGetById(app.current.view + 'List');
            if (list) {
                setScrollViewHeight(list);
            }
        });
    }, false);

    setMobileView();

    i18nHtml(elGetById('splashScreenAlert'));

    //set loglevel
    if (debugMode === true) {
        settings.loglevel = 7;
    }

    //serviceworker handling
    if ('serviceWorker' in navigator) {
        //add serviceworker
        if (debugMode === false &&
            window.location.protocol === 'https:')
        {
            window.addEventListener('load', function() {
                navigator.serviceWorker.register('sw.js', {scope: subdir + '/'}).then(function(registration) {
                    //Registration was successful
                    logDebug('ServiceWorker registration successful');
                    registration.update();
                }, function(err) {
                    //Registration failed
                    logError('ServiceWorker registration failed', err);
                });
            });
        }
        //debugMode - delete serviceworker
        if (debugMode === true) {
            const myScope = new URL(subdir + '/', window.location.href).href;
            navigator.serviceWorker.getRegistrations().then(function(registrations) {
                const myRegistrations = registrations.filter(function(registration) {
                    return registration.scope === myScope;
                });
                return Promise.all(myRegistrations.map(function(registration) {
                    return registration.unregister();
                })).then(function() {
                    if (myRegistrations.length > 0) {
                        return clearAndReload();
                    }
                    else {
                        return clearCache();
                    }
                });
            }).catch(function(err) {
                logError('Service Worker unregistration failed: ' + err);
            });
        }
    }

    //show splash screen
    elShowId('splashScreen');
    domCache.body.classList.add("overflow-hidden");
    elGetById('splashScreenAlert').textContent = tn('Fetch myMPD settings');

    //initialize app
    appInited = false;
    settingsParsed = 'no';
    sendAPI("MYMPD_API_SETTINGS_GET", {}, function(obj) {
        parseSettings(obj);
        if (settingsParsed === 'parsed') {
            //connect to websocket in background
            setTimeout(function() {
                webSocketConnect();
            }, 0);
            //app initialized
            elGetById('splashScreenAlert').textContent = tn('Applying settings');
            elGetById('splashScreen').classList.add("myMPDhideFade");
            setTimeout(function() {
                elHideId('splashScreen');
                elGetById('splashScreen').classList.remove("myMPDhideFade");
                domCache.body.classList.remove("overflow-hidden");
            }, 500);
            appInit();
            appInited = true;
            appRoute();
            logDebug('Startup duration: ' + (Date.now() - startTime) + 'ms');
        }
    }, true);
}

/**
 * Registers app-level websocket notification handlers.
 * @returns {void}
 */
function initAppWebsocketNotifications() {
    registerWebsocketNotification('welcome', handleWelcomeNotification);
    registerWebsocketNotification('notify', handleNotifyNotification);
    registerWebsocketNotification('script_dialog', handleScriptDialogNotification);
    registerWebsocketNotification('update_neighbor', ignoreWebsocketNotification);
    registerWebsocketNotification('update_mount', ignoreWebsocketNotification);
}

/**
 * Shows the initial connection notification and refreshes app state.
 * @returns {void}
 */
function handleWelcomeNotification() {
    showNotification(tn('Connected to myMPD') + ': ' +
        tn('Partition') + ' ' + localSettings.partition, 'general', 'info');
    getState();
    if (session.token !== '') {
        validateSession();
    }
    toggleUI();
}

/**
 * Displays a notification received from the backend.
 * @param {object} obj JSON-RPC notification
 * @returns {void}
 */
function handleNotifyNotification(obj) {
    showNotification(tn(obj.params.message, obj.params.data), obj.params.facility, obj.params.severity);
}

/**
 * Opens the script dialog requested by the backend.
 * @param {object} obj JSON-RPC notification
 * @returns {void}
 */
function handleScriptDialogNotification(obj) {
    showScriptDialog(obj.params);
}

/**
 * Keeps intentionally ignored backend notifications from being logged as unknown.
 * @returns {void}
 */
function ignoreWebsocketNotification() {
    // These notifications are intentionally ignored by the current frontend.
}

/**
 * Initializes the html elements
 * @returns {void}
 */
function appInit() {
    initStateWebsocketNotifications();
    initSettingsWebsocketNotifications();
    initAppWebsocketNotifications();
    initViewHomeWebsocketNotifications();
    //init links
    initLinks(document);
    //init modules
    initBrowse();
    initContextMenuOffcanvas();
    initLocalPlayback();
    initModalFullscreen();
    initModalAbout();
    initModalOverviewShortcut();
    initModalOverviewCustomWidget();
    initModalMaintenance();
    initModalMounts();
    initModalNotifications();
    initModalPartitionOutputs();
    initModalPartitions();
    initModalPlaylistAddTo();
    initModalPlaylistRename();
    initModalQueueAddTo();
    initModalQueueSave();
    initModalQueueSetSongPriority();
    initModalSetSongPos();
    initModalRadioFavoriteEdit();
    initModalSettings();
    initModalSettingsConnection();
    initModalSettingsPlayback();
    initModalScripts();
    initModalSticker();
    initModalVariables();
    initModalSongDetails();
    initModalTimer();
    initModalTrigger();
    initNavs();
    initOutputs();
    initViewLibraryOverview();
    initViewLibraryDatabaseAlbum();
    initViewLibraryDatabaseTag();
    initViewLibraryFilesystem();
    initViewRadioFavorites();
    initViewRadioWebradiodb();
    initViewPlaybackNowPlaying();
    initViewPlaylist();
    initPresets();
    initSelectActions();
    initViewPlaybackQueueCurrent();
    initViewPlaybackQueueJukebox('PlaybackQueueJukeboxSong');
    initViewPlaybackQueueJukebox('PlaybackQueueJukeboxAlbum');
    initViewPlaybackQueueLastPlayed();
    initViewLibrarySearch();
    //init custom elements
    initElements(domCache.body);

    //update state on window focus - browser pauses javascript
    window.addEventListener('focus', function() {
        onShow('focus');
    }, false);
    window.addEventListener('pageshow', function() {
        onShow('pageshow');
    }, false);
    document.addEventListener('visibilitychange', function() {
        onShow('visibilitychange');
    }, false);
    //global keymap
    document.addEventListener('keydown', function(event) {
        if (event.target.tagName === 'INPUT' ||
            event.target.tagName === 'SELECT' ||
            event.target.tagName === 'TEXTAREA' ||
            event.ctrlKey ||
            event.altKey ||
            event.metaKey)
        {
            return;
        }
        const cmd = keymap[event.key];
        if (cmd &&
            typeof window[cmd.cmd] === 'function')
        {
            if (keymap[event.key].feature === undefined ||
                features[keymap[event.key].feature] === true)
            {
                parseCmd(event, cmd);
            }
            event.stopPropagation();
        }
    }, false);

    //websocket
    window.addEventListener('beforeunload', function() {
        webSocketClose();
    });
}

let onShowRefreshTimeout = null;
/**
 * Checks the connection state and reconnects the websocket on demand
 * @param {string} eventName Name of triggering event
 * @returns {void}
 */
function onShow(eventName) {
    if (document.visibilityState !== 'visible') {
        return;
    }
    if (onShowRefreshTimeout !== null) {
        clearTimeout(onShowRefreshTimeout);
    }
    onShowRefreshTimeout = setTimeout(function() {
        onShowRefreshTimeout = null;
        if (document.visibilityState !== 'visible') {
            return;
        }
        logDebug(eventName + ': update player state');
        websocketKeepAlive();
        getState();
        if (app.current.view === 'PlaybackQueueCurrent') {
            execSearchExpression(elGetById('PlaybackQueueCurrentSearchStr').value, 0);
        }
    }, 100);
}

/**
 * Handles clicks on the main navigation links.
 * @param {MouseEvent} event click event
 * @returns {void}
 */
function handleNavbarMainClick(event) {
    if (!(event.target instanceof Element)) {
        return;
    }
    const link = event.target.closest('a');
    if (link === null) {
        return;
    }
    const href = getData(link, 'href');
    if (href === undefined) {
        return;
    }
    event.preventDefault();
    parseCmd(event, href);
}

/**
 * Initializes the navigation html elements
 * @returns {void}
 */
function initNavs() {
    domCache.progress.addEventListener('click', function(event) {
        if (currentState.currentSongId >= 0 &&
            currentState.totalTime > 0)
        {
            const seekToPos = Math.ceil((currentState.totalTime * event.clientX) / domCache.progress.offsetWidth);
            clickSeek(seekToPos, false);
        }
    }, false);

    domCache.progress.addEventListener('mousemove', function(event) {
        if ((currentState.state === 'pause' || currentState.state === 'play') &&
            currentState.totalTime > 0)
        {
            domCache.progressPos.textContent = fmtSongDuration(Math.ceil((currentState.totalTime / event.target.offsetWidth) * event.clientX));
            domCache.progressPos.style.display = 'block';
            const w = domCache.progressPos.offsetWidth / 2;
            const posX = event.clientX < w ? event.clientX : (event.clientX < window.innerWidth - w ? event.clientX - w : event.clientX - (w * 2));
            domCache.progressPos.style.left = posX + 'px';
        }
    }, false);

    domCache.progress.addEventListener('mouseout', function() {
        domCache.progressPos.style.display = 'none';
    }, false);

    const navbarMain = elGetById('navbar-main');
    navbarMain.addEventListener('click', handleNavbarMainClick, false);

    elGetById('navigationMenuItems').addEventListener('click', function(event) {
        const link = event.target.closest('a[data-nav-state-id]');
        if (link === null) {
            return;
        }
        const href = getData(link, 'href');
        if (href !== undefined) {
            parseCmd(event, href);
            MympdBootstrap.Drawer.getOrCreateInstance(elGetById('offcanvasNavigation')).hide();
        }
        event.preventDefault();
    }, false);

    const navCollapseBtn = elGetById('navCollapseBtn');
    const setSidebarCollapsed = (collapsed) => {
        domCache.body.classList.toggle('myMPDnavCollapsed', collapsed);
        const label = collapsed ? tn('Expand navigation') : tn('Collapse navigation');
        navCollapseBtn.title = label;
        navCollapseBtn.setAttribute('aria-label', label);
        navCollapseBtn.setAttribute('aria-expanded', (!collapsed).toString());
        setIconClass(navCollapseBtn.firstElementChild, collapsed ? 'layout-sidebar-inset' : 'layout-sidebar-inset-reverse');
    };
    setSidebarCollapsed(settings.webuiSettings.initialSidebarState === 'closed');
    navCollapseBtn.addEventListener('click', function() {
        setSidebarCollapsed(!domCache.body.classList.contains('myMPDnavCollapsed'));
    }, false);

    elGetById('scripts').addEventListener('click', function(event) {
        event.preventDefault();
        const target = event.target.nodeName === 'SPAN' ? event.target.parentNode : event.target;
        if (target.nodeName === 'A') {
            setIconClass(target.firstElementChild, 'play-fill');
            setTimeout(function() {
                setIconClass(target.firstElementChild, 'code-slash');
            }, 400);
            execScript(getData(target, 'href'));
        }
    }, false);
}

/**
 * Loads the assets required to initialize the app.
 * @returns {Promise<boolean>} true when all assets loaded, otherwise false
 */
async function getAssets() {
    let assetState = true;
    await httpGet(subdir + '/assets/i18n/en-US.json', function(obj) {
        phrasesDefault = obj;
        assetState= assetState && obj !== null;
    }, true);

    await httpGet(subdir + '/assets/openrpc.json', function(obj) {
        openRPCschema = obj;
        assetState = assetState && obj !== null && Array.isArray(obj.methods);
    }, true);
    return assetState;
}

/**
 * Handle javascript errors
 * @param {string} msg error message
 * @param {string} url url of the error
 * @param {number} line line of the error
 * @param {number} col column of the error
 * @returns {boolean} false
 */
window.onerror = function(msg, url, line, col) {
    if (settings.loglevel >= 3) {
        showNotification(tn('JavaScript error') + ': ' + msg + ' (' + url + ': ' + line + ':' + col + ')', 'general', 'error');
    }
    logError(tn('JavaScript error') + ': ' + msg + ' (' + url + ': ' + line + ':' + col + ')');
    //show error also in the console
    return false;
};

/**
 * Configure trusted types to allow service worker registration
 */
if (window.trustedTypes &&
    window.trustedTypes.createPolicy)
{
    window.trustedTypes.createPolicy('default', {
        createScriptURL(dirty) {
            if (dirty === 'sw.js') {
                return 'sw.js';
            }
            throw new Error('Script not allowed: ' + dirty);
       },
       createHTML: string => string
    });
}

//Start app
appInitStart();
