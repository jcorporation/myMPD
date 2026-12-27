<dialog class="dialog dialog-lg" id="modalSticker" tabindex="-1" aria-labelledby="modalStickerDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalStickerDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-pin-angle"></span> <span data-phrase="Sticker"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div id="modalStickerEditTab" class="tab-pane">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalStickerNameInput" data-phrase="Name"></label>
                    <div class="sm:col-8 position-relative">
                        <div class="btn-group d-flex">
                            <input data-is="mympd-select-search" id="modalStickerNameInput" data-placeholder-phrase="Choose or enter a new sticker name" class="form-control" />
                        </div>
                        <div class="invalid-feedback" data-phrase="Choose or enter a new sticker name"></div>
                    </div>
                </div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalStickerValueInput" data-phrase="Value"></label>
                    <div class="sm:col-8">
                        <input id="modalStickerValueInput" class="form-control" />
                        <div class="invalid-feedback" data-phrase="Invalid sticker value"></div>
                    </div>
                </div>
            </div>
            <div class="tab-pane active" id="modalStickerListTab">
                <div class="table-responsive overflow-auto">
                    <table id="modalStickerList" class="table table-hover">
                        <thead>
                            <tr>
                                <th data-phrase="Name"></th>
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
    <div class="dialog-footer justify-content-between" id="modalStickerListFooter">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        <button data-href='{"cmd":"showEditSticker","options":["", ""]}' class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="New sticker"></button>
    </div>
    <div class="dialog-footer justify-content-between d-none" id="modalStickerEditFooter">
        <button data-href='{"cmd":"showListSticker","options":[]}' type="button" class="btn-solid theme-secondary" data-phrase="Cancel"></button>
        <button data-href='{"cmd":"saveSticker","options":["target"]}' type="button" class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="Save"></button>
    </div>
</dialog>
