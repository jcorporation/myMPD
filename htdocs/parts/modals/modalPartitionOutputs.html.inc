<dialog class="dialog dialog-lg" id="modalPartitionOutputs" tabindex="-1" aria-labelledby="modalPartitionOutputsDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalPartitionOutputsDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-volume-up"></span> <span data-phrase="Move an output to this partition"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="table-responsive overflow-auto">
            <table id="modalPartitionOutputsList" class="table table-hover">
                <thead>
                    <tr>
                        <th data-phrase="Output"></th>
                    </tr>
                </thead>
                <tbody class="myMPDclickable"></tbody>
            </table>
        </div>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        <button data-href='{"cmd":"moveOutputs","options":[]}' type="button" class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="Move"></button>
    </div>
</dialog>
