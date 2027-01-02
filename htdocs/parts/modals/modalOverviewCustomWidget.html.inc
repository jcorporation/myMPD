<dialog class="dialog dialog-lg" id="modalOverviewCustomWidget" tabindex="-1" aria-labelledby="modalOverviewCustomWidgetDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalOverviewCustomWidgetDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-house"></span> <span id="modalOverviewCustomWidgetTitle" data-phrase="Edit widget"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalOverviewCustomWidgetForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewCustomWidgetNameInput" data-phrase="Name"></label>
                <div class="sm:col-8">
                    <input id="modalOverviewCustomWidgetNameInput" class="form-control" />
                    <div class="invalid-feedback" data-phrase="Invalid name"></div>
                </div>
            </div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewCustomWidgetSizeInput" data-phrase="Size"></label>
                <div class="sm:col-8">
                    <select id="modalOverviewCustomWidgetSizeInput" class="form-control">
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
            <div id="modalOverviewCustomWidgetRefresh" class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewCustomWidgetRefreshInput" data-phrase="Refresh interval"></label>
                <div class="sm:col-8">
                    <div class="input-group">
                        <input id="modalOverviewCustomWidgetRefreshInput" placeholder="0" class="form-control rounded-end" />
                        <span class="myMPDinputGroupTextNobg" data-phrase="Seconds"></span>
                    </div>
                    <small class="myMPDhelp" data-phrase="helpOverviewCustomWidgetRefresh"></small>
                    <div class="invalid-feedback" data-phrase="Invalid refresh interval"></div>
                </div>
            </div>
            <div id="modalOverviewCustomWidgetRefreshEvent" class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewCustomWidgetRefreshEventInput" data-phrase="Refresh on notification"></label>
                <div class="sm:col-8">
                    <select id="modalOverviewCustomWidgetRefreshEventInput" class="form-control"></select>
                </div>
            </div>
            <div id="modalOverviewCustomWidgetIframe">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalOverviewCustomWidgetUriInput" data-phrase="URI"></label>
                    <div class="sm:col-8">
                        <input id="modalOverviewCustomWidgetUriInput" class="form-control" />
                    </div>
                </div>
            </div>
            <div id="modalOverviewCustomWidgetScript">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalOverviewCustomWidgetScriptInput" data-phrase="Script"></label>
                    <div class="sm:col-8">
                        <select id="modalOverviewCustomWidgetScriptInput" class="form-control"></select>
                    </div>
                </div>
                <div class="mb-5 row">
                    <span id="modalOverviewCustomWidgetArgumentsLabel" class="sm:col-4 col-form-label" data-phrase="Arguments"></span>
                    <div class="sm:col-8" id="modalOverviewCustomWidgetArgumentsInput" role="group" aria-labelledby="modalOverviewCustomWidgetArgumentsLabel"></div>
                </div>
            </div>
        </div>
        <div class="dialog-footer justify-content-between">
            <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="submit" class="btn-solid theme-primary" data-submit-success="close" data-phrase="Save"></button>
        </div>
    </form>
</dialog>
