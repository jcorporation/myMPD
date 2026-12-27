<dialog class="dialog dialog-lg" id="modalQueueSetSongPriority" tabindex="-1" aria-labelledby="modalQueueSetSongPriorityDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalQueueSetSongPriorityDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-exclamation-lg"></span> <span data-phrase="Set priority"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalQueueSetSongPriorityPriorityInput" data-phrase="Priority"></label>
            <div class="sm:col-8">
                <input id="modalQueueSetSongPriorityPriorityInput" class="form-control" />
                <div class="invalid-feedback" data-phrase="Priority must be in range 0 - 255"></div>
                <small class="myMPDhelp" data-phrase="helpSetSongPriority"></small>
            </div>
        </div>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
        <button data-href='{"cmd":"setSongPriority","options":["target"]}' type="button" class="btn-solid theme-primary" data-phrase="Set"></button>
    </div>
</dialog>
