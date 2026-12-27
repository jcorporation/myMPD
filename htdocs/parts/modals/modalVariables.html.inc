<dialog class="dialog dialog-lg" id="modalVariables" tabindex="-1" aria-labelledby="modalVariablesDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalVariablesDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-braces"></span> <span data-phrase="Variables"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div class="tab-pane" id="modalVariablesEditTab">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalVariablesKeyInput" data-phrase="Key"></label>
                    <div class="sm:col-8">
                        <input id="modalVariablesKeyInput" class="form-control" />
                        <div class="invalid-feedback" data-phrase="Invalid key"></div>
                    </div>
                </div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalVariablesValueInput" data-phrase="Value"></label>
                    <div class="sm:col-8">
                        <input id="modalVariablesValueInput" class="form-control" />
                        <div class="invalid-feedback" data-phrase="Invalid value"></div>
                    </div>
                </div>
            </div>
            <div class="tab-pane" id="modalVariablesListTab">
                <div class="table-responsive overflow-auto">
                    <table class="table table-hover" id="modalVariablesList">
                        <thead>
                            <tr>
                                <th data-phrase="Key"></th>
                                <th data-phrase="Value"></th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody class="myMPDclickable"></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
    <div id="modalVariablesListFooter" class="dialog-footer justify-content-between d-none">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        <button data-href='{"cmd":"showVariablesEdit","options":["",""]}' class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="New variable"></button>
    </div>
    <div id="modalVariablesEditFooter" class="dialog-footer justify-content-between d-none">
        <button data-href='{"cmd":"showVariablesList","options":[]}' type="button" class="btn-solid theme-secondary" data-phrase="Cancel"></button>
        <button data-href='{"cmd":"setVariables","options":["",""]}' class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="Save"></button>
    </div>
</dialog>
