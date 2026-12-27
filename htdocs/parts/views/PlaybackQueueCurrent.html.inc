<div class="myMPDappView d-none" id="PlaybackQueueCurrent">
    <div class="btn-toolbar myMPDcardToolbar">
        <div class="input-group flex-grow-1">
            <div class="btn-group">
                <button class="btn-solid theme-secondary myMPDicon bi bi-search" data-title-phrase="Advanced search" data-href='{"cmd": "toggleSearchExpr", "options": ["event"]}'></button>
                <button data-title-phrase="Select tag to search" class="btn-solid theme-secondary rounded-end-0 d-none" type="button" data-bs-toggle="menu">
                    <span data-phrase="Any Tag" id="PlaybackQueueCurrentSearchTagsDesc" class="me-3"></span>
                </button>
                <div class="menu p-3" id="PlaybackQueueCurrentSearchTags"></div>
            </div>
            <select class="form-control rounded-0 myMPDnoFlex d-none" id="PlaybackQueueCurrentSearchMatch">
                <option data-phrase="contains" value="contains"></option>
                <option data-phrase="starts_with" value="starts_with" class="myMPDfeatPcreOrStartsWith"></option>
                <option value="==">==</option>
                <option value="=~" class="myMPDfeatPcre">=~</option>
                <option value="!=">!=</option>
                <option value="!~" class="myMPDfeatPcre">!~</option>
                <option id="PlaybackQueueCurrentSearchPriorityMatch" value=">=">&gt;=</option>
            </select>
            <input
                data-is="mympd-input-clear"
                data-clear-event="keydown"
                data-placeholder-phrase="Search queue"
                class="form-control rounded-start-0 rounded-end"
                id="PlaybackQueueCurrentSearchStr"
            />
        </div>
        <div id="PlaybackQueueCurrentSettingsPlayback" class="btn-group">
            <button data-title-phrase="Playback settings" type="button" class="btn-solid theme-secondary myMPDicon bi bi-sliders" data-bs-toggle="dialog" data-bs-target="#modalPlayback"></button>
            <button type="button" class="btn-solid theme-secondary" data-bs-toggle="menu" data-title-phrase="Select preset"></button>
            <div class="menu p-3" id="selectPresetDropdown1">
                <h2 class="menu-header" data-phrase="Presets"></h2>
                <div class="d-grid gap-3"></div>
            </div>
        </div>
        <div class="btn-group">
            <button data-title-phrase="Crop queue" type="button" class="btn-solid theme-secondary myMPDicon bi bi-crop" data-href='{"cmd": "cropQueue", "options": []}'></button>
            <button data-title-phrase="Clear queue" type="button" class="btn-solid theme-secondary myMPDicon bi bi-x-lg" data-href='{"cmd": "clearQueue", "options": []}'></button>
        </div>
        <div class="btn-group">
            <button
                id="PlaybackQueueCurrentGotoPlayingSongBtn"
                data-title-phrase="Goto playing song"
                type="button"
                class="btn-solid theme-secondary myMPDicon bi bi-indent"
                data-href='{"cmd": "gotoPlayingSong", "options": []}'
            ></button>
        </div>
        <div class="btn-group myMPDfeatAdvqueue">
            <button id="PlaybackQueueCurrentSortDropdown" data-title-phrase="Sort by" class="btn-solid theme-secondary myMPDicon bi bi-arrow-down-up" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="PlaybackQueueCurrentSortTags">
                <div id="PlaybackQueueCurrentSortTagsList"></div>
                <hr class="menu-divider"/>
                <div class="form-field d-flex align-items-center">
                    <input class="check theme-secondary" type="checkbox" id="PlaybackQueueCurrentSortDesc" />
                    <label class="" for="PlaybackQueueCurrentSortDesc" data-phrase="Descending"></label>
                </div>
            </div>
        </div>
        <div class="btn-group">
            <button
                data-title-phrase="Shuffle queue"
                type="button"
                class="btn-solid theme-secondary myMPDicon bi bi-shuffle"
                data-href='{"cmd": "sendAPI", "options": [{"cmd": "MYMPD_API_QUEUE_SHUFFLE"}]}'
            ></button>
        </div>
        <div class="btn-group">
            <button
                data-title-phrase="Select"
                id="PlaybackQueueCurrentSelectModeBtn"
                data-href='{"cmd": "switchListMode", "options": ["target"]}'
                type="button"
                class="btn-solid theme-secondary myMPDicon rounded-end bi bi-list-check"
            ></button>
            <button data-title-phrase="Action for selection" class="btn-solid theme-secondary d-none bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
            <div class="menu p-3" id="PlaybackQueueCurrentSelectionDropdown">
                <h2 data-phrase="Action for selection" class="menu-header"></h2>
                <div class="d-grid gap-3"></div>
                <hr class="menu-divider"/>
                <small class="mb-0 p-3"></small>
            </div>
        </div>
        <div class="btn-group myMPDfeatPlaylists">
            <button data-title-phrase="Save queue" type="button" class="btn-solid theme-secondary myMPDicon bi bi-floppy" data-href='{"cmd": "showQueueSave", "options": []}'></button>
        </div>
        <div class="btn-group">
            <button data-title-phrase="Add to queue" type="button" class="btn-solid theme-secondary myMPDicon bi bi-plus-circle" data-href='{"cmd": "showAddRandomToQueue", "options": []}'></button>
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
        <div id="PlaybackQueueCurrentPaginationTop" class="btn-group pagination myMPDfeatPagination"></div>
    </div>
    <div class="breadcrumb p-3 rounded-4 bg-secondary d-none" id="PlaybackQueueCurrentSearchCrumb"></div>
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-music-note-list me-6" aria-hidden="true"></span><span data-phrase="Queue"></span></h1>
    <div id="PlaybackQueueCurrentContainer"></div>
    <div class="btn-toolbar d-none justify-content-between" id="PlaybackQueueCurrentButtonsBottom"></div>
</div>
