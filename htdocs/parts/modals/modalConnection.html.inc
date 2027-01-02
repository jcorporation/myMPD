<dialog class="dialog dialog-lg" id="modalConnection" tabindex="-1" aria-labelledby="modalConnectionDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalConnectionDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-music-player"></span> <span data-phrase="MPD connection"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalConnectionForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div id="modalConnectionFrm"></div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalConnectionMusicDirectorySelect" data-phrase="Music directory"></label>
                <div class="sm:col-8">
                    <select id="modalConnectionMusicDirectorySelect" class="form-control myMPDalwaysEnabled">
                        <option value="auto" data-phrase="Autodetect"></option>
                        <option value="none" data-phrase="None"></option>
                        <option value="custom" data-phrase="Specify"></option>
                    </select>
                    <input id="modalConnectionMusicDirectoryInput" class="form-control mt-3 myMPDalwaysEnabled" />
                    <div class="invalid-feedback" data-phrase="Invalid music directory"></div>
                    <small class="myMPDhelp" data-phrase="helpConnectionMusicDirectory"></small>
                </div>
            </div>
            <div id="modalConnectionMusicDirectoryWarn" class="alert theme-warning d-none mb-3 bi bi-exclamation-triangle" data-phrase="Music directory not found"></div>
            <div class="mb-5 row">
                <div class="sm:col-4"></div>
                <div class="sm:col-8">
                    <button type="button"
                        data-href='{"cmd": "toggleBtn", "options": ["target"]}'
                        data-bs-toggle="collapse"
                        data-bs-target="#modalConnectionAdvCollapse"
                        class="btn-solid theme-secondary myMPDalwaysEnabled"
                        data-phrase="Advanced"
                    ></button>
                </div>
            </div>
            <div id="modalConnectionAdvCollapse" class="collapse">
                <div id="modalConnectionAdvFrm1"></div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalConnectionPlaylistDirectorySelect" data-phrase="Playlist directory"></label>
                    <div class="sm:col-8">
                        <select id="modalConnectionPlaylistDirectorySelect" class="form-control myMPDalwaysEnabled">
                            <option value="auto" data-phrase="Autodetect" class="myMPDfeatPlaylistDirAuto"></option>
                            <option value="none" data-phrase="None"></option>
                            <option value="custom" data-phrase="Specify"></option>
                        </select>
                        <input id="modalConnectionPlaylistDirectoryInput" class="form-control mt-3 myMPDalwaysEnabled" />
                        <div class="invalid-feedback" data-phrase="Invalid playlist directory"></div>
                        <small class="myMPDhelp" data-phrase="helpConnectionPlaylistDirectory"></small>
                    </div>
                </div>
                <div id="modalConnectionPlaylistDirectoryWarn" class="alert theme-warning d-none bi bi-exclamation-triangle" data-phrase="Playlist directory not found"></div>
                <div id="modalConnectionAdvFrm2"></div>
            </div>
            <hr class="myMPDfeatStickersEnabled" />
            <div class="mb-5 row myMPDfeatStickersEnabled">
                <div class="sm:col-4" data-phrase="Use different MPD host for sticker database"></div>
                <div class="sm:col-8">
                    <input
                        id="modalConnectionStickerdbToggleBtn"
                        data-bs-toggle="collapse"
                        data-bs-target="#modalConnectionStickerdbCollapse"
                        type="checkbox"
                        class="check theme-secondary myMPDalwaysEnabled"
                    />
                </div>
            </div>
            <div id="modalConnectionStickerdbCollapse" class="collapse myMPDfeatStickersEnabled">
                <div id="modalConnectionStickerdbFrm"></div>
            </div>
        </div>
        <div class="dialog-footer justify-content-between">
            <div>
                <button type="button" class="btn-solid theme-secondary me-3 myMPDalwaysEnabled" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            </div>
            <button type="submit" class="btn-solid theme-primary myMPDalwaysEnabled myMPDprotected bi bi-lock" data-submit-success="close" data-phrase="Save"></button>
        </div>
    </form>
</dialog>
