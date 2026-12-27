<dialog class="dialog dialog-lg" id="modalAbout" tabindex="-1" aria-labelledby="modalAboutDialogTitle">
    <h2 class="visually-hidden" id="modalAboutDialogTitle" data-phrase="About"></h2>
    <div class="dialog-header pb-0">
        <ul class="nav nav-tabs border-bottom-0">
            <li class="nav-item">
                <a class="nav-link active myMPDalwaysEnabled" href="#modalAboutTabAbout" data-bs-toggle="tab" data-height="true" data-phrase="About" id="modalAboutTabAboutTab" aria-controls="modalAboutTabAbout"></a>
            </li>
            <li class="nav-item">
                <a class="nav-link myMPDalwaysEnabled" href="#modalAboutTabShortcuts" data-bs-toggle="tab" data-height="true" data-phrase="Shortcuts" id="modalAboutTabShortcutsTab" aria-controls="modalAboutTabShortcuts"></a>
            </li>
        </ul>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div class="tab-pane active" id="modalAboutTabAbout" role="tabpanel" aria-labelledby="modalAboutTabAboutTab">
                <h4 class="mb-5">
                    <svg class="me-3" viewBox="0 0 8.4666665 8.4666669" xmlns="http://www.w3.org/2000/svg">
                        <ellipse class="myMPDlogoBg" cx="4.2333" cy="4.2333" rx="4.2333" ry="4.2333" fill="#28a745" />
                        <use href="#myMPDLogoForeground" />
                    </svg>myMPD
                </h4>
                <ul>
                    <li><span data-phrase="Version"></span>: <span id="modalAboutMympdVersion"></span></li>
                    <li>
                        <span data-phrase="License"></span>:
                        <a class="myMPDhighlight myMPDexternal bi bi-box-arrow-up-right" target="_blank" rel="noreferrer noopener" href="https://github.com/jcorporation/myMPD/blob/master/LICENSE.md">GPLv3</a>
                    </li>
                    <li>
                        <span data-phrase="Homepage"></span>:
                        <a class="myMPDhighlight myMPDexternal bi bi-box-arrow-up-right" target="_blank" rel="noreferrer noopener" href="https://github.com/jcorporation/mympd">https://github.com/jcorporation/mympd</a>
                    </li>
                    <li>
                        <a
                            target="_blank"
                            rel="noreferrer noopener"
                            href="https://github.com/jcorporation/myMPD/discussions/167"
                            class="myMPDhighlight myMPDexternal bi bi-box-arrow-up-right"
                            data-phrase="Help to improve myMPD"
                        ></a>
                    </li>
                    <li>
                        <a
                            target="_blank"
                            rel="noreferrer noopener"
                            href="https://github.com/jcorporation/myMPD/issues/new?template=bug_report.md"
                            class="myMPDhighlight myMPDexternal bi bi-box-arrow-up-right"
                            data-phrase="Report a bug"
                        ></a>
                    </li>
                    <li><a target="_blank" rel="noreferrer noopener" href="doc/" class="myMPDhighlight myMPDexternal bi bi-box-arrow-up-right" data-phrase="Documentation"></a></li>
                </ul>
                <!--debug-->
                <div class="alert theme-secondary bi bi-info-circle">Running in debug mode</div>
                <div class="table-responsive">
                    <table class="table">
                        <tbody>
                            <tr>
                                <td colspan="2" class="pt-5"><h5 data-phrase="Database statistics"></h5></td>
                            </tr>
                            <tr>
                                <th data-phrase="Artists">Artists</th>
                                <td id="modalAboutArtistCount"></td>
                            </tr>
                            <tr>
                                <th data-phrase="Albums"></th>
                                <td id="modalAboutAlbumCount"></td>
                            </tr>
                            <tr>
                                <th data-phrase="Songs"></th>
                                <td id="modalAboutSongCount"></td>
                            </tr>
                            <tr>
                                <th data-phrase="DB play time"></th>
                                <td id="modalAboutDbPlaytime"></td>
                            </tr>
                            <tr>
                                <th data-phrase="DB updated"></th>
                                <td id="modalAboutDbUpdated"></td>
                            </tr>
                            <tr>
                                <td colspan="2" class="pt-5"><h5 data-phrase="Playback statistics"></h5></td>
                            </tr>
                            <tr>
                                <th data-phrase="myMPD uptime"></th>
                                <td id="modalAboutMympdUptime"></td>
                            </tr>
                            <tr>
                                <th data-phrase="MPD uptime"></th>
                                <td id="modalAboutUptime"></td>
                            </tr>
                            <tr>
                                <th data-phrase="Play time"></th>
                                <td id="modalAboutPlaytime"></td>
                            </tr>
                            <tr>
                                <td colspan="2" class="pt-5"><h5>MPD</h5></td>
                            </tr>
                            <tr>
                                <th data-phrase="Connection"></th>
                                <td id="modalAboutConnection"></td>
                            </tr>
                            <tr>
                                <th data-phrase="Protocol version"></th>
                                <td id="modalAboutProtocolVersion"></td>
                            </tr>
                            <tr>
                                <th data-phrase="Libmpdclient version"></th>
                                <td id="modalAboutLibmpdclientVersion"></td>
                            </tr>
                            <tr>
                                <td colspan="2" class="pt-5"><h5 data-phrase="Webserver"></h5></td>
                            </tr>
                            <tr>
                                <th data-phrase="IP-Address"></th>
                                <td id="modalAboutWebserverIP"></td>
                            </tr>
                            <tr>
                                <th data-phrase="myMPD uri"></th>
                                <td id="modalAboutMympdUri"></td>
                            </tr>
                            <tr class="myMPDfeatCacert">
                                <th data-phrase="myMPD CA"></th>
                                <td><a class="myMPDhighlight myMPDdownload myMPDalwaysEnabled bi bi-download" href="ca.crt" target="_blank" data-phrase="Download" rel="noopener noreferrer"></a></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <div class="tab-pane" id="modalAboutTabShortcuts" role="tabpanel" aria-labelledby="modalAboutTabShortcutsTab"></div>
        </div>
    </div>
</dialog>
