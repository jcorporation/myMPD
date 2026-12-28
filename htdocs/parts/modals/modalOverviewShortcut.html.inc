<dialog class="dialog dialog-lg" id="modalHomeIcon" tabindex="-1" aria-labelledby="modalHomeIconDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalHomeIconDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-house"></span> <span id="modalHomeIconTitle" data-phrase="Edit home icon"></span></h5>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalHomeIconNameInput" data-phrase="Name"></label>
            <div class="sm:col-8">
                <input id="modalHomeIconNameInput" class="form-control" />
                <div class="invalid-feedback" data-phrase="Invalid name"></div>
            </div>
        </div>
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalHomeIconPageInput" data-phrase="View"></label>
            <div class="sm:col-8">
                <select id="modalHomeIconPageInput" class="form-control"></select>
            </div>
        </div>
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalHomeIconImageInput" data-phrase="Picture"></label>
            <div class="sm:col-8">
                <div class="btn-group d-flex">
                    <input data-is="mympd-select-search" data-placeholder-phrase="Type or select picture" class="form-control" id="modalHomeIconImageInput" />
                </div>
            </div>
        </div>
        <div id="divHomeIconIcon" class="d-none">
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalHomeIconIconInput" data-phrase="Icon"></label>
                <div class="sm:col-8">
                    <div class="input-group">
                        <input class="form-control" id="modalHomeIconIconInput" readonly="readonly" />
                        <div class="btn-group">
                            <button id="modalHomeIconIconBtn" type="button" data-bs-toggle="menu" class="rounded-start-0 myMPDtextLeft btn-solid theme-secondary bi bi-chevron-expand"></button>
                            <div class="menu px-3 myMPDdropdownHomeIconIcon">
                                <div class="row">
                                    <div class="col position-relative">
                                        <input data-is="mympd-input-clear" data-clear-event="keyup" id="modalHomeIconIconSearch" class="form-control" data-placeholder-phrase="Filter" />
                                    </div>
                                    <div class="col">
                                        <select id="modalHomeIconSearchCat" class="form-control"></select>
                                    </div>
                                </div>
                                <div id="modalHomeIconIconList" class="myMPDhomeIconIconList"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalHomeIconColorInput" data-phrase="Color"></label>
                <div class="sm:col-8">
                    <input id="modalHomeIconColorInput" class="form-control" type="color" />
                </div>
            </div>
        </div>
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalHomeIconBgcolorInput" data-phrase="Background color"></label>
            <div class="sm:col-8">
                <input id="modalHomeIconBgcolorInput" class="form-control" type="color" />
            </div>
        </div>
        <div class="mb-5 row">
            <span class="sm:col-4 col-form-label" data-phrase="Preview"></span>
            <div class="sm:col-8">
                <div id="modalHomeIconPreview" class="myMPDicon myMPDhomeIconPreview"></div>
            </div>
        </div>
        <hr />
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalHomeIconCmdInput" data-phrase="Action"></label>
            <div class="sm:col-8">
                <select id="modalHomeIconCmdInput" class="form-control"></select>
            </div>
        </div>
        <div class="mb-5 row">
            <span id="modalHomeIconOptionsLabel" class="sm:col-4 col-form-label" data-phrase="Options"></span>
            <div class="sm:col-8" id="modalHomeIconCmdOptions" role="group" aria-labelledby="modalHomeIconOptionsLabel"></div>
        </div>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
        <button type="button" class="btn-solid theme-primary" data-href='{"cmd":"saveOverviewShortcut","options":["target"]}' data-phrase="Save"></button>
    </div>
</dialog>
