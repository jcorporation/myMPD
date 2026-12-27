<div class="myMPDappView d-none" id="LibraryDatabaseAlbumDetail">
    <div class="btn-toolbar myMPDcardToolbar">
        <div class="input-group">
            <button class="btn-solid theme-secondary myMPDicon bi bi-view-list" data-title-phrase="Back to album list" data-href='{"cmd": "backToAlbumGrid", "options": []}'></button>
        </div>
        <div class="btn-group">
            <button data-title-phrase="Append to queue" class="btn-solid theme-secondary myMPDicon bi bi-plus-circle" data-href='{"cmd": "currentAlbumAdd", "options": ["appendQueue"]}'></button>
            <button data-title-phrase="Actions" class="btn-solid theme-secondary rounded-end bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3">
                <div class="d-grid gap-3">
                    <button
                        data-phrase="Append to queue"
                        data-href='{"cmd": "currentAlbumAdd", "options": ["appendQueue"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-phrase="Append to queue and play"
                        data-href='{"cmd": "currentAlbumAdd", "options": ["appendPlayQueue"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-phrase="Insert after current playing song"
                        data-href='{"cmd": "currentAlbumAdd", "options": ["insertAfterCurrentQueue"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button data-phrase="Replace queue" data-href='{"cmd": "currentAlbumAdd", "options": ["replaceQueue"]}' type="button" class="btn-solid theme-secondary btn-sm"></button>
                    <button
                        data-phrase="Replace queue and play"
                        data-href='{"cmd": "currentAlbumAdd", "options": ["replacePlayQueue"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-phrase="Add to playlist"
                        data-href='{"cmd": "currentAlbumAdd", "options": ["addPlaylist"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm myMPDfeatPlaylists"
                    ></button>
                    <button
                        data-phrase="Add to homescreen"
                        data-href='{"cmd": "currentAlbumAdd", "options": ["addAlbumToHome"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                </div>
            </div>
        </div>
        <div class="btn-group">
            <button
                data-title-phrase="Select"
                id="LibraryDatabaseAlbumDetailSelectModeBtn"
                data-href='{"cmd": "switchListMode", "options": ["target"]}'
                type="button"
                class="btn-solid theme-secondary myMPDicon rounded-end bi bi-list-check"
            ></button>
            <button data-title-phrase="Action for selection" class="btn-solid theme-secondary d-none bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="LibraryDatabaseAlbumDetailSelectionDropdown">
                <h2 data-phrase="Action for selection" class="menu-header"></h2>
                <div class="d-grid gap-3"></div>
                <hr class="menu-divider"/>
                <small class="mb-0 p-3"></small>
            </div>
        </div>
        <div id="LibraryDatabaseAlbumDetailFeedback" class="btn-group myMPDnotClickable myMPDfeatStickerAdv" data-href='{"cmd": "clickFeedback", "options": ["target"]}'></div>
        <div class="input-group myMPDfeatStickerAdv">
            <button class="btn-solid theme-secondary myMPDicon bi bi-pin-angle" data-title-phrase="Sticker" data-href='{"cmd": "showAlbumSticker", "options": ["event"]}'></button>
        </div>
        <div class="btn-group myMPDfeatTags">
            <button
                data-title-phrase="View settings"
                data-contextmenu="viewSettings"
                data-href='{"cmd": "showContextMenu", "options": ["event"]}'
                class="btn-solid theme-secondary myMPDicon bi bi-gear"
                type="button"
            ></button>
        </div>
    </div>
    <div class="myMPDscrollContainer table-responsive">
        <div class="row me-0">
            <div class="col-12 sm:col-6 xl:col-4 mb-5 myMPDcolCover">
                <div
                    id="viewDatabaseAlbumDetailCover"
                    class="mb-5 myMPDalbumCover myMPDcoverLoading myMPDclickable carousel"
                    data-href='{"cmd": "zoomPicture", "options": ["target"]}'
                ></div>
            </div>
            <div id="viewDatabaseAlbumDetailInfo" class="text-break col-12 sm:col-6 xl:col-8 mb-5">
                <div id="viewDatabaseAlbumDetailInfoTags" class="row"></div>
                <div id="AlbumDetailScriptOutput" class="mt-5"></div>
            </div>
        </div>
        <div id="LibraryDatabaseAlbumDetailContainer">
            <table id="LibraryDatabaseAlbumDetailList" class="table table-hover">
                <thead>
                    <tr></tr>
                </thead>
                <tbody class="myMPDclickable"></tbody>
                <tfoot></tfoot>
            </table>
        </div>
    </div>
</div>
