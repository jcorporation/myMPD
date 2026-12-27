<dialog class="dialog dialog-lg" id="modalPartitions" tabindex="-1" aria-labelledby="modalPartitionsDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalPartitionsDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-border-all"></span> <span data-phrase="Partitions"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div id="modalPartitionsNewTab" class="tab-pane">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalPartitionsNameInput" data-phrase="Partition name"></label>
                    <div class="sm:col-8">
                        <input id="modalPartitionsNameInput" class="form-control" data-placeholder-phrase="Partition name" />
                        <div class="invalid-feedback" data-phrase="Invalid partition name"></div>
                    </div>
                </div>
            </div>
            <div class="tab-pane active" id="modalPartitionsListTab">
                <div class="table-responsive overflow-auto">
                    <table id="modalPartitionsPartitionsList" class="table table-hover">
                        <thead>
                            <tr>
                                <th data-phrase="Partition"></th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody class="myMPDclickable"></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
    <div class="dialog-footer justify-content-between" id="modalPartitionsListFooter">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        <button data-href='{"cmd":"showNewPartition","options":["",""]}' class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="New partition"></button>
    </div>
    <div class="dialog-footer justify-content-between d-none" id="modalPartitionsNewFooter">
        <button data-href='{"cmd":"showListPartitions","options":[]}' type="button" class="btn-solid theme-secondary" data-phrase="Cancel"></button>
        <button data-href='{"cmd":"savePartition","options":["target"]}' type="button" class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="Save"></button>
    </div>
</dialog>
