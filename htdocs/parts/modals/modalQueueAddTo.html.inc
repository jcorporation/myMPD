<dialog class="dialog dialog-lg" id="modalQueueAddTo" tabindex="-1" aria-labelledby="modalQueueAddToDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalQueueAddToDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-plus-circle"></span> <span data-phrase="Add to queue"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalQueueAddToForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalQueueAddToModeInput" data-phrase="Add random"></label>
                <div class="sm:col-8">
                    <select id="modalQueueAddToModeInput" class="form-control">
                        <option value="1" data-phrase="Song"></option>
                        <option value="2" data-phrase="Album"></option>
                    </select>
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalQueueAddToPlaylistInput" data-phrase="From"></label>
                <div class="sm:col-8">
                    <div class="btn-group position-relative d-flex">
                        <input data-is="mympd-select-search" id="modalQueueAddToPlaylistInput" data-validation-path="plist" readonly="readonly" class="form-control" data-placeholder-phrase="Select a playlist" />
                    </div>
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalQueueAddToQuantityInput" data-phrase="Quantity"></label>
                <div class="sm:col-8">
                    <input id="modalQueueAddToQuantityInput" class="form-control" data-validation-path="quantity" value="1" />
                    <div class="invalid-feedback" data-phrase="Must be a number and greater than zero"></div>
                </div>
            </div>
        </div>
        <div class="dialog-footer justify-content-between">
            <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="submit" class="btn-solid theme-primary" data-phrase="Add"></button>
        </div>
    </form>
</dialog>
