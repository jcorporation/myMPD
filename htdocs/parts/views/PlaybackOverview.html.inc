<div class="container-fluid myMPDappView d-none" id="PlaybackOverview">
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-soundwave me-3" aria-hidden="true"></span><span data-phrase="Playback"></span></h1>
    <div class="myMPDscrollContainer row row-cols-1 xl:row-cols-2 g-4">
        <div class="card">
            <div class="card-body">
                <div class="row g-4 align-items-center">
                    <div class="col-4 sm:col-3 xl:col-2">
                        <a href="#" data-title-phrase="Now playing" data-href='{"cmd": "appGoto", "options": [{"view": "Playback"}]}'
                            ><span class="visually-hidden" data-phrase="Now playing"></span
                            ><div id="PlaybackOverviewCover" class="myMPDalbumCover myMPDplaybackOverviewCover"></div
                        ></a>
                    </div>
                    <div class="col-8 sm:col-9 xl:col-10">
                        <a href="#" id="PlaybackOverviewTitleLink" class="text-decoration-none" data-href='{"cmd": "appGoto", "options": [{"view": "Playback"}]}'
                            ><h3 id="PlaybackOverviewTitle" class="mb-2" data-phrase="Not playing"></h3
                        ></a>
                        <p id="PlaybackOverviewArtist" class="mb-1"></p>
                        <p id="PlaybackOverviewAlbum" class="mb-3"></p>
                        <progress id="PlaybackOverviewProgress" class="w-100" max="100" value="0"></progress>
                        <div class="row">
                            <small id="PlaybackOverviewAudioFormat" class="col align-self-center"></small>
                            <small id="PlaybackOverviewTime" class="col-auto align-self-center text-end"></small>
                        </div>
                    </div>
                </div>
            </div>
            <div class="card-footer d-flex justify-content-between">
                <div>
                    <select id="selectPresetDropdown3" class="form-control w-100"></select>
                </div>
                <div>
                    <button type="button" class="btn-solid theme-secondary w-100" data-bs-toggle="dialog" data-bs-target="#modalPlayback">
                        <span class="myMPDicon bi bi-sliders me-3" aria-hidden="true"></span>
                        <span data-phrase="Playback settings"></span>
                    </button>
                </div>
            </div>
        </div>
        <div class="card" aria-labelledby="PlaybackOverviewQueueHeading">
            <div class="card-header d-flex flex-wrap justify-content-between align-items-center gap-3">
                <h2 class="h4 mb-0" id="PlaybackOverviewQueueHeading">
                    <a href="#" class="text-decoration-none" data-phrase="Queue" data-href='{"cmd": "appGoto", "options": [{"view": "QueueCurrent"}]}'></a>
                </h2>
            </div>
            <div class="card-body p-0">
                <ol id="PlaybackOverviewQueue" class="list-group list-group-flush ps-1"></ol>
            </div>
            <div class="card-footer">
                <div class="btn-group">
                    <button id="PlaybackOverviewQueueClearBtn" type="button" class="btn-solid theme-secondary myMPDicon bi bi-x-lg" data-title-phrase="Clear queue" data-href='{"cmd": "clearQueue", "options": []}'></button>
                    <button id="PlaybackOverviewQueueCropBtn" type="button" class="btn-solid theme-secondary myMPDicon bi bi-crop" data-title-phrase="Crop queue" data-href='{"cmd": "cropQueue", "options": []}'></button>
                    <button id="PlaybackOverviewQueueShuffleBtn" type="button" class="btn-solid theme-secondary myMPDicon bi bi-shuffle" data-title-phrase="Shuffle queue" data-href='{"cmd": "sendAPI", "options": [{"cmd": "MYMPD_API_QUEUE_SHUFFLE"}]}'></button>
                    <button id="PlaybackOverviewQueueConsumeBtn" type="button" class="btn-solid theme-secondary myMPDicon bi bi-arrow-down-circle" data-title-phrase="Toggle consume" data-href='{"cmd": "togglePlaymode", "options": ["consume"]}' aria-pressed="false">
                        <span class="visually-hidden" data-phrase="Consume"></span>
                    </button>
                </div>
            </div>
        </div>
        <div id="PlaybackOverviewJukeboxSection" class="card d-none" aria-labelledby="PlaybackOverviewJukeboxHeading">
            <div class="card-header d-flex justify-content-between align-items-center">
                <h2 class="h4 mb-0" id="PlaybackOverviewJukeboxHeading">
                    <a href="#" class="text-decoration-none" data-phrase="Jukebox" data-href='{"cmd": "gotoJukebox", "options": []}'></a>
                </h2>
            </div>
            <div class="card-body p-0">
                <ol id="PlaybackOverviewJukebox" class="list-group list-group-flush ps-1"></ol>
            </div>
        </div>
        <div class="card" aria-labelledby="PlaybackOverviewLastPlayedHeading">
            <div class="card-header d-flex justify-content-between align-items-center">
                <h2 class="h4 mb-0" id="PlaybackOverviewLastPlayedHeading">
                    <a href="#" class="text-decoration-none" data-phrase="Last played" data-href='{"cmd": "appGoto", "options": [{"view": "QueueLastPlayed"}]}'></a>
                </h2>
            </div>
            <div class="card-body p-0">
                <ol id="PlaybackOverviewLastPlayed" class="list-group list-group-flush ps-1"></ol>
            </div>
        </div>
    </div>
</div>
