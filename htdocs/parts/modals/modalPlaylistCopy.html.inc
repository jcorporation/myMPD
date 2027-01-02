<dialog class="dialog dialog-lg" id="modalPlaylistCopy" tabindex="-1" aria-labelledby="modalPlaylistCopyDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalPlaylistCopyDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-music-note-list"></span> <span data-phrase="Copy playlist"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <div class="dialog-body">
        <div class="row mb-5">
            <label class="sm:col-4 col-form-label" for="modalPlaylistCopySrcPlists" data-phrase="Playlists to copy"></label>
            <div class="sm:col-8">
                <div class="btn-group d-flex">
                    <textarea id="modalPlaylistCopySrcPlists" class="form-control" readonly="readonly"></textarea>
                </div>
            </div>
        </div>
        <form id="modalPlaylistCopyForm" novalidate="novalidate" data-submit-success="close">
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalPlaylistCopyDstPlistInput" data-phrase="Destination playlist"></label>
                <div class="sm:col-8 position-relative">
                    <div class="btn-group d-flex">
                        <input data-is="mympd-select-search" id="modalPlaylistCopyDstPlistInput" data-validation-path="dstPlist" data-placeholder-phrase="Choose a playlist or enter a new playlist name" class="form-control" />
                    </div>
                    <div class="invalid-feedback" data-phrase="Choose a playlist or enter a new playlist name"></div>
                </div>
            </div>
            <div class="row mb-5" id="modalPlaylistCopyMode">
                <span id="modalPlaylistCopyInsertModeLabel" class="sm:col-4 col-form-label" data-phrase="Insert mode"></span>
                <div class="sm:col-8" role="radiogroup" aria-labelledby="modalPlaylistCopyInsertModeLabel">
                    <div class="form-field align-items-center mb-1">
                        <input class="check" type="radio" name="modalPlaylistCopyMode" value="0" id="modalPlaylistCopyModeAppend" checked="checked" />
                        <label class="" for="modalPlaylistCopyModeAppend" data-phrase="Append"></label>
                    </div>
                    <div class="form-field align-items-center mb-1">
                        <input class="check" type="radio" name="modalPlaylistCopyMode" value="1" id="modalPlaylistCopyModeInsertFirst" />
                        <label class="" for="modalPlaylistCopyModeInsertFirst" data-phrase="Insert at start of playlist"></label>
                    </div>
                    <div class="form-field align-items-center">
                        <input class="check" type="radio" name="modalPlaylistCopyMode" value="2" id="modalPlaylistCopyModeReplace" />
                        <label class="" for="modalPlaylistCopyModeReplace" data-phrase="Replace"></label>
                    </div>
                </div>
            </div>
        </form>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
        <button type="submit" form="modalPlaylistCopyForm" class="btn-solid theme-primary" data-phrase="Copy"></button>
    </div>
</dialog>
