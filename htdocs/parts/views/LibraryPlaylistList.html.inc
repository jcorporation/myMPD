<div class="myMPDappView d-none" id="LibraryPlaylistList">
    <div class="btn-toolbar myMPDcardToolbar">
        <div class="input-group flex-grow-1">
            <span class="input-group-text bg-secondary myMPDicon bi bi-search"></span>
            <input data-is="mympd-input-clear" data-clear-event="keydown" data-placeholder-phrase="Search" class="form-control rounded-end" id="LibraryPlaylistListSearchStr" />
        </div>
        <div class="btn-group">
            <button id="btnLibraryPlaylistListSortDropdown" data-title-phrase="Sort by" class="btn-solid theme-secondary myMPDicon bi bi-arrow-down-up" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="LibraryPlaylistListSortTags">
                <div id="LibraryPlaylistListSortTagsList" class="d-grid gap-3">
                    <button class="btn-solid theme-secondary btn-sm" data-tag="Name" data-phrase="Name"></button>
                    <button class="btn-solid theme-secondary btn-sm" data-tag="Last-Modified" data-phrase="Last-Modified"></button>
                </div>
                <hr class="menu-divider"/>
                <div class="form-field d-flex align-items-center">
                    <input class="check theme-secondary" type="checkbox" id="LibraryPlaylistListSortDesc" />
                    <label class="" for="LibraryPlaylistListSortDesc" data-phrase="Descending"></label>
                </div>
            </div>
        </div>
        <div class="btn-group myMPDfeatSmartpls">
            <button data-title-phrase="Add smart playlist" class="btn-solid theme-secondary myMPDicon bi bi-plus-circle" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3">
                <h2 class="menu-header text-nowrap" data-phrase="Add smart playlist"></h2>
                <div class="d-grid gap-3">
                    <button data-phrase="Best rated" data-href='{"cmd": "addSmartpls", "options": ["bestRated"]}' type="button" class="btn-solid theme-secondary myMPDfeatLike"></button>
                    <button data-phrase="Most stars" data-href='{"cmd": "addSmartpls", "options": ["mostStars"]}' type="button" class="btn-solid theme-secondary myMPDfeatRating"></button>
                    <button
                        data-phrase="Most played"
                        data-href='{"cmd": "addSmartpls", "options": ["mostPlayed"]}'
                        type="button"
                        class="btn-solid theme-secondary myMPDfeatStickerAdv"
                    ></button>
                    <button data-phrase="Newest songs" data-href='{"cmd": "addSmartpls", "options": ["newest"]}' type="button" class="btn-solid theme-secondary"></button>
                    <button data-phrase="Sticker based" data-href='{"cmd": "addSmartpls", "options": ["sticker"]}' type="button" class="btn-solid theme-secondary"></button>
                </div>
            </div>
        </div>
        <div class="btn-group">
            <button
                data-title-phrase="Select"
                id="LibraryPlaylistListSelectModeBtn"
                data-href='{"cmd": "switchListMode", "options": ["target"]}'
                type="button"
                class="btn-solid theme-secondary myMPDicon rounded-end bi bi-list-check"
            ></button>
            <button data-title-phrase="Action for selection" class="btn-solid theme-secondary d-none bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="LibraryPlaylistListSelectionDropdown">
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
        <div id="LibraryPlaylistListPaginationTop" class="btn-group pagination myMPDfeatPagination"></div>
    </div>
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-card-list me-6" aria-hidden="true"></span><span data-phrase="Playlists"></span></h1>
    <div id="LibraryPlaylistListContainer"></div>
    <div class="btn-toolbar d-none justify-content-between" id="LibraryPlaylistListButtonsBottom"></div>
</div>
