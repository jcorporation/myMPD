<div class="container-fluid myMPDappView d-none" id="PlaybackOverview">
    <div class="myMPDscrollContainer">
        <h1 data-phrase="Playback" class="myMPDviewTitle"></h1>
        <h2 data-phrase="Manage playback" class="mb-4"></h2>
        <div class="row g-4">
            <div class="col-12 sm:col-6 xl:col-4">
                <a href="#" class="card bg-secondary h-100 text-decoration-none" data-href='{"cmd": "appGoto", "options": [{"view": "Playback"}]}'
                    ><div class="card-body">
                        <span class="myMPDicon myMPDiconLg bi bi-soundwave" aria-hidden="true"></span>
                        <h3 class="card-title mt-4" data-phrase="Now playing"></h3>
                    </div></a
                >
            </div>
            <div class="col-12 sm:col-6 xl:col-4">
                <a href="#" class="card bg-secondary h-100 text-decoration-none" data-href='{"cmd": "appGoto", "options": [{"view": "QueueCurrent"}]}'
                    ><div class="card-body">
                        <span class="myMPDicon myMPDiconLg bi bi-music-note-list" aria-hidden="true"></span>
                        <h3 class="card-title mt-4" data-phrase="Current queue"></h3>
                    </div></a
                >
            </div>
            <div class="col-12 sm:col-6 xl:col-4">
                <a href="#" class="card bg-secondary h-100 text-decoration-none" data-href='{"cmd": "appGoto", "options": [{"view": "QueueLastPlayed"}]}'
                    ><div class="card-body">
                        <span class="myMPDicon myMPDiconLg bi bi-clock-history" aria-hidden="true"></span>
                        <h3 class="card-title mt-4" data-phrase="Last played"></h3>
                    </div></a
                >
            </div>
            <div class="col-12 sm:col-6 xl:col-4">
                <a href="#" class="card bg-secondary h-100 text-decoration-none" data-href='{"cmd": "gotoJukebox", "options": []}'
                    ><div class="card-body">
                        <span class="myMPDicon myMPDiconLg bi bi-music-note-list" aria-hidden="true"></span>
                        <h3 class="card-title mt-4" data-phrase="Jukebox"></h3>
                    </div></a
                >
            </div>
        </div>
    </div>
</div>
