<dialog class="dialog dialog-sm" id="modalOverviewWidget" tabindex="-1" aria-labelledby="modalOverviewWidgetDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalOverviewWidgetDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-grid-3x3-gap"></span> <span data-phrase="Add widget"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalOverviewWidgetForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewWidgetType" data-phrase="Widget"></label>
                <div class="sm:col-8">
                    <select id="modalOverviewWidgetType" class="form-control" data-validation-path="type"></select>
                </div>
            </div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewWidgetSize" data-phrase="Size"></label>
                <div class="sm:col-8">
                    <select id="modalOverviewWidgetSize" class="form-control" data-validation-path="size">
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
        </div>
        <div class="dialog-footer justify-content-between">
            <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="submit" class="btn-solid theme-primary" data-submit-success="close" data-phrase="Add"></button>
        </div>
    </form>
</dialog>
