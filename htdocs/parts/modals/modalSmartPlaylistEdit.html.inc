<dialog class="dialog dialog-lg" id="modalSmartPlaylistEdit" tabindex="-1" aria-labelledby="modalSmartPlaylistEditDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalSmartPlaylistEditDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-music-note-list"></span> <span data-phrase="Save smart playlist"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalSmartPlaylistEditForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalSmartPlaylistEditPlistInput" data-phrase="Name"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalSmartPlaylistEditPlistInput" />
                    <div class="invalid-feedback" data-phrase="Invalid filename"></div>
                </div>
            </div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalSmartPlaylistEditTypeInput" data-phrase="Type"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalSmartPlaylistEditTypeInput" readonly="readonly" />
                    <div class="invalid-feedback" data-phrase="Invalid type"></div>
                </div>
            </div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalSmartPlaylistEditSortInput" data-phrase="Order"></label>
                <div class="sm:col-8">
                    <select id="modalSmartPlaylistEditSortInput" class="form-control"></select>
                </div>
            </div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalSmartPlaylistEditSortdescInput" data-phrase="Descending"></label>
                <div class="sm:col-8">
                    <input class="check theme-secondary" type="checkbox" id="modalSmartPlaylistEditSortdescInput" />
                </div>
            </div>
            <div class="mb-5 row">
                <label class="sm:col-4 col-form-label" for="modalSmartPlaylistEditMaxentriesInput" data-phrase="Max. songs"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalSmartPlaylistEditMaxentriesInput" />
                    <div class="invalid-feedback" data-phrase="Must be a number"></div>
                </div>
            </div>
            <hr />
            <div class="d-none" id="modalSmartPlaylistEditTypeSearch">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalSmartPlaylistEditExpressionInput" data-phrase="Expression"></label>
                    <div class="sm:col-8">
                        <input class="form-control" id="modalSmartPlaylistEditExpressionInput" />
                    </div>
                </div>
            </div>
            <div class="d-none" id="modalSmartPlaylistEditTypeSticker">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalSmartPlaylistEditStickerInput" data-phrase="Sticker"></label>
                    <div class="sm:col-8">
                        <select id="modalSmartPlaylistEditStickerInput" class="form-control"></select>
                    </div>
                </div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalSmartPlaylistEditOpInput" data-phrase="Operator"></label>
                    <div class="sm:col-8">
                        <select id="modalSmartPlaylistEditOpInput" class="form-control">
                            <option value="=" data-phrase="equal"></option>
                            <option value="contains" data-phrase="contains" class="myMPDfeatStickerAdv"></option>
                            <option value="starts_with" data-phrase="starts_with" class="myMPDfeatStickerAdv"></option>
                            <option value="&gt;" data-phrase="greater"></option>
                            <option value="&lt;" data-phrase="lesser"></option>
                            <option value="eq" data-phrase="equal (numeric)" class="myMPDfeatStickerAdv"></option>
                            <option value="gt" data-phrase="greater (numeric)" class="myMPDfeatStickerAdv"></option>
                            <option value="lt" data-phrase="lesser (numeric)" class="myMPDfeatStickerAdv"></option>
                        </select>
                    </div>
                </div>
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalSmartPlaylistEditValueInput" data-phrase="Value"></label>
                    <div class="sm:col-8">
                        <input class="form-control" id="modalSmartPlaylistEditValueInput" />
                        <div class="invalid-feedback" data-phrase="Invalid value"></div>
                    </div>
                </div>
            </div>
            <div class="d-none" id="modalSmartPlaylistEditTypeNewest">
                <div class="mb-5 row">
                    <label class="sm:col-4 col-form-label" for="modalSmartPlaylistEditTimerangeInput" data-phrase="Timerange (days)"></label>
                    <div class="sm:col-8">
                        <input class="form-control" id="modalSmartPlaylistEditTimerangeInput" />
                        <div class="invalid-feedback" data-phrase="Must be a number"></div>
                    </div>
                </div>
            </div>
        </div>
        <div class="dialog-footer justify-content-between">
            <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="submit" class="btn-solid theme-primary" data-phrase="Save"></button>
        </div>
    </form>
</dialog>
