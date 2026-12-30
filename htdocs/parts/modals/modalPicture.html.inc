<dialog class="dialog dialog-lg" id="modalPicture" tabindex="-1" aria-labelledby="modalPictureDialogTitle">
    <h2 class="visually-hidden" id="modalPictureDialogTitle" data-phrase="Picture"></h2>
    <div class="dialog-body">
        <div id="modalPictureImg" class="myMPDcoverimageLoading"></div>
    </div>
    <div class="dialog-footer justify-content-between">
        <div class="d-flex gap-2">
            <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        </div>
        <button
            id="modalPictureOpenInNewWindowBtn"
            data-href='{"cmd":"openPictureWindow","options":[]}'
            type="button"
            class="btn-solid theme-primary"
            data-phrase="Open in new window"
        ></button>
    </div>
</dialog>
