<dialog class="dialog dialog-lg" id="modalSettings" tabindex="-1" aria-labelledby="modalSettingsDialogTitle">
    <h2 class="visually-hidden" id="modalSettingsDialogTitle" data-phrase="Settings"></h2>
    <div class="dialog-header pb-0">
        <ul class="nav nav-tabs border-bottom-0">
            <li class="nav-item">
                <a class="nav-link active" href="#modalSettingsGeneralTab" data-bs-toggle="tab" data-height="true" data-phrase="General" id="modalSettingsGeneralTabTab" aria-controls="modalSettingsGeneralTab"></a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="#modalSettingsAppearanceTab" data-bs-toggle="tab" data-height="true" data-phrase="Appearance" id="modalSettingsAppearanceTabTab" aria-controls="modalSettingsAppearanceTab"></a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="#modalSettingsFeaturesTab" data-bs-toggle="tab" data-height="true" data-phrase="Features" id="modalSettingsFeaturesTabTab" aria-controls="modalSettingsFeaturesTab"></a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="#modalSettingsNotificationTab" data-bs-toggle="tab" data-height="true" data-phrase="Notifications" id="modalSettingsNotificationTabTab" aria-controls="modalSettingsNotificationTab"></a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="#modalSettingsAdvancedTab" data-bs-toggle="tab" data-height="true" data-phrase="Advanced" id="modalSettingsAdvancedTabTab" aria-controls="modalSettingsAdvancedTab"></a>
            </li>
        </ul>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div class="tab-pane active" id="modalSettingsGeneralTab" role="tabpanel" aria-labelledby="modalSettingsGeneralTabTab">
                <h4 data-phrase="Startup"></h4>
                <div id="modalSettingsStartupFrm"></div>
                <hr />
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
                <hr />
                <h4 data-phrase="Albumart"></h4>
                <div class="alert theme-warning myMPDnotFeatLibrary bi bi-exclamation-triangle" data-phrase="Music directory not available"></div>
                <div id="modalSettingsAlbumartFrm"></div>
                <hr />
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
            </div>
            <div class="tab-pane" id="modalSettingsAppearanceTab" role="tabpanel" aria-labelledby="modalSettingsAppearanceTabTab">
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
                <hr />
                <h4 data-phrase="Navigation bar"></h4>
                <div id="modalSettingsNavigationBarFrm"></div>
                <hr />
                <h4 data-phrase="Footer"></h4>
                <div id="modalSettingsFooterFrm"></div>
                <hr />
                <h4 data-phrase="Lists"></h4>
                <div id="modalSettingsListsFrm"></div>
            </div>
            <div class="tab-pane" id="modalSettingsNotificationTab" role="tabpanel" aria-labelledby="modalSettingsNotificationTabTab">
                <h4 data-phrase="Notifications"></h4>
                <div id="modalSettingsNotificationsFrm"></div>
                <div id="modalSettingsNotifyWebWarn" class="alert theme-warning d-none bi bi-exclamation-triangle" data-phrase="Web notifications are blocked by the browser"></div>
                <hr />
                <h4 data-phrase="Facilities"></h4>
                <div id="modalSettingsFacilitiesFrm"></div>
            </div>
            <div class="tab-pane" id="modalSettingsFeaturesTab" role="tabpanel" aria-labelledby="modalSettingsFeaturesTabTab">
                <h4 data-phrase="Lyrics"></h4>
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
                <hr />
                <h4 data-phrase="Further Features"></h4>
                <div id="modalSettingsFurtherFeaturesFrm"></div>
            </div>
            <div class="tab-pane" id="modalSettingsAdvancedTab" role="tabpanel" aria-labelledby="modalSettingsAdvancedTabTab">
                <h4 data-phrase="Default actions"></h4>
                <div id="modalSettingsDefaultActionsFrm"></div>
                <hr />
                <h4 data-phrase="Volume control"></h4>
                <div id="modalSettingsVolumeFrm"></div>
                <hr />
                <h4 data-phrase="Seek"></h4>
                <div id="modalSettingsSeekFrm"></div>
                <div class="myMPDfeatLibrary">
                    <hr />
                    <h4 data-phrase="Album info"></h4>
                    <div id="modalSettingsAlbumInfoFrm"></div>
                </div>
                <div class="myMPDfeatScripting">
                    <hr />
                    <h4 data-phrase="Script widgets"></h4>
                    <small class="myMPDhelp mb-5" data-phrase="helpSettingsScriptWidgets"></small>
                    <div id="modalSettingsScriptWidgetsFrm"></div>
                </div>
            </div>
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
