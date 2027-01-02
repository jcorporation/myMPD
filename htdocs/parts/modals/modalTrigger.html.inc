<dialog class="dialog dialog-lg" id="modalTrigger" tabindex="-1" aria-labelledby="modalTriggerDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalTriggerDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-lightning-charge"></span> <span data-phrase="Trigger"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div id="modalTriggerEditTab" class="tab-pane">
                <form id="modalTriggerForm" novalidate="novalidate">
                    <div class="mb-5 row">
                        <label class="sm:col-4 col-form-label" for="modalTriggerNameInput" data-phrase="Trigger name"></label>
                        <div class="sm:col-8">
                            <input id="modalTriggerNameInput" class="form-control" />
                            <div class="invalid-feedback" data-phrase="Invalid trigger name"></div>
                        </div>
                    </div>
                    <div class="mb-5 row">
                        <span id="modalTriggerPartitionLabel" class="sm:col-4 col-form-label" data-phrase="Partition"></span>
                        <div class="sm:col-8">
                            <div class="btn-group" id="modalTriggerPartitionInput" role="group" aria-labelledby="modalTriggerPartitionLabel">
                                <button
                                    data-value="this"
                                    class="btn-solid theme-secondary myMPDclickable active"
                                    data-href='{"cmd":"toggleBtnGroup","options":["target"]}'
                                    type="button"
                                    data-phrase="This partition"
                                ></button>
                                <button
                                    data-value="!all!"
                                    class="btn-solid theme-secondary myMPDclickable"
                                    data-href='{"cmd":"toggleBtnGroup","options":["target"]}'
                                    type="button"
                                    data-phrase="All partitions"
                                ></button>
                            </div>
                        </div>
                    </div>
                    <div class="mb-5 row">
                        <label class="sm:col-4 col-form-label" for="modalTriggerEventInput" data-phrase="Event"></label>
                        <div class="sm:col-8">
                            <select class="form-control" id="modalTriggerEventInput"></select>
                        </div>
                    </div>
                    <div class="mb-5 row">
                        <label class="sm:col-4 col-form-label" for="modalTriggerScriptInput" data-phrase="Script"></label>
                        <div class="sm:col-8">
                            <select class="form-control" id="modalTriggerScriptInput"></select>
                            <div class="invalid-feedback" data-phrase="No script selected"></div>
                        </div>
                    </div>
                    <h5 data-phrase="Script arguments"></h5>
                    <div id="modalTriggerScriptArgumentsInput"></div>
                </form>
            </div>
            <div class="tab-pane active" id="modalTriggerListTab">
                <div class="table-responsive overflow-auto">
                    <table id="modalTriggerList" class="table table-hover">
                        <thead>
                            <tr>
                                <th data-phrase="Trigger name"></th>
                                <th data-phrase="Trigger"></th>
                                <th data-phrase="Script"></th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody class="myMPDclickable"></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
    <div class="dialog-footer justify-content-between" id="modalTriggerListFooter">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        <button type="button" data-href='{"cmd":"showEditTrigger","options":[-1]}' class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="New trigger"></button>
    </div>
    <div class="dialog-footer justify-content-between d-none" id="modalTriggerEditFooter">
        <button data-href='{"cmd":"showListTrigger","options":[]}' type="button" class="btn-solid theme-secondary" data-phrase="Cancel"></button>
        <button form="modalTriggerForm" type="submit" class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="Save"></button>
    </div>
</dialog>
