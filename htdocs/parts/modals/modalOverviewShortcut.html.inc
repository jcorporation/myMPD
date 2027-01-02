<dialog class="dialog dialog-lg" id="modalOverviewShortcut" tabindex="-1" aria-labelledby="modalOverviewShortcutDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalOverviewShortcutDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-house"></span> <span id="modalOverviewShortcutTitle" data-phrase="Edit icon"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalOverviewShortcutForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewShortcutNameInput" data-phrase="Name"></label>
                <div class="sm:col-8">
                    <input id="modalOverviewShortcutNameInput" class="form-control" />
                    <div class="invalid-feedback" data-phrase="Invalid name"></div>
                </div>
            </div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewShortcutPageInput" data-phrase="View"></label>
                <div class="sm:col-8">
                    <select id="modalOverviewShortcutPageInput" class="form-control"></select>
                </div>
            </div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewShortcutImageInput" data-phrase="Picture"></label>
                <div class="sm:col-8">
                    <div class="btn-group d-flex">
                        <input data-is="mympd-select-search" data-placeholder-phrase="Type or select picture" class="form-control" id="modalOverviewShortcutImageInput" />
                    </div>
                </div>
            </div>
            <div id="divOverviewShortcutIcon" class="d-none">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalOverviewShortcutIconInput" data-phrase="Icon"></label>
                    <div class="sm:col-8">
                        <div class="input-group">
                            <input class="form-control" id="modalOverviewShortcutIconInput" readonly="readonly" />
                            <div class="btn-group">
                                <button id="modalOverviewShortcutIconBtn" type="button" data-bs-toggle="menu" class="rounded-start-0 btn-solid theme-secondary bi bi-chevron-expand"></button>
                                <div class="menu px-3 myMPDdropdownOverviewShortcutIcon">
                                    <div class="row">
                                        <div class="col position-relative">
                                            <input data-is="mympd-input-clear" data-clear-event="keyup" id="modalOverviewShortcutIconSearch" class="form-control" data-placeholder-phrase="Filter" />
                                        </div>
                                        <div class="col">
                                            <select id="modalOverviewShortcutSearchCat" class="form-control" data-title-phrase="Category"></select>
                                        </div>
                                    </div>
                                    <div id="modalOverviewShortcutIconList" class="myMPDoverviewShortcutIconList"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalOverviewShortcutColorInput" data-phrase="Color"></label>
                    <div class="sm:col-8">
                        <input id="modalOverviewShortcutColorInput" class="form-control" type="color" />
                    </div>
                </div>
            </div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewShortcutBgcolorInput" data-phrase="Background color"></label>
                <div class="sm:col-8">
                    <input id="modalOverviewShortcutBgcolorInput" class="form-control" type="color" />
                </div>
            </div>
            <div class="mb-5 row">
                <span class="sm:col-4 col-form-label" data-phrase="Preview"></span>
                <div class="sm:col-8">
                    <div id="modalOverviewShortcutPreview" class="myMPDicon myMPDoverviewShortcutPreview"></div>
                </div>
            </div>
            <hr />
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalOverviewShortcutCmdInput" data-phrase="Action"></label>
                <div class="sm:col-8">
                    <select id="modalOverviewShortcutCmdInput" class="form-control"></select>
                </div>
            </div>
            <div class="mb-5 row">
                <span id="modalOverviewShortcutOptionsLabel" class="sm:col-4 col-form-label" data-phrase="Options"></span>
                <div class="sm:col-8" id="modalOverviewShortcutCmdOptions" role="group" aria-labelledby="modalOverviewShortcutOptionsLabel"></div>
            </div>
        </div>
        <div class="dialog-footer justify-content-between">
            <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="submit" class="btn-solid theme-primary" data-submit-success="close" data-phrase="Save"></button>
        </div>
    </form>
</dialog>
