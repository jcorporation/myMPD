<dialog class="dialog dialog-lg" id="modalPlayback" tabindex="-1" aria-labelledby="modalPlaybackDialogTitle">
    <h2 class="visually-hidden" id="modalPlaybackDialogTitle" data-phrase="Playback"></h2>
    <div class="dialog-header pb-0">
        <ul class="nav nav-tabs border-bottom-0">
            <li class="nav-item">
                <a class="nav-link active" href="#modalPlaybackPlaybackTab" data-bs-toggle="tab" data-height="true" data-phrase="Playback" id="modalPlaybackPlaybackTabTab" aria-controls="modalPlaybackPlaybackTab"></a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="#modalPlaybackJukeboxTab" data-bs-toggle="tab" data-height="true" data-phrase="Jukebox" id="modalPlaybackJukeboxTabTab" aria-controls="modalPlaybackJukeboxTab"></a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="#modalPlaybackPresetsTab" data-bs-toggle="tab" data-height="true" data-phrase="Presets" id="modalPlaybackPresetsTabTab" aria-controls="modalPlaybackPresetsTab"></a>
            </li>
        </ul>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalPlaybackForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div class="tab-content">
                <div class="tab-pane active" id="modalPlaybackPlaybackTab" role="tabpanel" aria-labelledby="modalPlaybackPlaybackTabTab">
                    <div id="modalPlaybackPlaybackFrm1"></div>
                    <div class="mb-5 row">
                        <span id="modalPlaybackConsumeLabel" class="sm:col-4 col-form-label" data-phrase="Consume"></span>
                        <div class="sm:col-8">
                            <div class="btn-group" id="modalPlaybackConsumeGroup" role="group" aria-labelledby="modalPlaybackConsumeLabel">
                                <button data-value="0" class="btn-solid theme-secondary" data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}' type="button" data-phrase="Off"></button>
                                <button
                                    data-value="oneshot"
                                    class="btn-solid theme-secondary myMPDfeatConsumeOneshot"
                                    data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}'
                                    type="button"
                                    data-phrase="Oneshot"
                                ></button>
                                <button data-value="1" class="btn-solid theme-secondary" data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}' type="button" data-phrase="On"></button>
                            </div>
                            <small class="myMPDhelp" data-phrase="helpQueueConsume"></small>
                        </div>
                    </div>
                    <div class="mb-5 row">
                        <span id="modalPlaybackSingleLabel" class="sm:col-4 col-form-label" data-phrase="Single"></span>
                        <div class="sm:col-8">
                            <div class="btn-group" id="modalPlaybackSingleGroup" role="group" aria-labelledby="modalPlaybackSingleLabel">
                                <button data-value="0" class="btn-solid theme-secondary" data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}' type="button" data-phrase="Off"></button>
                                <button
                                    data-value="oneshot"
                                    class="btn-solid theme-secondary"
                                    data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}'
                                    type="button"
                                    data-phrase="Oneshot"
                                ></button>
                                <button data-value="1" class="btn-solid theme-secondary" data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}' type="button" data-phrase="On"></button>
                            </div>
                            <small class="myMPDhelp" data-phrase="helpQueueSingle"></small>
                        </div>
                    </div>
                    <div class="mb-5 row">
                        <span id="modalPlaybackReplaygainLabel" class="sm:col-4 col-form-label" data-phrase="Replaygain"></span>
                        <div class="sm:col-8">
                            <div class="btn-group" id="modalPlaybackReplaygainGroup" role="group" aria-labelledby="modalPlaybackReplaygainLabel">
                                <button data-value="off" class="btn-solid theme-secondary" data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}' type="button" data-phrase="Off"></button>
                                <button data-value="auto" class="btn-solid theme-secondary" data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}' type="button" data-phrase="Auto"></button>
                                <button data-value="track" class="btn-solid theme-secondary" data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}' type="button" data-phrase="Song"></button>
                                <button
                                    data-value="album"
                                    class="btn-solid theme-secondary"
                                    data-href='{"cmd": "toggleBtnGroup", "options": ["target"]}'
                                    type="button"
                                    data-phrase="Album"
                                ></button>
                            </div>
                            <small class="myMPDhelp" data-phrase="helpQueueReplaygain"></small>
                        </div>
                    </div>
                    <div id="modalPlaybackPlaybackFrm2"></div>
                    <div class="mb-5 row">
                        <div class="sm:col-4"></div>
                        <div class="sm:col-8">
                            <a class="myMPDexternal myMPDhighlight bi bi-box-arrow-up-right" target="_blank" href="https://mpd.readthedocs.io/en/latest/user.html#mixramp" data-phrase="Mixramp documentation" rel="noopener noreferrer"></a>
                        </div>
                    </div>
                </div>
                <div class="tab-pane" id="modalPlaybackJukeboxTab" role="tabpanel" aria-labelledby="modalPlaybackJukeboxTabTab">
                    <div id="warnConsume" class="alert theme-warning d-none bi bi-exclamation-triangle" data-phrase="Consume must be enabled"></div>
                    <div class="mb-5 row">
                        <label id="labelJukeboxMode" class="sm:col-4 col-form-label" data-phrase="Jukebox mode" data-bs-toggle="collapse" data-bs-target="#modalPlaybackJukeboxCollapse"></label>
                        <div class="sm:col-8">
                            <div class="btn-group" id="modalPlaybackJukeboxModeGroup">
                                <button
                                    data-collapse="d-none"
                                    data-value="off"
                                    class="btn-solid theme-secondary"
                                    data-href='{"cmd": "toggleBtnGroupCollapse", "options": ["target", "modalPlaybackJukeboxCollapse"]}'
                                    type="button"
                                    data-phrase="Off"
                                ></button>
                                <button
                                    data-collapse="show"
                                    data-value="song"
                                    class="btn-solid theme-secondary"
                                    data-href='{"cmd": "toggleBtnGroupCollapse", "options": ["target", "modalPlaybackJukeboxCollapse"]}'
                                    type="button"
                                    data-phrase="Song"
                                ></button>
                                <button
                                    data-collapse="show"
                                    data-value="album"
                                    class="btn-solid theme-secondary myMPDfeatTags"
                                    data-href='{"cmd": "toggleBtnGroupCollapse", "options": ["target", "modalPlaybackJukeboxCollapse"]}'
                                    type="button"
                                    data-phrase="Album"
                                ></button>
                                <button
                                    data-collapse="d-none"
                                    data-value="script"
                                    class="btn-solid theme-secondary"
                                    data-href='{"cmd": "toggleBtnGroupCollapse", "options": ["target", "modalPlaybackJukeboxCollapse"]}'
                                    type="button"
                                    data-phrase="Script"
                                ></button>
                            </div>
                            <small class="myMPDhelp" data-phrase="helpJukeboxMode"></small>
                            <div id="modalPlaybackConsumeWarn" class="alert theme-warning mt-3 bi bi-exclamation-triangle" data-phrase="Consume must be enabled"></div>
                        </div>
                    </div>
                    <div class="collapse" id="modalPlaybackJukeboxCollapse"></div>
                    <div id="modalPlaybackPlaybackStatisticsWarn" class="alert theme-warning d-none bi bi-exclamation-triangle" data-phrase="Playback statistics are disabled"></div>
                </div>
                <div class="tab-pane" id="modalPlaybackPresetsTab" role="tabpanel" aria-labelledby="modalPlaybackPresetsTabTab">
                    <div class="table-responsive overflow-auto">
                        <table class="table table-hover" id="modalPlaybackPresetsList">
                            <thead>
                                <tr>
                                    <th data-phrase="Preset"></th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody class="myMPDclickable"></tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
        <div class="dialog-footer justify-content-between">
            <div>
                <button type="button" class="btn-solid theme-secondary me-3" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            </div>
            <div class="d-flex">
                <div class="position-relative me-3">
                    <input data-is="mympd-select-new" id="modalPlaybackNameInput" data-placeholder-phrase="Optional preset name" class="form-control me-3" />
                </div>
                <button type="submit" class="btn-solid theme-primary" data-submit-success="close" data-phrase="Save"></button>
            </div>
        </div>
    </form>
</dialog>
