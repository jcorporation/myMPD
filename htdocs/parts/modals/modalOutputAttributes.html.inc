<dialog class="dialog dialog-lg" id="modalOutputAttributes" tabindex="-1" aria-labelledby="modalOutputAttributesDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalOutputAttributesDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-volume-up"></span> <span data-phrase="Output attributes"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalOutputAttributesForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div class="table-responsive overflow-auto">
                <table id="modalOutputAttributesList" class="table">
                    <thead>
                        <tr>
                            <th data-phrase="Attribute"></th>
                            <th data-phrase="Value"></th>
                        </tr>
                    </thead>
                    <tbody></tbody>
                </table>
            </div>
        </div>
    </form>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
        <button
            id="modalOutputAttributesSaveBtn"
            form="modalOutputAttributesForm"
            type="submit"
            class="btn-solid theme-primary myMPDprotected bi bi-lock"
            data-phrase="Set"
        ></button>
    </div>
</dialog>
