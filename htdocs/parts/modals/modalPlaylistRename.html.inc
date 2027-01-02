<dialog class="dialog dialog-lg" id="modalPlaylistRename" tabindex="-1" aria-labelledby="modalPlaylistRenameDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalPlaylistRenameDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-music-note-list"></span> <span data-phrase="Rename playlist"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalPlaylistRenameForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalPlaylistRenamePlistInput" data-phrase="From"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalPlaylistRenamePlistInput" readonly="readonly" />
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalPlaylistRenameNewNameInput" data-phrase="To"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalPlaylistRenameNewNameInput" name="newName" data-validation-path="newName" />
                    <div class="invalid-feedback" data-phrase="Invalid name"></div>
                </div>
            </div>
        </div>
        <div class="dialog-footer justify-content-between">
            <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="submit" class="btn-solid theme-primary" data-phrase="Rename"></button>
        </div>
    </form>
</dialog>
