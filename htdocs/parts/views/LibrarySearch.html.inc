<div class="myMPDappView d-none" id="LibrarySearch">
    <div class="btn-toolbar myMPDcardToolbar">
        <div class="input-group flex-grow-1">
            <div class="btn-group">
                <button class="btn-solid theme-secondary myMPDicon bi bi-search" data-title-phrase="Advanced search" data-href='{"cmd": "toggleSearchExpr", "options": ["event"]}'></button>
                <button data-title-phrase="Select tag to search" class="btn-solid theme-secondary rounded-end-0 d-none" type="button" data-bs-toggle="menu">
                    <span data-phrase="Any Tag" id="LibrarySearchSearchTagsDesc" class="me-3"></span>
                </button>
                <div class="menu p-3" id="LibrarySearchSearchTags"></div>
            </div>
            <select class="form-control rounded-0 myMPDnoFlex d-none" id="LibrarySearchSearchMatch">
                <option data-phrase="contains" value="contains"></option>
                <option data-phrase="starts_with" value="starts_with" class="myMPDfeatPcreOrStartsWith"></option>
                <option value="==">==</option>
                <option value="=~" class="myMPDfeatPcre">=~</option>
                <option value="!=">!=</option>
                <option value="!~" class="myMPDfeatPcre">!~</option>
            </select>
            <input data-is="mympd-input-clear" data-clear-event="keydown" data-placeholder-phrase="Search" class="form-control rounded-end" id="LibrarySearchSearchStr" />
        </div>
        <div class="btn-group">
            <button data-title-phrase="Append to queue" id="LibrarySearchAddAllSongsBtn" class="btn-solid theme-secondary myMPDicon bi bi-plus-circle" data-href='{"cmd": "addAllFromSearch", "options": ["append"]}'></button>
            <button id="LibrarySearchAddAllSongsDropdownBtn" data-title-phrase="Actions" class="btn-solid theme-secondary bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3 gap-3">
                <button data-href='{"cmd": "addAllFromSearch", "options": ["append"]}' data-phrase="Append to queue" type="button" class="btn-solid theme-secondary btn-sm"></button>
                <button
                    data-href='{"cmd": "addAllFromSearch", "options": ["appendPlay"]}'
                    data-phrase="Append to queue and play"
                    type="button"
                    class="btn-solid theme-secondary btn-sm"
                ></button>
                <button
                    data-href='{"cmd": "addAllFromSearch", "options": ["insertAfterCurrent"]}'
                    data-phrase="Insert after current playing song"
                    type="button"
                    class="btn-solid theme-secondary btn-sm"
                ></button>
                <button data-href='{"cmd": "addAllFromSearch", "options": ["replace"]}' data-phrase="Replace queue" type="button" class="btn-solid theme-secondary btn-sm"></button>
                <button
                    data-href='{"cmd": "addAllFromSearch", "options": ["replacePlay"]}'
                    data-phrase="Replace queue and play"
                    type="button"
                    class="btn-solid theme-secondary btn-sm"
                ></button>
                <button
                    data-href='{"cmd": "showAddToPlaylistCurrentSearch", "options": []}'
                    data-phrase="Add to playlist"
                    type="button"
                    class="btn-solid theme-secondary btn-sm myMPDfeatPlaylists"
                ></button>
                <button
                    data-href='{"cmd": "saveSearchAsSmartPlaylist", "options": []}'
                    data-phrase="Save as smart playlist"
                    type="button"
                    class="btn-solid theme-secondary btn-sm myMPDfeatSmartpls"
                ></button>
                <button
                    data-href='{"cmd": "addSearchToHome", "options": []}'
                    data-phrase="Add to homescreen"
                    type="button"
                    class="btn-solid theme-secondary btn-sm"
                ></button>
            </div>
        </div>
        <div class="btn-group">
            <button id="LibrarySearchSortDropdown" data-title-phrase="Sort by" class="btn-solid theme-secondary myMPDicon bi bi-arrow-down-up" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="LibrarySearchSortTags">
                <div id="LibrarySearchSortTagsList"></div>
                <hr class="menu-divider"/>
                <div class="form-field d-flex align-items-center">
                    <input class="check theme-secondary" type="checkbox" id="LibrarySearchSortDesc" />
                    <label class="" for="LibrarySearchSortDesc" data-phrase="Descending"></label>
                </div>
            </div>
        </div>
        <div class="btn-group">
            <button
                data-title-phrase="Select"
                id="LibrarySearchSelectModeBtn"
                data-href='{"cmd": "switchListMode", "options": ["target"]}'
                type="button"
                class="btn-solid theme-secondary myMPDicon rounded-end bi bi-list-check"
            ></button>
            <button data-title-phrase="Action for selection" class="btn-solid theme-secondary d-none bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="LibrarySearchSelectionDropdown">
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
        <div id="LibrarySearchPaginationTop" class="btn-group pagination myMPDfeatPagination"></div>
    </div>
    <div class="breadcrumb p-3 rounded-4 bg-secondary d-none" id="LibrarySearchSearchCrumb"></div>
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-search me-6" aria-hidden="true"></span><span data-phrase="Search songs"></span></h1>
    <div id="LibrarySearchContainer"></div>
    <div class="btn-toolbar d-none justify-content-between" id="LibrarySearchButtonsBottom"></div>
</div>
