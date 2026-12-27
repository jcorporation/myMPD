<div class="container-fluid myMPDappView d-none" id="LibraryOverview">
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-collection me-6" aria-hidden="true"></span><span data-phrase="Library"></span></h1>
    <div class="myMPDscrollContainer row row-cols-1 xl:row-cols-2 g-4">
        <div class="card col-12 xl:col-12" aria-labelledby="LibraryOverviewSearchHeading">
            <div class="card-header">
                <h2 class="h4 mb-0" id="LibraryOverviewSearchHeading">
                    <span class="myMPDicon bi bi-search me-3" aria-hidden="true"></span>
                    <span data-phrase="Search songs"></span>
                </h2>
            </div>
            <div class="card-body">
                <form class="input-group" id="LibraryOverviewSearchForm" role="search">
                    <input
                        type="search"
                        class="form-control"
                        id="LibraryOverviewSearch"
                        data-placeholder-phrase="Search songs"
                    />
                    <button type="submit" class="btn-solid theme-secondary myMPDicon bi bi-search" data-title-phrase="Search songs"></button>
                </form>
            </div>
        </div>
        <div class="card myMPDfeatTags" aria-labelledby="LibraryOverviewAlbumsHeading">
            <div class="card-header">
                <h2 class="h4 mb-0" id="LibraryOverviewAlbumsHeading">
                    <span class="myMPDicon bi bi-journal-album me-3" aria-hidden="true"></span>
                    <a href="#" id="LibraryOverviewAlbumsTitle" class="text-decoration-none" data-phrase="Last added albums" data-href='{"cmd": "appGoto", "options": [{"view": "LibraryDatabaseAlbumList"}]}'></a>
                </h2>
            </div>
            <div class="card-body p-0">
                <ul id="LibraryOverviewAlbums" class="list-group list-group-flush"></ul>
            </div>
        </div>
        <div class="card myMPDfeatTags" aria-labelledby="LibraryOverviewRandomAlbumsHeading">
            <div class="card-header">
                <h2 class="h4 mb-0" id="LibraryOverviewRandomAlbumsHeading">
                    <span class="myMPDicon bi bi-journal-album me-3" aria-hidden="true"></span>
                    <span data-phrase="Random albums"></span>
                </h2>
            </div>
            <div class="card-body p-0">
                <ul id="LibraryOverviewRandomAlbums" class="list-group list-group-flush"></ul>
            </div>
        </div>
        <div class="card myMPDfeatPlaylists" aria-labelledby="LibraryOverviewPlaylistsHeading">
            <div class="card-header">
                <h2 class="h4 mb-0" id="LibraryOverviewPlaylistsHeading">
                    <span class="myMPDicon bi bi-card-list me-3" aria-hidden="true"></span>
                    <a href="#" class="text-decoration-none" data-phrase="Last updated playlists" data-href='{"cmd": "appGoto", "options": [{"view": "LibraryPlaylistList"}]}'></a>
                </h2>
            </div>
            <div class="card-body p-0">
                <ul id="LibraryOverviewPlaylists" class="list-group list-group-flush"></ul>
            </div>
        </div>
        <div class="card myMPDfeatTags" aria-labelledby="LibraryOverviewTagsHeading">
            <div class="card-header">
                <h2 class="h4 mb-0" id="LibraryOverviewTagsHeading">
                    <span class="myMPDicon bi bi-tags me-3" aria-hidden="true"></span>
                    <span data-phrase="Browse tags"></span>
                </h2>
            </div>
            <div class="card-body p-0">
                <ul id="LibraryOverviewTags" class="list-group list-group-flush"></ul>
            </div>
        </div>
    </div>
</div>
