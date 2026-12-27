<div class="myMPDappView d-none" id="PlaybackQueueLastPlayed">
    <div class="btn-toolbar myMPDcardToolbar">
        <div class="input-group flex-grow-1">
            <div class="btn-group">
                <button class="btn-solid theme-secondary myMPDicon bi bi-search" data-title-phrase="Advanced search" data-href='{"cmd": "toggleSearchExpr", "options": ["event"]}'></button>
                <button data-title-phrase="Select tag to search" class="btn-solid theme-secondary rounded-end-0 d-none" type="button" data-bs-toggle="menu">
                    <span data-phrase="Any Tag" id="PlaybackQueueLastPlayedSearchTagsDesc" class="me-3"></span>
                </button>
                <div class="menu p-3" id="PlaybackQueueLastPlayedSearchTags"></div>
            </div>
            <select class="form-control rounded-0 myMPDnoFlex d-none" id="PlaybackQueueLastPlayedSearchMatch">
                <option data-phrase="contains" value="contains"></option>
                <option data-phrase="starts_with" value="starts_with"></option>
                <option value="==">==</option>
                <option value="=~" class="myMPDfeatPcre">=~</option>
                <option value="~~">~~</option>
                <option value="!=">!=</option>
                <option value="!~" class="myMPDfeatPcre">!~</option>
            </select>
            <input data-is="mympd-input-clear" data-clear-event="keydown" data-placeholder-phrase="Search" class="form-control rounded-end" id="PlaybackQueueLastPlayedSearchStr" />
        </div>
        <div class="btn-group">
            <button
                data-title-phrase="Select"
                id="PlaybackQueueLastPlayedSelectModeBtn"
                data-href='{"cmd": "switchListMode", "options": ["target"]}'
                type="button"
                class="btn-solid theme-secondary myMPDicon rounded-end bi bi-list-check"
            ></button>
            <button data-title-phrase="Action for selection" class="btn-solid theme-secondary d-none bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="PlaybackQueueLastPlayedSelectionDropdown">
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
        <div id="PlaybackQueueLastPlayedPaginationTop" class="btn-group pagination myMPDfeatPagination"></div>
    </div>
    <div class="breadcrumb p-3 rounded-4 bg-secondary d-none" id="PlaybackQueueLastPlayedSearchCrumb"></div>
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-clock-history me-6" aria-hidden="true"></span><span data-phrase="Last played"></span></h1>
    <div id="PlaybackQueueLastPlayedContainer"></div>
    <div class="btn-toolbar d-none justify-content-between" id="PlaybackQueueLastPlayedButtonsBottom"></div>
</div>
