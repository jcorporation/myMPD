<dialog class="dialog dialog-lg" id="modalMaintenance" tabindex="-1" aria-labelledby="modalMaintenanceDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalMaintenanceDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-tools"></span> <span data-phrase="Maintenance"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <div class="dialog-body">
        <div class="mb-5 row">
            <span id="modalMaintenanceDatabaseLabel" class="sm:col-4 col-form-label" data-phrase="MPD Database"></span>
            <div class="sm:col-8" role="group" aria-labelledby="modalMaintenanceDatabaseLabel">
                <button type="button" class="btn-solid theme-secondary myMPDbtnCleanup me-3" data-href='{"cmd": "updateDB", "options": ["", false, "target"]}' data-phrase="Update"></button>
                <button type="button" class="btn-solid theme-secondary myMPDbtnCleanup" data-href='{"cmd": "updateDB", "options": ["", true, "target"]}' data-phrase="Rescan"></button>
            </div>
        </div>
        <hr />
        <div class="mb-5 row">
            <span id="modalMaintenanceCachesLabel" class="sm:col-4 col-form-label" data-phrase="myMPD Caches"></span>
            <div class="sm:col-8" role="group" aria-labelledby="modalMaintenanceCachesLabel">
                <button type="button" class="btn-solid theme-secondary myMPDbtnCleanup me-3" data-href='{"cmd": "updateCaches", "options": [false, "target"]}' data-phrase="Update"></button>
                <button type="button" class="btn-solid theme-secondary myMPDbtnCleanup" data-href='{"cmd": "updateCaches", "options": [true, "target"]}' data-phrase="Force update"></button>
            </div>
        </div>
        <div class="mb-5 row">
            <span id="modalMaintenanceDiskCacheLabel" class="sm:col-4 col-form-label" data-phrase="Disk cache"></span>
            <div class="sm:col-8" role="group" aria-labelledby="modalMaintenanceDiskCacheLabel">
                <button
                    type="button"
                    class="btn-solid theme-secondary myMPDbtnCleanup me-3 myMPDprotected bi bi-lock"
                    data-href='{"cmd": "cropDiskcache", "options": ["target"]}'
                    data-phrase="Crop"
                ></button>
                <button
                    type="button"
                    class="btn-solid theme-secondary myMPDbtnCleanup myMPDprotected bi bi-lock"
                    data-href='{"cmd": "clearDiskcache", "options": ["target"]}'
                    data-phrase="Clear"
                ></button>
            </div>
        </div>
        <hr />
        <div class="mb-5 row">
            <span id="modalMaintenanceWebradioDbLabel" class="sm:col-4 col-form-label" data-phrase="WebradioDB"></span>
            <div class="sm:col-8" role="group" aria-labelledby="modalMaintenanceWebradioDbLabel">
                <button
                    type="button"
                    class="btn-solid theme-secondary myMPDbtnCleanup me-3"
                    data-href='{"cmd": "updateWebradioDB", "options": [false, "target"]}'
                    data-phrase="Update"
                ></button>
                <button
                    type="button"
                    class="btn-solid theme-secondary myMPDbtnCleanup"
                    data-href='{"cmd": "updateWebradioDB", "options": [true, "target"]}'
                    data-phrase="Force update"
                ></button>
            </div>
        </div>
        <hr />
        <div class="myMPDfeatPlaylists">
            <div class="mb-5 row">
                <span id="modalMaintenanceSmartPlaylistsLabel" class="sm:col-4 col-form-label" data-phrase="Smart playlists"></span>
                <div class="sm:col-8" role="group" aria-labelledby="modalMaintenanceSmartPlaylistsLabel">
                    <button
                        type="button"
                        class="btn-solid theme-secondary myMPDbtnCleanup me-3"
                        data-href='{"cmd": "updateSmartPlaylists", "options": [false, "target"]}'
                        data-phrase="Update"
                    ></button>
                    <button
                        type="button"
                        class="btn-solid theme-secondary myMPDbtnCleanup"
                        data-href='{"cmd": "updateSmartPlaylists", "options": [true, "target"]}'
                        data-phrase="Force update"
                    ></button>
                </div>
            </div>
            <div class="mb-5 row">
                <span id="modalMaintenanceValidatePlaylistsLabel" class="sm:col-4 col-form-label" data-phrase="Validate playlists"></span>
                <div class="sm:col-8" role="group" aria-labelledby="modalMaintenanceValidatePlaylistsLabel">
                    <button
                        type="button"
                        class="btn-solid theme-secondary myMPDbtnCleanup me-3"
                        data-href='{"cmd": "validatePlaylists", "options": [true, "target"]}'
                        data-phrase="Validate"
                    ></button>
                    <button
                        type="button"
                        class="btn-solid theme-secondary myMPDbtnCleanup"
                        data-href='{"cmd": "dedupPlaylists", "options": [true, "target"]}'
                        data-phrase="Deduplicate"
                    ></button>
                </div>
            </div>
            <div class="mb-5 row">
                <span id="modalMaintenanceDeletePlaylistsLabel" class="sm:col-4 col-form-label" data-phrase="Delete playlists"></span>
                <div class="sm:col-8" role="group" aria-labelledby="modalMaintenanceDeletePlaylistsLabel">
                    <div class="input-group">
                        <select id="modalMaintenancePlistTypeInput" class="form-control" data-title-phrase="Delete playlists">
                            <option value="deleteEmptyPlaylists" data-phrase="Delete empty playlists"></option>
                            <option value="deleteSmartPlaylists" data-phrase="Delete all smart playlists"></option>
                            <option value="deleteAllPlaylists" data-phrase="Delete all playlists"></option>
                        </select>
                        <button data-href='{"cmd": "deletePlaylists", "options": ["target"]}' type="button" class="btn-solid theme-secondary myMPDprotected bi bi-lock" data-phrase="Delete"></button>
                    </div>
                </div>
            </div>
        </div>
        <hr />
        <div class="mb-5 row">
            <label class="sm:col-4 col-form-label" for="modalMaintenanceLoglevelInput"
                ><span data-phrase="Loglevel"></span><small class="myMPDicon myMPDiconSm ms-1 bi bi-hourglass-bottom" data-title-phrase="Temporary setting"></small></label
            >
            <div class="sm:col-8">
                <div class="input-group">
                    <select id="modalMaintenanceLoglevelInput" class="form-control" data-title-phrase="Loglevel"></select>
                    <button type="button" class="btn-solid theme-secondary myMPDprotected bi bi-lock" data-href='{"cmd": "setLoglevel", "options": ["target"]}' data-phrase="Set"></button>
                </div>
            </div>
        </div>
        <hr />
        <div class="mb-5 row">
            <span id="modalMaintenanceReloadLabel" class="sm:col-4 col-form-label" data-phrase="Clear app cache and reload"></span>
            <div class="sm:col-8" role="group" aria-labelledby="modalMaintenanceReloadLabel">
                <button type="button" class="btn-solid theme-secondary myMPDbtnCleanup" data-href='{"cmd": "clearAndReload", "options": []}' data-phrase="Reload"></button>
            </div>
        </div>
        <hr />
        <div class="mb-5 row">
            <span id="modalMaintenanceCleanupPartitionsLabel" class="sm:col-4 col-form-label" data-phrase="Cleanup obsolete partition config"></span>
            <div class="sm:col-8" role="group" aria-labelledby="modalMaintenanceCleanupPartitionsLabel">
                <button type="button" class="btn-solid theme-secondary myMPDbtnCleanup" data-href='{"cmd": "cleanupPartitions", "options": ["target"]}' data-phrase="Cleanup"></button>
            </div>
        </div>
    </div>
</dialog>
