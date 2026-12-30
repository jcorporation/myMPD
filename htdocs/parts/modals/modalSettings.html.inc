<dialog class="dialog dialog-2xl dialog-scrollable lg-down:dialog-fullscreen" id="modalSettings" tabindex="-1" aria-labelledby="modalSettingsDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalSettingsDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-gear"></span> <span data-phrase="Settings"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <div id="modalSettingsBody" class="dialog-body row g-8">
        <div class="col-12 md:col-4 lg:col-3 align-self-start z-sticky p-3 rounded-5 myMPDmodalSettingsSidebar">
            <div class="input-group flex-grow-1 mb-5">
                <span class="input-group-text bg-secondary myMPDicon bi bi-search"></span>
                <input data-is="mympd-input-clear" data-clear-event="input" data-placeholder-phrase="Search" class="form-control rounded-end" id="modalSettingsSearchInput" />
            </div>
            <nav id="modalSettingsNav" class="nav flex-row flex-wrap md:flex-column" aria-label="Settings">
                <a class="nav-link" href="#modalSettingsStartup" data-phrase="Startup & navigation"></a>
                <a class="nav-link" href="#modalSettingsDefaultActions" data-phrase="Default actions"></a>
                <a class="nav-link" href="#modalSettingsAppearance" data-phrase="Appearance & language"></a>
                <a class="nav-link" href="#modalSettingsLayout" data-phrase="Interface layout"></a>
                <a class="nav-link" href="#modalSettingsLibrary" data-phrase="Library browsing"></a>
                <a class="nav-link" href="#modalSettingsAlbumDetails" data-phrase="Album details & artwork"></a>
                <a class="nav-link" href="#modalSettingsRatings" data-phrase="Ratings & smart playlists"></a>
                <a class="nav-link" href="#modalSettingsPlayback" data-phrase="Playback"></a>
                <a class="nav-link" href="#modalSettingsLyrics" data-phrase="Lyrics"></a>
                <a class="nav-link" href="#modalSettingsNotifications" data-phrase="Notifications"></a>
                <a class="nav-link myMPDfeatScripting" href="#modalSettingsScripting" data-phrase="Scripting"></a>
            </nav>
        </div>
        <div class="col-12 md:col-8 lg:col-9 min-w-0">
            <section class="myMPDsettingsSection mb-5" id="modalSettingsStartup" aria-labelledby="modalSettingsStartupTitle">
                <h3 id="modalSettingsStartupTitle" class="mb-5" data-phrase="Startup & navigation"></h3>
                <h4 data-phrase="Startup"></h4>
                <div id="modalSettingsStartupFrm"></div>
                <hr />
                <h4 data-phrase="Navigation"></h4>
                <div id="modalSettingsNavigationFrm"></div>
            </section>
            <section class="myMPDsettingsSection border-top pt-5 mb-5" id="modalSettingsDefaultActions" aria-labelledby="modalSettingsDefaultActionsTitle">
                <h3 id="modalSettingsDefaultActionsTitle" class="mb-5" data-phrase="Default actions"></h3>
                <div id="modalSettingsDefaultActionsFrm"></div>
            </section>
            <section class="myMPDsettingsSection border-top pt-5 mb-5" id="modalSettingsAppearance" aria-labelledby="modalSettingsAppearanceTitle">
                <h3 id="modalSettingsAppearanceTitle" class="mb-5" data-phrase="Appearance & language"></h3>
                <h4 data-phrase="Locale"></h4>
                <div id="modalSettingsLocaleFrm"></div>
                <div id="modalSettingsMissingPhrasesWarn" class="alert theme-warning d-none mt-3 bi bi-exclamation-triangle"></div>
                <hr />
                <h4 data-phrase="Theme"></h4>
                <div id="modalSettingsThemeFrm1"></div>
                <div id="modalSettingsThemeFrm2"></div>
                <div id="modalSettingsThemeFrm3"></div>
                <hr />
                <h4 data-phrase="Background"></h4>
                <div class="mb-5 row">
                    <span id="modalSettingsBackgroundLabel" class="sm:col-4 col-form-label" data-phrase="Background"></span>
                    <div class="sm:col-8">
                        <div class="btn-group" id="modalSettingsBackgroundGroup" role="group" aria-labelledby="modalSettingsBackgroundLabel">
                            <button
                                data-value="albumart"
                                class="btn-solid theme-secondary"
                                data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}'
                                type="button"
                                data-phrase="Albumart"
                            ></button>
                            <button
                                data-value="trigger"
                                class="btn-solid theme-secondary myMPDfeatScripting"
                                data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}'
                                type="button"
                                data-phrase="Trigger"
                            ></button>
                            <button data-value="off" class="btn-solid theme-secondary" data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}' type="button" data-phrase="Off"></button>
                        </div>
                        <small class="myMPDhelp" data-phrase="helpSettingsDynamicBackground"></small>
                    </div>
                </div>
                <div id="modalSettingsBgFrm"></div>
            </section>
            <section class="myMPDsettingsSection border-top pt-5 mb-5" id="modalSettingsLayout" aria-labelledby="modalSettingsLayoutTitle">
                <h3 id="modalSettingsLayoutTitle" class="mb-5" data-phrase="Interface layout"></h3>
                <h4 data-phrase="Footer"></h4>
                <div id="modalSettingsFooterFrm"></div>
                <hr />
                <h4 data-phrase="Lists"></h4>
                <div id="modalSettingsListsFrm"></div>
            </section>
            <section class="myMPDsettingsSection border-top pt-5 mb-5" id="modalSettingsLibrary" aria-labelledby="modalSettingsLibraryTitle">
                <h3 id="modalSettingsLibraryTitle" class="mb-5" data-phrase="Library browsing"></h3>
                <div class="myMPDfeatTags">
                    <h4 data-phrase="Tags"></h4>
                    <div class="mb-5 row">
                        <label class="sm:col-4 col-form-label" for="modalSettingsEnabledTagsBtn" data-phrase="Tags to use"></label>
                        <div class="sm:col-8">
                            <div class="input-group">
                                <input class="form-control" id="modalSettingsEnabledTagsInput" readonly="readonly" />
                                <div class="btn-group">
                                    <button id="modalSettingsEnabledTagsBtn" type="button" data-bs-toggle="menu" class="rounded-start-0 myMPDtextLeft btn-solid theme-secondary bi bi-chevron-expand"></button>
                                    <div id="modalSettingsEnabledTagsList" class="menu p-3 text-nowrap"></div>
                                </div>
                            </div>
                            <small class="myMPDhelp" data-phrase="helpSettingsTagsToUse"></small>
                        </div>
                    </div>
                    <div class="mb-5 row">
                        <label class="sm:col-4 col-form-label" for="modalSettingsSearchTagsBtn" data-phrase="Tags to search"></label>
                        <div class="sm:col-8">
                            <div class="input-group">
                                <input class="form-control" id="modalSettingsSearchTagsInput" readonly="readonly" />
                                <div class="btn-group">
                                    <button id="modalSettingsSearchTagsBtn" type="button" data-bs-toggle="menu" class="rounded-start-0 myMPDtextLeft btn-solid theme-secondary bi bi-chevron-expand"></button>
                                    <div id="modalSettingsSearchTagsList" class="menu p-3 text-nowrap"></div>
                                </div>
                            </div>
                            <small class="myMPDhelp" data-phrase="helpSettingsSearchTags"></small>
                        </div>
                    </div>
                    <div class="mb-5 row">
                        <label class="sm:col-4 col-form-label" for="modalSettingsBrowseTagsBtn" data-phrase="Tags to browse"></label>
                        <div class="sm:col-8">
                            <div class="input-group">
                                <input class="form-control" id="modalSettingsBrowseTagsInput" readonly="readonly" />
                                <div class="btn-group">
                                    <button id="modalSettingsBrowseTagsBtn" type="button" data-bs-toggle="menu" class="rounded-start-0 myMPDtextLeft btn-solid theme-secondary bi bi-chevron-expand"></button>
                                    <div id="modalSettingsBrowseTagsList" class="menu p-3 text-nowrap"></div>
                                </div>
                            </div>
                            <small class="myMPDhelp" data-phrase="helpSettingsBrowseTags"></small>
                        </div>
                    </div>
                    <div id="modalSettingsTagsFrm"></div>
                </div>
            </section>
            <section class="myMPDsettingsSection border-top pt-5 mb-5" id="modalSettingsAlbumDetails" aria-labelledby="modalSettingsAlbumDetailsTitle">
                <h3 id="modalSettingsAlbumDetailsTitle" class="mb-5" data-phrase="Album details & artwork"></h3>
                <div class="myMPDfeatLibrary">
                    <h4 data-phrase="Album details"></h4>
                    <div id="modalSettingsAlbumDetailFrm"></div>
                    <hr />
                    <h4 data-phrase="Album info"></h4>
                    <div id="modalSettingsAlbumInfoFrm"></div>
                </div>
                <hr />
                <h4 data-phrase="Albumart"></h4>
                <div class="alert theme-warning myMPDnotFeatLibrary bi bi-exclamation-triangle" data-phrase="Music directory not available"></div>
                <div id="modalSettingsAlbumartFrm"></div>
            </section>
            <section class="myMPDsettingsSection border-top pt-5 mb-5" id="modalSettingsRatings" aria-labelledby="modalSettingsRatingsTitle">
                <h3 id="modalSettingsRatingsTitle" class="mb-5" data-phrase="Ratings & smart playlists"></h3>
                <h4 data-phrase="Statistics"></h4>
                <div id="modalSettingsStatisticsFrm"></div>
                <div class="mb-5 row myMPDfeatStickers">
                    <span id="modalSettingsFeedbackLabel" class="sm:col-4 col-form-label" data-phrase="Feedback"></span>
                    <div class="sm:col-8">
                        <div class="btn-group" id="modalSettingsFeedbackGroup" role="group" aria-labelledby="modalSettingsFeedbackLabel">
                            <button
                                data-value="like"
                                class="btn-solid theme-secondary"
                                data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}'
                                type="button"
                                data-phrase="Love, hate"
                            ></button>
                            <button
                                data-value="rating"
                                class="btn-solid theme-secondary"
                                data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}'
                                type="button"
                                data-phrase="Stars"
                            ></button>
                        </div>
                        <small class="myMPDhelp" data-phrase="helpSettingsFeedback"></small>
                    </div>
                </div>
                <div class="myMPDfeatSmartplsAvailable">
                    <hr />
                    <h4 data-phrase="Smart playlists"></h4>
                    <div id="modalSettingsSmartplsWarn" class="alert theme-warning d-none bi bi-exclamation-triangle" data-phrase="MPD does not support playlists"></div>
                    <div class="mb-5 row">
                        <label class="sm:col-4 col-form-label" for="modalSettingsSmartplsInput" data-phrase="Smart playlists"></label>
                        <div class="sm:col-8">
                            <input
                                id="modalSettingsSmartplsInput"
                                data-bs-toggle="collapse"
                                data-bs-target="#modalSettingsSmartplsCollapse"
                                type="checkbox"
                                class="check theme-secondary"
                            />
                        </div>
                    </div>
                    <div class="collapse" id="modalSettingsSmartplsCollapse">
                        <div class="mb-5 row">
                            <label class="sm:col-4 col-form-label" for="modalSettingsGeneratePlsTagsBtn" data-phrase="Generate smart playlist per"></label>
                            <div class="sm:col-8">
                                <div class="input-group">
                                    <input class="form-control" id="modalSettingsGeneratePlsTagsInput" readonly="readonly" />
                                    <div class="btn-group">
                                        <button
                                            id="modalSettingsGeneratePlsTagsBtn"
                                            type="button"
                                            data-bs-toggle="menu"
                                            class="rounded-start-0 myMPDtextLeft btn-solid theme-secondary bi bi-chevron-expand"
                                        ></button>
                                        <div id="modalSettingsGeneratePlsTagsList" class="menu p-3"></div>
                                    </div>
                                </div>
                                <small class="myMPDhelp" data-phrase="helpSettingsGeneratePlsTags"></small>
                            </div>
                        </div>
                        <div id="modalSettingsSmartplsFrm"></div>
                    </div>
                </div>
            </section>
            <section class="myMPDsettingsSection border-top pt-5 mb-5" id="modalSettingsPlayback" aria-labelledby="modalSettingsPlaybackTitle">
                <h3 id="modalSettingsPlaybackTitle" class="mb-5" data-phrase="Playback"></h3>
                <h4 data-phrase="Volume control"></h4>
                <div id="modalSettingsVolumeFrm"></div>
                <hr />
                <h4 data-phrase="Seek"></h4>
                <div id="modalSettingsSeekFrm"></div>
                <hr />
                <h4 data-phrase="Local playback"></h4>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalSettingsEnableLocalPlaybackInput" data-phrase="Enable"></label>
                    <div class="sm:col-8 position-relative form-field align-items-center">
                        <input
                            id="modalSettingsEnableLocalPlaybackInput"
                            data-bs-toggle="collapse"
                            data-bs-target="#modalSettingsLocalPlaybackCollapse"
                            type="checkbox"
                            class="check theme-secondary"
                        />
                        <small class="myMPDhelp" data-phrase="helpSettingsEnableLocalPlayback"></small>
                    </div>
                </div>
                <div class="collapse" id="modalSettingsLocalPlaybackCollapse"></div>
            </section>
            <section class="myMPDsettingsSection border-top pt-5 mb-5" id="modalSettingsLyrics" aria-labelledby="modalSettingsLyricsTitle">
                <h3 id="modalSettingsLyricsTitle" class="mb-5" data-phrase="Lyrics"></h3>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalSettingsEnableLyricsInput" data-phrase="Enable"></label>
                    <div class="sm:col-8 position-relative form-field align-items-center">
                        <input
                            id="modalSettingsEnableLyricsInput"
                            data-bs-toggle="collapse"
                            data-bs-target="#modalSettingsLyricsCollapse"
                            type="checkbox"
                            class="check theme-secondary"
                        />
                        <small class="myMPDhelp" data-phrase="helpSettingsEnableLyrics"></small>
                    </div>
                </div>
                <div class="collapse" id="modalSettingsLyricsCollapse"></div>
                <div id="modalSettingsEnableLyricsInputWarn" class="alert theme-warning bi bi-exclamation-triangle" data-phrase="Music directory not available"></div>
            </section>
            <section class="myMPDsettingsSection border-top pt-5 mb-5" id="modalSettingsNotifications" aria-labelledby="modalSettingsNotificationsTitle">
                <h3 id="modalSettingsNotificationsTitle" class="mb-5" data-phrase="Notifications"></h3>
                <div id="modalSettingsNotificationsFrm"></div>
                <div id="modalSettingsNotifyWebWarn" class="alert theme-warning d-none bi bi-exclamation-triangle" data-phrase="Web notifications are blocked by the browser"></div>
                <hr />
                <h4 data-phrase="Facilities"></h4>
                <div id="modalSettingsFacilitiesFrm"></div>
            </section>
            <section class="myMPDsettingsSection border-top pt-5 mb-5 myMPDfeatScripting" id="modalSettingsScripting" aria-labelledby="modalSettingsScriptingTitle">
                <h3 id="modalSettingsScriptingTitle" data-phrase="Scripting"></h3>
                <small class="myMPDhelp mb-5" data-phrase="helpSettingsScriptWidgets"></small>
                <div id="modalSettingsScriptWidgetsFrm"></div>
            </section>
        </div>
    </div>
    <div class="dialog-footer justify-content-between">
        <div>
            <button type="button" class="btn-solid theme-secondary me-3" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="button" class="btn-solid theme-secondary myMPDbtnHelp myMPDicon bi bi-question-lg" data-href='{"cmd": "toggleHelp", "options": []}' data-title-phrase="Show help"></button>
        </div>
        <div>
            <button type="button" class="btn-solid theme-primary me-3 myMPDprotected bi bi-lock" data-href='{"cmd": "saveSettings", "options": ["target", false]}' data-phrase="Apply"></button>
            <button type="button" class="btn-solid theme-primary myMPDprotected bi bi-lock" data-href='{"cmd": "saveSettings", "options": ["target", true]}' data-phrase="Save"></button>
        </div>
    </div>
</dialog>
