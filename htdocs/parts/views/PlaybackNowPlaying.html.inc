<div class="container-fluid myMPDappView d-none" id="PlaybackNowPlaying">
    <div class="btn-toolbar myMPDcardToolbar">
        <div id="PlaybackNowPlayingSongFeedback" class="btn-group myMPDnotClickable myMPDfeatStickers" data-href='{"cmd": "clickFeedback", "options": ["target"]}'></div>
        <div id="PlaybackNowPlayingSongSticker" class="input-group myMPDfeatStickerAdv">
            <button class="btn-solid theme-secondary myMPDicon bi bi-pin-angle" data-title-phrase="Sticker" data-href='{"cmd": "showCurrentSongSticker", "options": ["event"]}'></button>
        </div>
        <div class="btn-group myMPDfeatPlaylists">
            <button
                id="PlaybackNowPlayingAddToPlaylist"
                data-title-phrase="Add to playlist"
                data-href='{"cmd": "showAddToPlaylistCurrentSong", "options": []}'
                class="btn-solid theme-secondary myMPDicon bi bi-plus-circle"
            ></button>
        </div>
        <div id="PlaybackNowPlayingSettingsPlayback" class="btn-group">
            <button data-title-phrase="Playback settings" type="button" class="btn-solid theme-secondary myMPDicon bi bi-sliders" data-bs-toggle="dialog" data-bs-target="#modalPlayback"></button>
            <button type="button" class="btn-solid theme-secondary" data-bs-toggle="menu" data-title-phrase="Select preset"></button>
            <div class="menu p-3" id="selectPresetDropdown2">
                <h2 class="menu-header" data-phrase="Presets"></h2>
                <div class="d-grid gap-3"></div>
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
    </div>
    <div id="PlaybackNowPlayingContainer" class="myMPDscrollContainer">
        <div id="PlaybackNowPlayingList" class="row">
            <div class="col-12 sm:col-6 xl:col-4 ps-0 mb-5">
                <div class="myMPDalbumCover myMPDcoverLoading myMPDclickable carousel" id="PlaybackNowPlayingCover" data-href='{"cmd": "zoomPicture", "options": ["target"]}'></div>
            </div>
            <div class="text-break col-12 sm:col-6 xl:col-8">
                <h2 id="PlaybackNowPlayingTitle" data-href='{"cmd": "clickTitle", "options": []}'></h2>
                <div class="myMPDfeatTags row" id="PlaybackNowPlayingListTags"></div>
                <div class="d-none row" id="PlaybackNowPlayingListWebradio"></div>
                <div id="PlaybackNowPlayingBooklet"></div>
                <div id="PlaybackNowPlayingInfoTxt" data-href='{"cmd": "showInfoTxt", "options": ["target"]}'></div>
                <div id="PlaybackNowPlayingScriptOutput" class="mt-5"></div>
            </div>
        </div>
    </div>
</div>
