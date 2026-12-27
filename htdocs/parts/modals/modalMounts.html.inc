<dialog class="dialog dialog-lg" id="modalMounts" tabindex="-1" aria-labelledby="modalMountsDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalMountsDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-hdd-network"></span><span data-phrase="Mounts"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div id="modalMountsEditTab" class="tab-pane">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalMountsMountPointInput" data-phrase="Mount point"></label>
                    <div class="sm:col-8">
                        <input id="modalMountsMountPointInput" class="form-control" />
                        <div class="invalid-feedback" data-phrase="Invalid mount point"></div>
                        <small class="myMPDhelp" data-phrase="helpMountsMountPoint"></small>
                    </div>
                </div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalMountsMountUrlInput" data-phrase="Backend uri"></label>
                    <div class="sm:col-8">
                        <div class="input-group">
                            <input id="modalMountsMountUrlInput" class="form-control" />
                            <div class="btn-group">
                                <button
                                    data-title-phrase="Show neighbors"
                                    id="modalMountsNeighborsBtn"
                                    class="btn-solid theme-secondary rounded-start-0 rounded-end bi bi-chevron-expand"
                                    type="button"
                                    data-bs-toggle="menu"
                                ></button>
                                <div class="menu border-0 p-0">
                                    <h2 class="menu-header" data-phrase="Neighbors"></h2>
                                    <div id="modalMountsNeighborsList" class="list-group myMPDlistGroupScroll"></div>
                                </div>
                            </div>
                            <div class="invalid-feedback" data-phrase="Invalid backend uri"></div>
                        </div>
                        <small class="myMPDhelp" data-phrase="helpMountsUrl"></small>
                    </div>
                </div>
            </div>
            <div class="tab-pane active" id="modalMountsListTab">
                <div class="table-responsive overflow-auto">
                    <table class="table table-hover" id="modalMountsList">
                        <thead>
                            <tr>
                                <th data-phrase="Mount point"></th>
                                <th data-phrase="Backend uri"></th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody class="myMPDclickable"></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
    <div class="dialog-footer justify-content-between" id="modalMountsListFooter">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        <button data-href='{"cmd":"showEditMount","options":["",""]}' class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="New mount"></button>
    </div>
    <div class="dialog-footer justify-content-between d-none" id="modalMountsEditFooter">
        <div>
            <button data-href='{"cmd":"showListMounts","options":[]}' type="button" class="btn-solid theme-secondary" data-phrase="Cancel"></button>
            <button type="button" class="btn-solid theme-secondary myMPDbtnHelp myMPDicon bi bi-question-lg" data-href='{"cmd": "toggleHelp", "options": []}' data-title-phrase="Show help"></button>
        </div>
        <button data-href='{"cmd":"mountMount","options":["target"]}' type="button" class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="Save"></button>
    </div>
</dialog>
