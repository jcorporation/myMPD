<dialog class="dialog dialog-lg" id="modalSetSongPos" tabindex="-1" aria-labelledby="modalSetSongPosDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalSetSongPosDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-arrow-right"></span> <span data-phrase="Move song"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalSetSongPosForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalSetSongPosToInput" data-phrase="Position"></label>
                <div class="sm:col-8">
                    <input id="modalSetSongPosToInput" class="form-control" data-validation-path="to" />
                </div>
            </div>
        </div>
        <div class="dialog-footer justify-content-between">
            <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="submit" class="btn-solid theme-primary" data-phrase="Move"></button>
        </div>
    </form>
</dialog>
