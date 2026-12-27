<div class="myMPDappView d-none" id="LibraryFilesystem">
    <div class="btn-toolbar myMPDcardToolbar">
        <div class="input-group flex-grow-1">
            <span class="input-group-text bg-secondary myMPDicon bi bi-search"></span>
            <input data-is="mympd-input-clear" data-clear-event="keydown" data-placeholder-phrase="Search" class="form-control rounded-end" id="LibraryFilesystemSearchStr" />
        </div>
        <div class="btn-group" id="LibraryFilesystemAddAllSongsGrp">
            <button
                data-title-phrase="Append to queue"
                data-href='{"cmd": "addAllFromFilesystem", "options": ["append"]}'
                id="LibraryFilesystemAddAllSongs"
                class="btn-solid theme-secondary myMPDicon bi bi-plus-circle"
            ></button>
            <button id="LibraryFilesystemAddAllSongsBtn" data-title-phrase="Actions" class="btn-solid theme-secondary rounded-end bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu" id="LibraryFilesystemAddAllSongsDropdown">
                <div class="d-grid gap-3">
                    <button
                        data-href='{"cmd": "addAllFromFilesystem", "options": ["append"]}'
                        data-phrase="Append to queue"
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-href='{"cmd": "addAllFromFilesystem", "options": ["appendPlay"]}'
                        data-phrase="Append to queue and play"
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-href='{"cmd": "addAllFromFilesystem", "options": ["insertAfterCurrent"]}'
                        data-phrase="Insert after current playing song"
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button data-href='{"cmd": "addAllFromFilesystem", "options": ["replace"]}' data-phrase="Replace queue" type="button" class="btn-solid theme-secondary btn-sm"></button>
                    <button
                        data-href='{"cmd": "addAllFromFilesystem", "options": ["replacePlay"]}'
                        data-phrase="Replace queue and play"
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                    <button
                        data-href='{"cmd": "showAddToPlaylistFromFilesystem", "options": []}'
                        data-phrase="Add to playlist"
                        type="button"
                        class="btn-solid theme-secondary btn-sm myMPDfeatPlaylists"
                    ></button>
                    <button
                        data-href='{"cmd": "addSearchDirToHome", "options": []}'
                        data-phrase="Add to homescreen"
                        type="button"
                        class="btn-solid theme-secondary btn-sm"
                    ></button>
                </div>
            </div>
        </div>
        <div class="btn-group">
            <button
                data-title-phrase="Select"
                id="LibraryFilesystemSelectModeBtn"
                data-href='{"cmd": "switchListMode", "options": ["target"]}'
                type="button"
                class="btn-solid theme-secondary myMPDicon rounded-end bi bi-list-check"
            ></button>
            <button data-title-phrase="Action for selection" class="btn-solid theme-secondary d-none bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="LibraryFilesystemSelectionDropdown">
                <h2 data-phrase="Action for selection" class="menu-header"></h2>
                <div class="d-grid gap-3"></div>
                <hr class="menu-divider"/>
                <small class="mb-0 p-3"></small>
            </div>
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
        <div id="LibraryFilesystemPaginationTop" class="btn-group pagination myMPDfeatPagination"></div>
    </div>
    <ol id="LibraryFilesystemBreadcrumb" class="breadcrumb p-3 rounded-4 overflow-auto bg-secondary"></ol>
    <div id="LibraryFilesystemImages" class="myMPDfeatLibrary myMPDnotClickable" data-href='{"cmd": "zoomPicture", "options": ["target"]}'></div>
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-folder me-6" aria-hidden="true"></span><span data-phrase="Filesystem"></span></h1>
    <div id="LibraryFilesystemContainer"></div>
    <div class="btn-toolbar d-none justify-content-between" id="LibraryFilesystemButtonsBottom"></div>
</div>
