<dialog class="dialog dialog-lg" id="modalTimer" tabindex="-1" aria-labelledby="modalTimerDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalTimerDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-stopwatch"></span> <span data-phrase="Timer"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div id="modalTimerEditTab" class="tab-pane">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalTimerNameInput" data-phrase="Name"></label>
                    <div class="sm:col-8">
                        <input id="modalTimerNameInput" class="form-control" />
                        <div class="invalid-feedback" data-phrase="Invalid name"></div>
                    </div>
                </div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalTimerEnabledInput" data-phrase="Enabled"></label>
                    <div class="sm:col-8">
                        <input id="modalTimerEnabledInput" type="checkbox" class="check theme-secondary" checked="checked" />
                    </div>
                </div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" data-phrase="Start" for="modalTimerstartHourInput"></label>
                    <div class="sm:col-8">
                        <div class="input-group">
                            <select class="form-control" id="modalTimerstartHourInput"></select>
                            <select class="form-control" id="modalTimerstartMinuteInput"></select>
                        </div>
                    </div>
                </div>
                <div class="mb-5 row">
                    <span id="modalTimerWeekdaysLabel" class="sm:col-4 col-form-label" data-phrase="Weekdays"></span>
                    <div class="sm:col-8" role="group" aria-labelledby="modalTimerWeekdaysLabel">
                        <div class="d-flex justify-content-between">
                            <div class="form-field align-items-center">
                                <input id="modalTimerMonBtn" type="checkbox" class="check theme-secondary" />
                                <label for="modalTimerMonBtn" data-phrase="Mon"></label>
                            </div>
                            <div class="form-field align-items-center">
                                <input id="modalTimerTueBtn" type="checkbox" class="check theme-secondary" />
                                <label for="modalTimerTueBtn" data-phrase="Tue"></label>
                            </div>
                            <div class="form-field align-items-center">
                                <input id="modalTimerWedBtn" type="checkbox" class="check theme-secondary" />
                                <label for="modalTimerWedBtn" data-phrase="Wed"></label>
                            </div>
                            <div class="form-field align-items-center">
                                <input id="modalTimerThuBtn" type="checkbox" class="check theme-secondary" />
                                <label for="modalTimerThuBtn" data-phrase="Thu"></label>
                            </div>
                            <div class="form-field align-items-center">
                                <input id="modalTimerFriBtn" type="checkbox" class="check theme-secondary" />
                                <label for="modalTimerFriBtn" data-phrase="Fri"></label>
                            </div>
                            <div class="form-field align-items-center">
                                <input id="modalTimerSatBtn" type="checkbox" class="check theme-secondary" />
                                <label for="modalTimerSatBtn" data-phrase="Sat"></label>
                            </div>
                            <div class="form-field align-items-center">
                                <input id="modalTimerSunBtn" type="checkbox" class="check theme-secondary" />
                                <label for="modalTimerSunBtn" data-phrase="Sun"></label>
                            </div>
                        </div>
                        <div id="invalidTimerWeekdays" class="invalid-feedback" data-phrase="Minimum one weekday must be selected"></div>
                    </div>
                </div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalTimerIntervalInput" data-phrase="Interval"></label>
                    <div class="sm:col-4">
                        <select id="modalTimerIntervalInput" class="form-control">
                            <option value="-1" data-phrase="One shot and delete"></option>
                            <option value="0" data-phrase="One shot and disable"></option>
                            <option value="-2" data-phrase="Repeat each"></option>
                        </select>
                    </div>
                    <div class="sm:col-4">
                        <div class="input-group d-none" id="modalTimerIntervalRepeatGroup">
                            <input class="form-control" id="modalTimerIntervalRepeatInput" />
                            <select class="form-control" id="modalTimerIntervalRepeatUnit">
                                <option value="1" data-phrase="Seconds"></option>
                                <option value="60" data-phrase="Minutes"></option>
                                <option value="3600" data-phrase="Hours"></option>
                                <option value="86400" data-phrase="Days"></option>
                                <option value="604800" data-phrase="Weeks"></option>
                            </select>
                        </div>
                        <div id="invalidTimerInterval" class="invalid-feedback" data-phrase="Invalid timer interval"></div>
                    </div>
                </div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalTimerActionInput" data-phrase="Action"></label>
                    <div class="sm:col-8">
                        <select id="modalTimerActionInput" class="form-control"></select>
                        <div class="invalid-feedback" data-phrase="No action selected"></div>
                    </div>
                </div>
                <div id="timerActionPlay">
                    <div class="mb-5 row">
                        <label class="sm:col-4 col-form-label" for="modalTimerVolumeInput" data-phrase="Volume"></label>
                        <div class="sm:col-7 mt-3">
                            <div class="form-range theme-primary">
                                <input type="range" min="0" max="100" step="1" class="form-range-input" id="modalTimerVolumeInput" />
                            </div>
                        </div>
                        <div class="sm:col-1 mt-3 ps-0 myMPDtextRight" id="textTimerVolume"></div>
                    </div>
                    <div class="mb-5 row">
                        <label class="sm:col-4 col-form-label" for="modalTimerPresetInput" data-phrase="Load preset"></label>
                        <div class="sm:col-8">
                            <select id="modalTimerPresetInput" class="form-control"></select>
                            <small class="myMPDhelp" data-phrase="helpTimerPreset"></small>
                        </div>
                    </div>
                    <div class="mb-5 row">
                        <label class="sm:col-4 col-form-label" for="modalTimerPlaylistInput" data-phrase="Load playlist"></label>
                        <div class="sm:col-8">
                            <div class="btn-group position-relative d-flex">
                                <input data-is="mympd-select-search" readonly="readonly" id="modalTimerPlaylistInput" class="form-control" />
                            </div>
                            <small class="myMPDhelp" data-phrase="helpTimerPlaylist"></small>
                        </div>
                    </div>
                </div>
                <div id="modalTimerScriptActionGroup">
                    <h5 data-phrase="Script arguments"></h5>
                    <div id="modalTimerScriptActionArguments"></div>
                </div>
            </div>
            <div class="tab-pane active" id="modalTimerListTab">
                <div class="table-responsive overflow-auto">
                    <table class="table table-hover" id="modalTimerList">
                        <thead>
                            <tr>
                                <th data-phrase="Name"></th>
                                <th data-phrase="Enabled"></th>
                                <th data-phrase="Definition"></th>
                                <th data-phrase="Interval"></th>
                                <th data-phrase="Action"></th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody class="myMPDclickable"></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
    <div class="dialog-footer justify-content-between" id="modalTimerListFooter">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        <button data-href='{"cmd":"showEditTimer","options":[0]}' class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="New timer"></button>
    </div>
    <div class="dialog-footer justify-content-between d-none" id="modalTimerEditFooter">
        <div>
            <button data-href='{"cmd":"showListTimer","options":[]}' type="button" class="btn-solid theme-secondary" data-phrase="Cancel"></button>
            <button type="button" class="btn-solid theme-secondary myMPDbtnHelp myMPDicon bi bi-question-lg" data-href='{"cmd": "toggleHelp", "options": []}' data-title-phrase="Show help"></button>
        </div>
        <button data-href='{"cmd":"saveTimer","options":["target"]}' type="button" class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="Save"></button>
    </div>
</dialog>
