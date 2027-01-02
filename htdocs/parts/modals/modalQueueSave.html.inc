<dialog class="dialog dialog-lg" id="modalQueueSave" tabindex="-1" aria-labelledby="modalQueueSaveDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalQueueSaveDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-floppy"></span> <span data-phrase="Save queue"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <div class="dialog-body">
        <form id="modalQueueSaveForm" novalidate="novalidate" data-submit-success="close">
            <div class="row mb-5 myMPDfeatAdvqueue">
                <span id="modalQueueSaveModeLabel" class="sm:col-4 col-form-label" data-phrase="Save mode"></span>
                <div class="sm:col-8">
                    <div class="btn-group" id="modalQueueSaveModeInput" role="group" aria-labelledby="modalQueueSaveModeLabel">
                        <button
                            data-value="create"
                            class="btn-solid theme-secondary"
                            data-href='{"cmd": "toggleSaveQueueMode", "options": ["target"]}'
                            type="button"
                            data-phrase="Create new"
                        ></button>
                        <button data-value="append" class="btn-solid theme-secondary" data-href='{"cmd": "toggleSaveQueueMode", "options": ["target"]}' type="button" data-phrase="Append"></button>
                        <button
                            data-value="replace"
                            class="btn-solid theme-secondary"
                            data-href='{"cmd": "toggleSaveQueueMode", "options": ["target"]}'
                            type="button"
                            data-phrase="Replace"
                        ></button>
                    </div>
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalQueueSavePlistInput" data-phrase="Playlist"></label>
                <div class="sm:col-8 position-relative">
                    <input data-is="mympd-select-search" id="modalQueueSavePlistInput" data-validation-path="plist" data-placeholder-phrase="Choose a playlist" class="form-control" />
                    <div class="invalid-feedback" data-phrase="Invalid name"></div>
                </div>
            </div>
        </form>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
        <button type="submit" form="modalQueueSaveForm" class="btn-solid theme-primary" data-phrase="Save queue"></button>
    </div>
</dialog>
