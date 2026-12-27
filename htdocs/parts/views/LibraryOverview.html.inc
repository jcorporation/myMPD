<div class="container-fluid myMPDappView d-none" id="LibraryOverview">
    <div class="myMPDscrollContainer">
        <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-collection me-6" aria-hidden="true"></span><span data-phrase="Library"></span></h1>
        <form class="input-group mb-5" id="LibraryOverviewSearchForm" role="search">
            <input
                type="search"
                class="form-control"
                id="LibraryOverviewSearch"
                data-placeholder-phrase="Search songs"
            />
            <button type="submit" class="btn-solid theme-secondary myMPDicon bi bi-search" data-title-phrase="Search songs"></button>
        </form>
        <h2 data-phrase="Browse your collection" class="mb-4"></h2>
        <div class="row g-4">
            <div class="col-12 sm:col-6 xl:col-4 myMPDfeatTags">
                <a href="#" class="card bg-secondary h-100 text-decoration-none" data-href='{"cmd": "appGoto", "options": [{"view": "LibraryDatabaseAlbumList"}]}'
                    ><div class="card-body">
                        <span class="myMPDicon myMPDiconLg bi bi-disc" aria-hidden="true"></span>
                        <h3 class="card-title mt-4" data-phrase="Albums"></h3>
                    </div></a
                >
            </div>
            <div class="col-12 sm:col-6 xl:col-4 myMPDfeatTags">
                <a href="#" class="card bg-secondary h-100 text-decoration-none" data-href='{"cmd": "appGoto", "options": [{"view": "LibraryDatabaseTagList"}]}'
                    ><div class="card-body">
                        <span class="myMPDicon myMPDiconLg bi bi-tags" aria-hidden="true"></span>
                        <h3 class="card-title mt-4" data-phrase="Tags"></h3>
                    </div></a
                >
            </div>
            <div class="col-12 sm:col-6 xl:col-4 myMPDfeatPlaylists">
                <a href="#" class="card bg-secondary h-100 text-decoration-none" data-href='{"cmd": "appGoto", "options": [{"view": "LibraryPlaylistList"}]}'
                    ><div class="card-body">
                        <span class="myMPDicon myMPDiconLg bi bi-card-list" aria-hidden="true"></span>
                        <h3 class="card-title mt-4" data-phrase="Playlists"></h3>
                    </div></a
                >
            </div>
            <div class="col-12 sm:col-6 xl:col-4">
                <a href="#" class="card bg-secondary h-100 text-decoration-none" data-href='{"cmd": "appGoto", "options": [{"view": "LibraryFilesystem"}]}'
                    ><div class="card-body">
                        <span class="myMPDicon myMPDiconLg bi bi-folder" aria-hidden="true"></span>
                        <h3 class="card-title mt-4" data-phrase="Filesystem"></h3>
                    </div></a
                >
            </div>
        </div>
    </div>
</div>
