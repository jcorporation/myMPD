<dialog class="dialog dialog-lg" id="modalEnterPin" tabindex="-1" aria-labelledby="modalEnterPinDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalEnterPinDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-key"></span> <span data-phrase="Enter pin"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalEnterPinPinInput" data-phrase="Pin"></label>
            <div class="sm:col-8">
                <input id="modalEnterPinPinInput" class="form-control" type="password" autocomplete="off" />
            </div>
        </div>
        <div id="modalEnterPinMessage" class="alert theme-danger p-3 d-none bi bi-exclamation-circle"></div>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
        <button id="modalEnterPinEnterBtn" type="button" class="btn-solid theme-primary" data-phrase="Enter"></button>
    </div>
</dialog>
