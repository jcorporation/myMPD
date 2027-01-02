<dialog class="dialog dialog-lg" id="modalPlaylistAddTo" tabindex="-1" aria-labelledby="modalPlaylistAddToDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalPlaylistAddToDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-plus-circle"></span> <span id="addToPlaylistCaption" data-phrase="Add to playlist"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalPlaylistAddToForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div id="modalPlaylistAddToAddStreamFrm" class="d-none">
                <div class="row mb-5">
                    <label class="sm:col-4 col-form-label" for="modalPlaylistAddToUrisInput" data-phrase="Stream URI"></label>
                    <div class="sm:col-8">
                        <input class="form-control" id="modalPlaylistAddToUrisInput" data-validation-path="uris" data-placeholder-phrase="http://uri.to/stream.mp3" />
                        <div class="invalid-feedback" data-phrase="Invalid URI"></div>
                    </div>
                </div>
                <div class="row mb-5 myMPDfeatPlaylists">
                    <span id="modalPlaylistAddToDestinationLabel" class="sm:col-4 col-form-label" data-phrase="Add to"></span>
                    <div class="sm:col-8">
                        <div class="btn-group d-flex" role="group" aria-labelledby="modalPlaylistAddToDestinationLabel">
                            <button type="button"
                                id="modalPlaylistAddToQueueBtn"
                                class="btn-solid theme-secondary active text-truncate"
                                data-href='{"cmd": "toggleAddToPlaylistFrm", "options":["target"]}'
                                data-phrase="Queue"
                            ></button>
                            <button type="button"
                                id="modalPlaylistAddToPlaylistBtn"
                                class="btn-solid theme-secondary text-truncate"
                                data-href='{"cmd": "toggleAddToPlaylistFrm", "options":["target"]}'
                                data-phrase="Playlist"
                            ></button>
                            <button type="button" class="btn-solid theme-secondary text-truncate" data-href='{"cmd": "addStreamShortcut", "options": []}' data-phrase="Homescreen"></button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="row mb-5" id="modalPlaylistAddToSrcRow">
                <label class="sm:col-4 col-form-label" for="modalPlaylistAddToSrc" data-phrase="Entities to add"></label>
                <div class="sm:col-8">
                    <div class="btn-group d-flex">
                        <textarea id="modalPlaylistAddToSrc" class="form-control" readonly="readonly"></textarea>
                    </div>
                </div>
            </div>
            <div class="d-none" id="modalPlaylistAddToPlaylistFrm">
                <div class="row mb-5">
                    <label class="sm:col-4 col-form-label" for="modalPlaylistAddToPlistInput" data-phrase="Playlist"></label>
                    <div class="sm:col-8 position-relative">
                        <div class="btn-group d-flex">
                            <input data-is="mympd-select-search" id="modalPlaylistAddToPlistInput" data-validation-path="plist" data-placeholder-phrase="Choose a playlist or enter a new playlist name" class="form-control" />
                        </div>
                        <div class="invalid-feedback" data-phrase="Choose a playlist or enter a new playlist name"></div>
                    </div>
                </div>
            </div>
            <div class="row mb-5">
                <span id="modalPlaylistAddToInsertModeLabel" class="sm:col-4 col-form-label" data-phrase="Insert mode"></span>
                <div class="sm:col-8" id="modalPlaylistAddToPos" role="radiogroup" aria-labelledby="modalPlaylistAddToInsertModeLabel">
                    <div class="form-field align-items-center mb-1">
                        <input class="check" type="radio" name="modalPlaylistAddToPos" value="append" id="modalPlaylistAddToPosAppend" />
                        <label class="" for="modalPlaylistAddToPosAppend" data-phrase="Append"></label>
                    </div>
                    <div class="form-field align-items-center mb-1" id="modalPlaylistAddToPosAppendPlayRow">
                        <input class="check" type="radio" name="modalPlaylistAddToPos" value="appendPlay" id="modalPlaylistAddToPosAppendPlay" />
                        <label class="" for="modalPlaylistAddToPosAppendPlay" data-phrase="Append and play"></label>
                    </div>
                    <div class="form-field align-items-center mb-1" id="modalPlaylistAddToPosInsertRow">
                        <input class="check" type="radio" name="modalPlaylistAddToPos" value="insertAfterCurrent" id="modalPlaylistAddToPosInsert" />
                        <label class="" for="modalPlaylistAddToPosInsert" id="modalPlaylistAddToPosInsertLabel" data-phrase="Insert after current playing song"></label>
                    </div>
                    <div class="form-field align-items-center mb-1" id="modalPlaylistAddToPosInsertFirstRow">
                        <input class="check" type="radio" name="modalPlaylistAddToPos" value="insertFirst" id="modalPlaylistAddToPosInsertFirst" />
                        <label class="" for="modalPlaylistAddToPosInsertFirst" id="modalPlaylistAddToPosInsertFirstLabel" data-phrase="Insert at start of playlist"></label>
                    </div>
                    <div class="form-field align-items-center mb-1">
                        <input class="check" type="radio" name="modalPlaylistAddToPos" value="replace" id="modalPlaylistAddToPosReplace" />
                        <label class="" for="modalPlaylistAddToPosReplace" data-phrase="Replace"></label>
                    </div>
                    <div class="form-field align-items-center" id="modalPlaylistAddToPosReplacePlayRow">
                        <input class="check" type="radio" name="modalPlaylistAddToPos" value="replacePlay" id="modalPlaylistAddToPosReplacePlay" />
                        <label class="" for="modalPlaylistAddToPosReplacePlay" data-phrase="Replace and play"></label>
                    </div>
                </div>
            </div>
        </div>
        <div class="dialog-footer justify-content-between">
            <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="submit" class="btn-solid theme-primary" data-phrase="Add"></button>
        </div>
    </form>
</dialog>
