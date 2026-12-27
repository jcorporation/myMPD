<dialog class="dialog dialog-lg" id="modalPlaylistMoveTo" tabindex="-1" aria-labelledby="modalPlaylistMoveToDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalPlaylistMoveToDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-music-note-list"></span> <span data-phrase="Move to playlist"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="row mb-5">
            <label class="sm:col-4 col-form-label" for="modalPlaylistMoveToPositions" data-phrase="Positions to move"></label>
            <div class="sm:col-8">
                <div class="btn-group d-flex">
                    <textarea id="modalPlaylistMoveToPositions" class="form-control" readonly="readonly"></textarea>
                </div>
            </div>
        </div>
        <div class="row mb-5">
            <label class="sm:col-4 col-form-label" for="modalPlaylistMoveToDstPlistInput" data-phrase="Playlist"></label>
            <div class="sm:col-8 position-relative">
                <div class="btn-group d-flex">
                    <input data-is="mympd-select-search" id="modalPlaylistMoveToDstPlistInput" data-placeholder-phrase="Choose a playlist or enter a new playlist name" class="form-control" />
                </div>
                <div class="invalid-feedback" data-phrase="Choose a playlist or enter a new playlist name"></div>
            </div>
        </div>
        <div class="row mb-5" id="modalPlaylistMoveToPos">
            <span id="modalPlaylistMoveToInsertModeLabel" class="sm:col-4 col-form-label" data-phrase="Insert mode"></span>
            <div class="sm:col-8" role="radiogroup" aria-labelledby="modalPlaylistMoveToInsertModeLabel">
                <div class="form-field align-items-center mb-1">
                    <input class="check" type="radio" name="modalPlaylistMoveToPos" value="0" id="modalPlaylistMoveToPosAppend" checked="checked" />
                    <label class="" for="modalPlaylistMoveToPosAppend" data-phrase="Append"></label>
                </div>
                <div class="form-field align-items-center">
                    <input class="check" type="radio" name="modalPlaylistMoveToPos" value="1" id="modalPlaylistMoveToPosInsertFirst" />
                    <label class="" for="modalPlaylistMoveToPosInsertFirst" data-phrase="Insert at start of playlist"></label>
                </div>
            </div>
        </div>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
        <button type="button" class="btn-solid theme-primary" data-href='{"cmd": "moveToPlaylist", "options": ["target"]}' data-phrase="Move"></button>
    </div>
</dialog>
