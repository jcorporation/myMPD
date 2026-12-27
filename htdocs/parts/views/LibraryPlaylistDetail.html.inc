<div class="myMPDappView d-none" id="LibraryPlaylistDetail">
    <div class="btn-toolbar myMPDcardToolbar">
        <div class="input-group flex-grow-1">
            <div class="btn-group me-3">
                <button
                    data-title-phrase="Playlists"
                    data-href='{"cmd": "appGoto", "options": [{"view": "LibraryPlaylistList"}]}'
                    id="btnLibraryPlaylistAll"
                    type="button"
                    class="btn-solid theme-secondary myMPDicon bi bi-view-list"
                ></button>
            </div>
            <div class="btn-group">
                <button class="btn-solid theme-secondary myMPDicon bi bi-search" data-title-phrase="Advanced search" data-href='{"cmd": "toggleSearchExpr", "options": ["event"]}'></button>
                <button data-title-phrase="Select tag to search" class="btn-solid theme-secondary rounded-end-0 d-none" type="button" data-bs-toggle="menu">
                    <span data-phrase="Any Tag" id="LibraryPlaylistDetailSearchTagsDesc" class="me-3"></span>
                </button>
                <div class="menu p-3" id="LibraryPlaylistDetailSearchTags"></div>
            </div>
            <select class="form-control rounded-0 myMPDnoFlex d-none" id="LibraryPlaylistDetailSearchMatch">
                <option data-phrase="contains" value="contains"></option>
                <option data-phrase="starts_with" value="starts_with"></option>
                <option value="==">==</option>
                <option value="=~" class="myMPDfeatPcre">=~</option>
                <option value="!=">!=</option>
                <option value="!~" class="myMPDfeatPcre">!~</option>
            </select>
            <input data-is="mympd-input-clear" data-clear-event="keydown" data-placeholder-phrase="Search" class="form-control rounded-end" id="LibraryPlaylistDetailSearchStr" />
        </div>
        <div id="LibraryPlaylistDetailContentBtns">
            <div class="btn-group me-2">
                <button
                    data-title-phrase="Validate and deduplicate playlist"
                    class="btn-solid theme-secondary myMPDicon bi bi-clipboard-check"
                    data-href='{"cmd": "currentPlaylistValidateDedup", "options": [true]}'
                ></button>
                <button class="btn-solid theme-secondary bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
                <div class="menu p-3">
                    <div class="d-grid gap-3">
                        <button data-phrase="Validate" data-href='{"cmd": "currentPlaylistValidate", "options": [true]}' type="button" class="btn-solid theme-secondary btn-sm"></button>
                        <button data-phrase="Deduplicate" data-href='{"cmd": "currentPlaylistDedup", "options": [true]}' type="button" class="btn-solid theme-secondary btn-sm"></button>
                    </div>
                </div>
            </div>
            <div class="btn-group me-2">
                <button data-title-phrase="Clear playlist" type="button" class="btn-solid theme-secondary myMPDicon bi bi-eraser" data-href='{"cmd": "showClearPlaylist", "options": []}'></button>
            </div>
            <div class="btn-group me-2">
                <button data-href='{"cmd": "currentPlaylistShuffle", "options": []}' class="btn-solid theme-secondary myMPDicon bi bi-shuffle" type="button" data-title-phrase="Shuffle playlist"></button>
            </div>
            <div class="btn-group">
                <button data-title-phrase="Sort playlist" class="btn-solid theme-secondary myMPDicon bi bi-arrow-down-up" type="button" data-bs-toggle="menu"></button>
                <div class="menu p-3">
                    <h2 class="menu-header" data-phrase="Sort playlist"></h2>
                    <div id="LibraryPlaylistDetailSortTagsDropdown"></div>
                    <hr class="menu-divider"/>
                    <form>
                        <div class="form-field d-flex align-items-center">
                            <input class="check theme-secondary" type="checkbox" id="LibraryPlaylistDetailSortDesc" /> <label class="" for="LibraryPlaylistDetailSortDesc" data-phrase="Descending"></label>
                        </div>
                    </form>
                </div>
            </div>
        </div>
        <div class="d-none" id="LibraryPlaylistDetailSmartPlaylistContentBtns">
            <div class="btn-group me-2">
                <button data-title-phrase="Edit smart playlist" type="button" class="btn-solid theme-secondary myMPDicon bi bi-pencil" data-href='{"cmd": "editSmartPlaylistClick", "options": []}'></button>
            </div>
            <div class="btn-group">
                <button data-title-phrase="Update smart playlist" type="button" class="btn-solid theme-secondary myMPDicon bi bi-arrow-clockwise" data-href='{"cmd": "updateSmartPlaylistClick", "options": []}'></button>
            </div>
        </div>
        <div class="btn-group">
            <button data-title-phrase="Append to queue" class="btn-solid theme-secondary myMPDicon bi bi-plus-circle" data-href='{"cmd": "currentPlaylistAddTo", "options": ["appendQueue"]}'></button>
            <button data-title-phrase="Actions" class="btn-solid theme-secondary bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3">
                <div class="d-grid gap-3">
                    <button
                        data-phrase="Append to queue"
                        data-href='{"cmd": "currentPlaylistAddTo", "options": ["appendQueue"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-phrase="Append to queue and play"
                        data-href='{"cmd": "currentPlaylistAddTo", "options": ["appendPlayQueue"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-phrase="Insert after current playing song"
                        data-href='{"cmd": "currentPlaylistAddTo", "options": ["insertAfterCurrentQueue"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-phrase="Replace queue"
                        data-href='{"cmd": "currentPlaylistAddTo", "options": ["replaceQueue"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-phrase="Replace queue and play"
                        data-href='{"cmd": "currentPlaylistAddTo", "options": ["replacePlayQueue"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-phrase="Add to homescreen"
                        data-href='{"cmd": "currentPlaylistAddTo", "options": ["addToHome"]}'
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                </div>
            </div>
        </div>
        <div class="btn-group">
            <button
                data-title-phrase="Select"
                id="LibraryPlaylistDetailSelectModeBtn"
                data-href='{"cmd": "switchListMode", "options": ["target"]}'
                type="button"
                class="btn-solid theme-secondary myMPDicon rounded-end bi bi-list-check"
            ></button>
            <button data-title-phrase="Action for selection" class="btn-solid theme-secondary d-none bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="LibraryPlaylistDetailSelectionDropdown">
                <h2 data-phrase="Action for selection" class="menu-header"></h2>
                <div class="d-grid gap-3"></div>
                <hr class="menu-divider"/>
                <small class="mb-0 p-3"></small>
            </div>
        </div>
        <div id="LibraryPlaylistDetailFeedback" class="btn-group myMPDnotClickable myMPDfeatStickerAdv" data-href='{"cmd": "clickFeedback", "options": ["target"]}'></div>
        <div class="input-group myMPDfeatStickerAdv">
            <button class="btn-solid theme-secondary myMPDicon bi bi-pin-angle" data-title-phrase="Sticker" data-href='{"cmd": "showPlaylistSticker", "options": ["event"]}'></button>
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
        <div id="LibraryPlaylistDetailPaginationTop" class="btn-group pagination myMPDfeatPagination"></div>
    </div>
    <div class="breadcrumb p-3 rounded-4 bg-secondary d-none" id="LibraryPlaylistDetailSearchCrumb"></div>
    <div id="playlistDetailAlert" class="alert theme-warning myMPDalertDismissible d-none bi bi-exclamation-triangle">
        <span></span>
        <button class="btn-close" data-href='{"cmd": "hideAlert", "options": ["target"]}'></button>
    </div>
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-card-list me-6" aria-hidden="true"></span><span id="LibraryPlaylistDetailTitle"></span></h1>
    <small id="LibraryPlaylistDetailType"></small>
    <div class="row my-5">
        <div id="LibraryPlaylistDetailImage" class="col"></div>
        <div id="LibraryPlaylistDetailInfoCol" class="col">
            <div id="LibraryPlaylistDetailInfo"></div>
            <div id="LibraryPlaylistDetailSticker" class="myMPDfeatStickerAdv"></div>
        </div>
    </div>
    <div id="PlaylistDetailScriptOutput" class="my-5"></div>
    <div id="LibraryPlaylistDetailContainer"></div>
    <div class="btn-toolbar d-none justify-content-between" id="LibraryPlaylistDetailButtonsBottom"></div>
</div>
