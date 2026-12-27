<dialog class="dialog dialog-lg" id="modalWebradiodbDetail" tabindex="-1" aria-labelledby="modalWebradiodbDetailDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalWebradiodbDetailDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-broadcast"></span> <span data-phrase="Webradio details"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <h1 class="text-break mb-7" id="modalWebradiodbDetailTitle"></h1>
        <div class="row">
            <div class="col-12 md:col-4 mb-5">
                <div class="myMPDalbumCover myMPDcoverLoading" id="modalWebradiodbDetailImage"></div>
            </div>
            <div class="col-12 md:col-8 table-responsive">
                <table id="modalWebradiodbDetailList" class="table">
                    <tbody></tbody>
                </table>
            </div>
        </div>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        <button
            type="button"
            class="btn-solid theme-primary"
            id="modalWebradiodbDetailAddToFavoriteBtn"
            data-href='{"cmd": "showAddToWebradioFavorites", "options": ["event"]}'
            data-phrase="Add to favorites"
        ></button>
    </div>
</dialog>
