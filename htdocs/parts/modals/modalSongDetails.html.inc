<dialog class="dialog dialog-lg" id="modalSongDetails" tabindex="-1" aria-labelledby="modalSongDetailsDialogTitle">
    <h2 class="visually-hidden" id="modalSongDetailsDialogTitle" data-phrase="Song details"></h2>
    <div class="dialog-header pb-0">
        <ul class="nav nav-tabs border-bottom-0">
            <li class="nav-item">
                <a class="nav-link active" href="#modalSongDetailsTabTags" data-bs-toggle="tab" data-height="true" data-phrase="Song details" id="modalSongDetailsTabTagsTab" aria-controls="modalSongDetailsTabTags"></a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="#modalSongDetailsTabPics" data-bs-toggle="tab" data-height="true" data-phrase="Pictures" id="modalSongDetailsTabPicsTab" aria-controls="modalSongDetailsTabPics"></a>
            </li>
            <li class="nav-item">
                <a class="nav-link myMPDfeatLyrics" href="#modalSongDetailsTabLyrics" data-bs-toggle="tab" data-height="true" data-phrase="Lyrics" id="modalSongDetailsTabLyricsTab" aria-controls="modalSongDetailsTabLyrics"></a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="#modalSongDetailsTabComments" data-bs-toggle="tab" data-height="true" data-phrase="Comments" id="modalSongDetailsTabCommentsTab" aria-controls="modalSongDetailsTabComments"></a>
            </li>
        </ul>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div class="tab-pane active" id="modalSongDetailsTabTags" role="tabpanel" aria-labelledby="modalSongDetailsTabTagsTab">
                <h1 class="text-break mb-7"></h1>
                <div class="row">
                    <div class="col-12 md:col-4 mb-5">
                        <div class="myMPDalbumCover myMPDcoverLoading"></div>
                        <div class="myMPDtoolbar mt-3">
                            <div class="btn-group">
                                <button data-title-phrase="Append to queue" class="btn-solid theme-secondary myMPDicon bi bi-plus-circle" data-href='{"cmd": "songDetailAddTo", "options": ["appendQueue"]}'></button>
                                <button class="btn-solid theme-secondary bi bi-chevron-expand" type="button" data-bs-toggle="menu"></button>
                                <div class="menu p-3">
                                    <div class="d-grid gap-3">
                                        <button
                                            data-phrase="Append to queue"
                                            data-href='{"cmd": "songDetailAddTo", "options": ["appendQueue"]}'
                                            type="button"
                                            class="btn-solid theme-secondary btn-sm"
                                        ></button>
                                        <button
                                            data-phrase="Append to queue and play"
                                            data-href='{"cmd": "songDetailAddTo", "options": ["appendPlayQueue"]}'
                                            type="button"
                                            class="btn-solid theme-secondary btn-sm"
                                        ></button>
                                        <button
                                            data-phrase="Insert after current playing song"
                                            data-href='{"cmd": "songDetailAddTo", "options": ["insertAfterCurrentQueue"]}'
                                            type="button"
                                            class="btn-solid theme-secondary btn-sm"
                                        ></button>
                                        <button
                                            data-phrase="Replace queue"
                                            data-href='{"cmd": "songDetailAddTo", "options": ["replaceQueue"]}'
                                            type="button"
                                            class="btn-solid theme-secondary btn-sm"
                                        ></button>
                                        <button
                                            data-phrase="Replace queue and play"
                                            data-href='{"cmd": "songDetailAddTo", "options": ["replacePlayQueue"]}'
                                            type="button"
                                            class="btn-solid theme-secondary btn-sm"
                                        ></button>
                                        <button
                                            data-phrase="Add to homescreen"
                                            data-href='{"cmd": "songDetailAddTo", "options": ["addToOverview"]}'
                                            type="button"
                                            class="btn-solid theme-secondary btn-sm"
                                        ></button>
                                    </div>
                                </div>
                            </div>
                            <div class="btn-group myMPDfeatStickers">
                                <button class="btn-solid theme-secondary myMPDicon bi bi-pin-angle" data-title-phrase="Sticker" data-href='{"cmd": "songDetailStickerEdit", "options": []}'></button>
                            </div>
                        </div>
                    </div>
                    <div class="col-12 md:col-8">
                        <div class="table-responsive">
                            <table id="modalSongDetailsTagsList" class="table">
                                <tbody></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
            <div class="tab-pane pb-5" id="modalSongDetailsTabPics" role="tabpanel" aria-labelledby="modalSongDetailsTabPicsTab"></div>
            <div class="tab-pane" id="modalSongDetailsTabLyrics" role="tabpanel" aria-labelledby="modalSongDetailsTabLyricsTab">
                <h1 class="text-break"></h1>
                <div id="modalSongDetailsTabLyricsText"></div>
            </div>
            <div class="tab-pane" id="modalSongDetailsTabComments" role="tabpanel" aria-labelledby="modalSongDetailsTabCommentsTab">
                <div class="col table-responsive">
                    <table id="modalSongDetailsCommentsList" class="table">
                        <tbody></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
    <div class="dialog-footer">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
    </div>
</dialog>
