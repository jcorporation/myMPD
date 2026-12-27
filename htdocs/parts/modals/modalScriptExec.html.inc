<dialog class="dialog dialog-lg dialog-scrollable" id="modalScriptExec" tabindex="-1" aria-labelledby="modalScriptExecDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalScriptExecDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-code-slash"></span><span data-phrase="Execute script" id="modalScriptExecTitle"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalScriptExecScriptnameInput" data-phrase="Script"></label>
            <div class="sm:col-8">
                <input id="modalScriptExecScriptnameInput" class="form-control" readonly="readonly" />
            </div>
        </div>
        <hr />
        <div id="modalScriptExecArgumentsList"></div>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
        <button type="button" class="btn-solid theme-primary" data-href='{"cmd": "execScriptArgs", "options": ["target"]}' data-phrase="Execute"></button>
    </div>
</dialog>
