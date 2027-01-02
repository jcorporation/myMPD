<dialog class="dialog dialog-lg" id="modalRadioFavoriteEdit" tabindex="-1" aria-labelledby="modalRadioFavoriteEditDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalRadioFavoriteEditDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-heart-fill"></span> <span data-phrase="Edit webradio favorite"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <form id="modalRadioFavoriteEditForm" novalidate="novalidate" data-submit-success="close">
        <div class="dialog-body">
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditNameInput" data-phrase="Name"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalRadioFavoriteEditNameInput" />
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditStreamUriInput" data-phrase="Uri"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalRadioFavoriteEditStreamUriInput" />
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditGenresInput" data-phrase="Genre"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalRadioFavoriteEditGenresInput" />
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditHomepageInput" data-phrase="Homepage"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalRadioFavoriteEditHomepageInput" />
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditCountryInput" data-phrase="Country"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalRadioFavoriteEditCountryInput" />
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditRegionInput" data-phrase="Region"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalRadioFavoriteEditRegionInput" />
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditLanguagesInput" data-phrase="Language"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalRadioFavoriteEditLanguagesInput" />
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditImageInput" data-phrase="Picture"></label>
                <div class="sm:col-8">
                    <div class="btn-group d-flex">
                        <input data-is="mympd-select-search" data-placeholder-phrase="Type or select picture" class="form-control" id="modalRadioFavoriteEditImageInput" />
                    </div>
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditCodecInput" data-phrase="Codec"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalRadioFavoriteEditCodecInput" />
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditBitrateInput" data-phrase="Bitrate"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalRadioFavoriteEditBitrateInput" />
                </div>
            </div>
            <div class="row mb-5">
                <label class="sm:col-4 col-form-label" for="modalRadioFavoriteEditDescriptionInput" data-phrase="Description"></label>
                <div class="sm:col-8">
                    <input class="form-control" id="modalRadioFavoriteEditDescriptionInput" />
                </div>
            </div>
            <div class="row mb-5">
                <span id="modalRadioFavoriteEditWebradioDbLabel" class="sm:col-4 col-form-label" data-phrase="WebradioDB"></span>
                <div class="sm:col-8" role="group" aria-labelledby="modalRadioFavoriteEditWebradioDbLabel">
                    <p id="webradiodbCheckState"></p>
                    <button
                        id="modalRadioFavoriteEditAddToWebradiodbBtn"
                        type="button"
                        class="btn-solid theme-primary me-3 d-none myMPDfeatWebradioDB"
                        data-href='{"cmd": "addToWebradioDb", "options": []}'
                        data-phrase="Add to WebradioDB"
                    ></button>
                    <button
                        id="modalRadioFavoriteEditCheckWebradiodbBtn"
                        type="button"
                        class="btn-solid theme-primary me-3 d-none myMPDfeatWebradioDB"
                        data-href='{"cmd": "checkWebradioDb", "options": []}'
                        data-phrase="Check WebradioDB"
                    ></button>
                    <button
                        id="modalRadioFavoriteEditUpdateFromWebradiodbBtn"
                        type="button"
                        class="btn-solid theme-primary me-3 d-none myMPDfeatWebradioDB"
                        data-href='{"cmd": "updateFromWebradioDb", "options": []}'
                        data-phrase="Update from WebradioDB"
                    ></button>
                    <button
                        id="modalRadioFavoriteEditUpdateWebradiodbBtn"
                        type="button"
                        class="btn-solid theme-primary me-3 d-none myMPDfeatWebradioDB"
                        data-href='{"cmd": "updateWebradioDb", "options": []}'
                        data-phrase="Update WebradioDB"
                    ></button>
                </div>
            </div>
        </div>
        <div class="dialog-footer justify-content-between">
            <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Cancel"></button>
            <button type="submit" class="btn-solid theme-primary" data-phrase="Save"></button>
        </div>
    </form>
</dialog>
