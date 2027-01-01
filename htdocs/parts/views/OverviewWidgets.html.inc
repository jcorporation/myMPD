<template id="templateLibrarySearch">
    <div class="card">
        <div class="card-header">
            <h2 class="h4 mb-0"><span class="myMPDicon bi bi-search me-3" aria-hidden="true"></span><span data-phrase="Search songs"></span></h2>
        </div>
        <div class="card-body">
            <form class="input-group" data-overview-role="searchForm" role="search">
                <input type="search" class="form-control" data-overview-role="search" data-placeholder-phrase="Search songs" />
                <button type="submit" class="btn-solid theme-secondary myMPDicon bi bi-search" data-title-phrase="Search songs"></button>
            </form>
        </div>
    </div>
</template>
<template id="templateLibraryRecentAlbums">
    <div class="card myMPDfeatTags">
        <div class="card-header">
            <h2 class="h4 mb-0"><span class="myMPDicon bi bi-journal-album me-3" aria-hidden="true"></span><a href="#" class="text-decoration-none" data-phrase="Last added albums" data-href='{"cmd":"appGoto","options":[{"view":"LibraryDatabaseAlbumList"}]}'></a></h2>
        </div>
        <div class="card-body p-0"><ul class="list-group list-group-flush" data-overview-role="albums"></ul></div>
    </div>
</template>
<template id="templateLibraryRandomAlbums">
    <div class="card myMPDfeatTags">
        <div class="card-header">
            <h2 class="h4 mb-0"><span class="myMPDicon bi bi-journal-album me-3" aria-hidden="true"></span><span data-phrase="Random albums"></span></h2>
        </div>
        <div class="card-body p-0"><ul class="list-group list-group-flush" data-overview-role="albums"></ul></div>
    </div>
</template>
<template id="templateLibraryPlaylists">
    <div class="card myMPDfeatPlaylists">
        <div class="card-header">
            <h2 class="h4 mb-0"><span class="myMPDicon bi bi-card-list me-3" aria-hidden="true"></span><a href="#" class="text-decoration-none" data-phrase="Last updated playlists" data-href='{"cmd":"appGoto","options":[{"view":"LibraryPlaylistList"}]}'></a></h2>
        </div>
        <div class="card-body p-0"><ul class="list-group list-group-flush" data-overview-role="playlists"></ul></div>
    </div>
</template>
<template id="templateLibraryTags">
    <div class="card myMPDfeatTags">
        <div class="card-header">
            <h2 class="h4 mb-0"><span class="myMPDicon bi bi-tags me-3" aria-hidden="true"></span><span data-phrase="Browse tags"></span></h2>
        </div>
        <div class="card-body p-0"><ul class="list-group list-group-flush" data-overview-role="tags"></ul></div>
    </div>
</template>
<template id="templatePlaybackNowPlaying">
    <div class="card">
        <div class="card-body">
            <div class="row g-4 align-items-center">
                <div class="col-4 sm:col-3 xl:col-2">
                    <a href="#" data-title-phrase="Now playing" data-href='{"cmd":"appGoto","options":[{"view":"PlaybackNowPlaying"}]}'><span class="visually-hidden" data-phrase="Now playing"></span><div class="myMPDalbumCover myMPDplaybackOverviewCover" data-overview-role="cover"></div></a>
                </div>
                <div class="col-8 sm:col-9 xl:col-10">
                    <a href="#" class="text-decoration-none" data-href='{"cmd":"appGoto","options":[{"view":"PlaybackNowPlaying"}]}'><h3 class="mb-2" data-overview-role="title" data-phrase="Not playing"></h3></a>
                    <p class="mb-1" data-overview-role="artist"></p>
                    <p class="mb-3" data-overview-role="album"></p>
                    <progress class="w-100" max="100" value="0" data-overview-role="progress"></progress>
                    <div class="row"><small class="col align-self-center" data-overview-role="audioFormat"></small><small class="col-auto align-self-center text-end" data-overview-role="time"></small></div>
                </div>
            </div>
        </div>
        <div class="card-footer d-flex justify-content-between">
            <div><select class="form-control w-100" data-overview-role="preset" data-title-phrase="Load preset"></select></div>
            <div><button type="button" class="btn-solid theme-secondary w-100" data-bs-toggle="dialog" data-bs-target="#modalPlayback" data-title-phrase="Playback settings"><span class="myMPDicon bi bi-sliders me-3" aria-hidden="true"></span></button></div>
        </div>
    </div>
</template>
<template id="templatePlaybackQueue">
    <div class="card">
        <div class="card-header"><h2 class="h4 mb-0"><span class="myMPDicon bi bi-music-note-list me-3" aria-hidden="true"></span><a href="#" class="text-decoration-none" data-phrase="Queue" data-href='{"cmd":"appGoto","options":[{"view":"PlaybackQueueCurrent"}]}'></a></h2></div>
        <div class="card-body p-0"><ol class="list-group list-group-flush" data-overview-role="queue"></ol></div>
        <div class="card-footer"><div class="btn-group">
            <button type="button" class="btn-solid theme-secondary myMPDicon bi bi-x-lg" data-title-phrase="Clear queue" data-href='{"cmd":"clearQueue","options":[]}'></button>
            <button type="button" class="btn-solid theme-secondary myMPDicon bi bi-crop" data-title-phrase="Crop queue" data-href='{"cmd":"cropQueue","options":[]}'></button>
            <button type="button" class="btn-solid theme-secondary myMPDicon bi bi-shuffle" data-title-phrase="Shuffle queue" data-href='{"cmd":"sendAPI","options":[{"cmd":"MYMPD_API_QUEUE_SHUFFLE"}]}'></button>
        </div></div>
    </div>
</template>
<template id="templatePlaybackJukebox">
    <div class="card"><div class="card-header"><h2 class="h4 mb-0"><span class="myMPDicon bi bi-boombox-fill me-3" aria-hidden="true"></span><a href="#" class="text-decoration-none" data-phrase="Jukebox" data-href='{"cmd":"gotoJukebox","options":[]}'></a></h2></div><div class="card-body p-0"><ol class="list-group list-group-flush" data-overview-role="jukebox"></ol><div class="d-none p-4" data-overview-role="jukeboxDisabled"><p data-phrase="Jukebox is disabled"></p><button type="button" class="btn-solid theme-secondary btn-sm" data-href='{"cmd":"openModal","options":["modalPlayback"]}' data-phrase="Playback settings"></button></div></div></div>
</template>
<template id="templatePlaybackLastPlayed">
    <div class="card"><div class="card-header"><h2 class="h4 mb-0"><span class="myMPDicon bi bi-clock-history me-3" aria-hidden="true"></span><a href="#" class="text-decoration-none" data-phrase="Last played" data-href='{"cmd":"appGoto","options":[{"view":"PlaybackQueueLastPlayed"}]}'></a></h2></div><div class="card-body p-0"><ol class="list-group list-group-flush ps-1" data-overview-role="lastPlayed"></ol></div></div>
</template>
