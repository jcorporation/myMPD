<div class="myMPDappView d-none" id="PlaybackQueueJukeboxAlbum">
    <div class="btn-toolbar myMPDcardToolbar">
        <div class="input-group flex-grow-1">
            <div class="btn-group">
                <button class="btn-solid theme-secondary myMPDicon bi bi-search" data-title-phrase="Advanced search" data-href='{"cmd": "toggleSearchExpr", "options": ["event"]}'></button>
                <button data-title-phrase="Select tag to search" class="btn-solid theme-secondary rounded-end-0 d-none" type="button" data-bs-toggle="menu">
                    <span data-phrase="Any Tag" id="PlaybackQueueJukeboxAlbumSearchTagsDesc" class="me-3"></span>
                </button>
                <div class="menu p-3" id="PlaybackQueueJukeboxAlbumSearchTags"></div>
            </div>
            <select class="form-control rounded-0 myMPDnoFlex d-none" id="PlaybackQueueJukeboxAlbumSearchMatch">
                <option data-phrase="contains" value="contains"></option>
                <option data-phrase="starts_with" value="starts_with"></option>
                <option value="==">==</option>
                <option value="=~" class="myMPDfeatPcre">=~</option>
                <option value="~~">~~</option>
                <option value="!=">!=</option>
                <option value="!~" class="myMPDfeatPcre">!~</option>
            </select>
            <input data-is="mympd-input-clear" data-clear-event="keydown" data-placeholder-phrase="Search" class="form-control rounded-end" id="PlaybackQueueJukeboxAlbumSearchStr" />
        </div>
        <div class="btn-group">
            <button data-title-phrase="Clear jukebox queue" type="button" class="btn-solid theme-secondary myMPDicon bi bi-eraser" data-href='{"cmd": "clearJukeboxQueue", "options": []}'></button>
        </div>
        <div class="btn-group myMPDfeatTags">
            <button
                id="PlaybackQueueJukeboxAlbumRefillBtn"
                data-title-phrase="Refill jukebox queue"
                type="button"
                class="btn-solid theme-secondary myMPDicon bi bi-list-ul"
                data-href='{"cmd": "refillJukeboxQueue", "options": []}'
            ></button>
        </div>
        <div class="btn-group">
            <button
                data-title-phrase="Select"
                id="PlaybackQueueJukeboxAlbumSelectModeBtn"
                data-href='{"cmd": "switchListMode", "options": ["target"]}'
                type="button"
                class="btn-solid theme-secondary myMPDicon rounded-end bi bi-list-check"
            ></button>
            <button data-title-phrase="Action for selection" class="btn-solid theme-secondary d-none bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="PlaybackQueueJukeboxAlbumSelectionDropdown">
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
        <div id="PlaybackQueueJukeboxAlbumPaginationTop" class="btn-group pagination myMPDfeatPagination"></div>
    </div>
    <div class="breadcrumb p-3 rounded-4 bg-secondary d-none" id="PlaybackQueueJukeboxAlbumSearchCrumb"></div>
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-boombox-fill me-6" aria-hidden="true"></span><span data-phrase="Jukebox"></span></h1>
    <div id="PlaybackQueueJukeboxAlbumStatus"></div>
    <div id="PlaybackQueueJukeboxAlbumContainer"></div>
    <div class="btn-toolbar d-none justify-content-between" id="PlaybackQueueJukeboxAlbumButtonsBottom"></div>
</div>
