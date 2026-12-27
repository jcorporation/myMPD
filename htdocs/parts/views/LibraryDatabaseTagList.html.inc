<div class="myMPDappView d-none" id="LibraryDatabaseTagList">
    <div class="btn-toolbar myMPDcardToolbar">
        <div class="input-group flex-grow-1">
            <div class="btn-group me-3">
                <button data-title-phrase="Select tag" id="btnLibraryDatabaseTagListTag" class="btn-solid theme-secondary" type="button" data-bs-toggle="menu">
                    <span class="myMPDicon bi bi-tag"></span>
                    <span id="btnLibraryDatabaseTagListTagDesc"></span>
                </button>
                <div class="menu p-3" id="LibraryDatabaseTagListTagDropdown"></div>
            </div>
            <span class="input-group-text bg-secondary rounded-start myMPDicon bi bi-search"></span>
            <input data-is="mympd-input-clear" data-clear-event="keydown" data-placeholder-phrase="Search" class="form-control rounded-end" id="LibraryDatabaseTagSearchStr" />
        </div>
        <div class="btn-group">
            <button class="btn-solid theme-secondary myMPDicon bi bi-arrow-down-up" id="LibraryDatabaseTagListSortDesc" data-title-phrase="Sort"></button>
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
        <div id="LibraryDatabaseTagListPaginationTop" class="btn-group pagination myMPDfeatPagination"></div>
    </div>
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-tags me-6" aria-hidden="true"></span><span id="LibraryDatabaseTagListTitle"></span></h1>
    <div id="LibraryDatabaseTagListContainer"></div>
    <div class="btn-toolbar d-none justify-content-between" id="LibraryDatabaseTagListButtonsBottom"></div>
</div>
