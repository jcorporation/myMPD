<template id="templateEnterPinDialog">
    <dialog class="dialog dialog-lg" role="dialog" tabindex="-1">
        <div class="dialog-header">
            <h5 class="dialog-title"><span class="myMPDicon myMPDtitleIcon bi bi-key" aria-hidden="true"></span> <span data-phrase="Enter pin"></span></h5>
            <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
        </div>
        <div class="dialog-body">
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" data-phrase="Pin"></label>
                <div class="sm:col-8">
                    <input data-pin-role="input" class="form-control border-secondary" type="password" autocomplete="off" />
                </div>
            </div>
            <div data-pin-role="message" class="alert theme-danger p-3 d-none bi bi-exclamation-circle"></div>
        </div>
        <div class="dialog-footer justify-content-between">
            <button type="button" data-pin-role="cancel" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="button" data-pin-role="enter" class="btn-solid theme-primary bi bi-check-circle" data-phrase="Enter"></button>
        </div>
    </dialog>
</template>
