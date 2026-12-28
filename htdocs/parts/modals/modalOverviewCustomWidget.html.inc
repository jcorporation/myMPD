<dialog class="dialog dialog-lg" id="modalHomeWidget" tabindex="-1" aria-labelledby="modalHomeWidgetDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalHomeWidgetDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-house"></span> <span id="modalHomeWidgetTitle" data-phrase="Edit widget"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalHomeWidgetNameInput" data-phrase="Name"></label>
            <div class="sm:col-8">
                <input id="modalHomeWidgetNameInput" class="form-control" />
                <div class="invalid-feedback" data-phrase="Invalid name"></div>
            </div>
        </div>
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalHomeWidgetSizeInput" data-phrase="Size"></label>
            <div class="sm:col-8">
                <select id="modalHomeWidgetSizeInput" class="form-control">
                    <option value="1x1">1x1</option>
                    <option value="1x2">1x2</option>
                    <option value="1x3">1x3</option>
                    <option value="1x4">1x4</option>
                    <option value="2x1">2x1</option>
                    <option value="2x2">2x2</option>
                    <option value="2x3">2x3</option>
                    <option value="2x4">2x4</option>
                    <option value="3x1">3x1</option>
                    <option value="3x2">3x2</option>
                    <option value="3x3">3x3</option>
                    <option value="3x4">3x4</option>
                    <option value="4x1">4x1</option>
                    <option value="4x2">4x2</option>
                    <option value="4x3">4x3</option>
                    <option value="4x4">4x4</option>
                </select>
            </div>
        </div>
        <div id="modalHomeWidgetRefresh" class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalHomeWidgetRefreshInput" data-phrase="Refresh interval"></label>
            <div class="sm:col-8">
                <div class="input-group">
                    <input id="modalHomeWidgetRefreshInput" placeholder="0" class="form-control rounded-end" />
                    <span class="myMPDinputGroupTextNobg" data-phrase="Seconds"></span>
                </div>
                <small class="myMPDhelp" data-phrase="helpHomeWidgetRefresh"></small>
                <div class="invalid-feedback" data-phrase="Invalid refresh interval"></div>
            </div>
        </div>
        <div id="modalHomeWidgetRefreshEvent" class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalHomeWidgetRefreshEventInput" data-phrase="Refresh on notification"></label>
            <div class="sm:col-8">
                <select id="modalHomeWidgetRefreshEventInput" class="form-control"></select>
            </div>
        </div>
        <div id="modalHomeWidgetIframe">
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalHomeWidgetUriInput" data-phrase="URI"></label>
                <div class="sm:col-8">
                    <input id="modalHomeWidgetUriInput" class="form-control" />
                </div>
            </div>
        </div>
        <div id="modalHomeWidgetScript">
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalHomeWidgetScriptInput" data-phrase="Script"></label>
                <div class="sm:col-8">
                    <select id="modalHomeWidgetScriptInput" class="form-control"></select>
                </div>
            </div>
            <div class="mb-5 row">
                <span id="modalHomeWidgetArgumentsLabel" class="sm:col-4 col-form-label" data-phrase="Arguments"></span>
                <div class="sm:col-8" id="modalHomeWidgetArgumentsInput" role="group" aria-labelledby="modalHomeWidgetArgumentsLabel"></div>
            </div>
        </div>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
        <button type="button" class="btn-solid theme-primary" data-href='{"cmd":"saveOverviewCustomWidget","options":["target"]}' data-phrase="Save"></button>
    </div>
</dialog>
