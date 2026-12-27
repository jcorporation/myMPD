<div class="myMPDappView d-none" id="BrowseDatabaseTagList">
    <div class="btn-toolbar myMPDcardToolbar">
        <div class="input-group flex-grow-1">
            <div class="btn-group me-3">
                <button data-title-phrase="Select tag" id="btnBrowseDatabaseTagListTag" class="btn-solid theme-secondary" type="button" data-bs-toggle="menu" data-phrase="Artist"></button>
                <div class="menu p-3" id="BrowseDatabaseTagListTagDropdown"></div>
            </div>
            <span class="input-group-text bg-secondary rounded-start myMPDicon bi bi-search"></span>
            <input data-is="mympd-input-clear" data-clear-event="keydown" data-placeholder-phrase="Search" class="form-control rounded-end" id="BrowseDatabaseTagSearchStr" />
        </div>
        <div class="btn-group">
            <button class="btn-solid theme-secondary myMPDicon bi bi-arrow-down-up" id="BrowseDatabaseTagListSortDesc" data-title-phrase="Sort"></button>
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
        <div id="BrowseDatabaseTagListPaginationTop" class="btn-group pagination myMPDfeatPagination"></div>
    </div>
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-tags me-3" aria-hidden="true"></span><span id="BrowseDatabaseTagListTitle"></span></h1>
    <div id="BrowseDatabaseTagListContainer"></div>
    <div class="btn-toolbar d-none justify-content-between" id="BrowseDatabaseTagListButtonsBottom"></div>
</div>
