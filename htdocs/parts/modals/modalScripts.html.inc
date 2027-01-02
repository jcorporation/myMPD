<dialog class="dialog dialog-lg" id="modalScripts" tabindex="-1" aria-labelledby="modalScriptsDialogTitle">
    <div class="dialog-header">
        <h5 class="dialog-title" id="modalScriptsDialogTitle"><span class="myMPDicon myMPDtitleIcon bi bi-code-slash"></span> <span data-phrase="Scripts"></span></h5>
        <!-- @include: parts/shared/DialogHeaderButtons.html.inc -->
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div id="modalScriptAPItab" class="tab-pane">
                <div class="mb-5">
                    <div class="row mb-5">
                        <label class="sm:col-4 col-form-label" for="modalScriptAPIcmdsInput" data-phrase="Method"></label>
                        <div class="sm:col-6">
                            <select id="modalScriptAPIcmdsInput" class="form-control"></select>
                        </div>
                        <div class="sm:col-2">
                            <button type="button" class="btn-solid theme-primary w-100" id="modalScriptAPISubmitBtn" data-phrase="Send"></button>
                        </div>
                    </div>
                    <small id="modalScriptAPIdesc"></small>
                    <hr />
                    <div id="modalScriptAPIparams"></div>
                </div>
                <div class="card border d-none" id="modalScriptAPIresult">
                    <div class="card-header pb-0">
                        <ul class="nav nav-tabs border-bottom-0">
                            <li class="nav-item">
                                <a class="nav-link active" href="#modalScriptAPIresultTab" data-bs-toggle="tab" data-height="true" data-phrase="Response" id="modalScriptAPIresultTabTab" aria-controls="modalScriptAPIresultTab"></a>
                            </li>
                            <li class="nav-item">
                                <a class="nav-link" href="#modalScriptAPIrequestTab" data-bs-toggle="tab" data-height="true" data-phrase="Request" id="modalScriptAPIrequestTabTab" aria-controls="modalScriptAPIrequestTab"></a>
                            </li>
                        </ul>
                    </div>
                    <div class="card-body">
                        <div class="tab-content">
                            <div class="tab-pane active" id="modalScriptAPIresultTab" role="tabpanel" aria-labelledby="modalScriptAPIresultTabTab">
                                <textarea rows="10" class="font-monospace form-control" id="modalScriptAPIresultText"></textarea>
                            </div>
                            <div class="tab-pane" id="modalScriptAPIrequestTab" role="tabpanel" aria-labelledby="modalScriptAPIrequestTabTab">
                                <textarea rows="10" class="font-monospace form-control" id="modalScriptAPIrequestText"></textarea>
                            </div>
                        </div>
                    </div>
                    <div class="card-footer" id="modalScriptAPIresultState" data-phrase="Result"></div>
                </div>
            </div>
            <div id="modalScriptsEditTab" class="tab-pane">
                <form id="modalScriptsForm" novalidate="novalidate">
                    <div class="row">
                        <div class="lg:col-5">
                            <div class="mb-5 row">
                                <label class="sm:col-4 col-form-label" for="modalScriptsScriptInput" data-phrase="Script name"></label>
                                <div class="sm:col-8">
                                    <input id="modalScriptsScriptInput" class="form-control" />
                                    <div class="invalid-feedback" data-phrase="Invalid script name"></div>
                                </div>
                            </div>
                            <div id="modalScriptsEditDescRow" class="mb-5 row">
                                <div class="sm:col-4"></div>
                                <div class="sm:col-8">
                                    <a id="modalScriptsEditLink" href="#" target="_blank" class="myMPDexternal myMPDhighlight bi bi-box-arrow-up-right" data-phrase="Documentation" rel="noopener noreferrer"></a>
                                </div>
                            </div>
                            <div class="mb-5 row">
                                <label class="sm:col-4 col-form-label" for="modalScriptsOrderInput" data-phrase="Order"></label>
                                <div class="sm:col-8">
                                    <input id="modalScriptsOrderInput" class="form-control" />
                                    <div class="invalid-feedback" data-phrase="Invalid script order"></div>
                                    <small class="myMPDhelp" data-phrase="helpScriptOrder"></small>
                                </div>
                            </div>
                        </div>
                        <div class="lg:col-1"></div>
                        <div class="lg:col-6">
                            <div class="mb-5 row">
                                <label class="sm:col-4 col-form-label" for="modalScriptsAddArgumentInput" data-phrase="Arguments"></label>
                                <div class="sm:col-8">
                                    <div class="input-group">
                                        <input id="modalScriptsAddArgumentInput" class="form-control" />
                                        <button type="button" class="btn-solid theme-secondary rounded-end" id="addScriptArgument" data-href='{"cmd": "addScriptArgument", "options": []}'>+</button>
                                        <div class="invalid-feedback" data-phrase="Invalid script argument"></div>
                                    </div>
                                    <select class="mt-3 form-control" id="modalScriptsArgumentsInput" size="3" data-title-phrase="Arguments"></select>
                                    <small class="myMPDhelp" data-phrase="helpScriptArguments"></small>
                                </div>
                            </div>
                        </div>
                    </div>
                </form>
                <div>
                    <div class="mb-1 border-top pt-3">
                        <div class="btn-group">
                            <button id="modalScriptsAddAPIcallBtn" data-title-phrase="Insert API call" class="btn-solid btn-sm theme-secondary myMPDicon bi bi-braces" type="button" data-bs-toggle="menu"></button>
                            <div class="menu p-3" id="modalScriptsAddAPIcallDropdown">
                                <div>
                                    <div class="input-group">
                                        <select class="form-control" id="modalScriptsAPIcallSelect" data-title-phrase="Insert API call"></select>
                                        <button type="button" class="btn-solid theme-primary myMPDicon bi bi-plus-lg" data-href='{"cmd":"addScriptAPIcall","options":["event"]}' data-title-phrase="Add"></button>
                                    </div>
                                    <div id="modalScriptsAPIdesc" class="mt-3 ps-1"></div>
                                </div>
                                <div class="mt-3 ps-1">
                                    <a
                                        target="_blank"
                                        rel="noreferrer noopener"
                                        href="https://jcorporation.github.io/myMPD/060-references/api/methods.html"
                                        class="myMPDhighlight myMPDexternal bi bi-box-arrow-up-right"
                                        data-phrase="Open documentation"
                                    ></a>
                                </div>
                            </div>
                        </div>
                        <div class="btn-group">
                            <button id="modalScriptsAddFunctionBtn" data-title-phrase="Insert function" class="btn-solid btn-sm theme-secondary myMPDicon bi bi-calculator" type="button" data-bs-toggle="menu"></button>
                            <div class="menu p-3" id="modalScriptsAddFunctionDropdown">
                                <div>
                                    <div class="input-group">
                                        <select class="form-control" id="modalScriptsFunctionSelect" data-title-phrase="Insert function"></select>
                                        <button type="button" class="btn-solid theme-primary myMPDicon bi bi-plus-lg" data-href='{"cmd":"addScriptFunction","options":["event"]}' data-title-phrase="Add"></button>
                                    </div>
                                    <div id="modalScriptsFunctionDesc" class="mt-3 ps-1"></div>
                                </div>
                            </div>
                        </div>
                        <div class="btn-group">
                            <button data-title-phrase="Validate" data-href='{"cmd":"validateScript","options":["target"]}' type="button" class="btn-solid btn-sm theme-secondary myMPDicon bi bi-check"></button>
                        </div>
                        <div class="btn-group">
                            <button
                                id="modalScriptsUpdateBtn"
                                data-title-phrase="Update"
                                data-href='{"cmd":"updateScript","options":["target"]}'
                                type="button"
                                class="btn-solid btn-sm theme-secondary myMPDicon bi bi-arrow-clockwise"
                            ></button>
                        </div>
                    </div>
                    <textarea
                        class="form-control font-monospace border-secondary"
                        id="modalScriptsContentInput"
                        form="modalScriptsForm"
                        rows="10"
                        autocomplete="off"
                        autocorrect="off"
                        autocapitalize="off"
                        spellcheck="false"
                    ></textarea>
                </div>
            </div>
            <div class="tab-pane active" id="modalScriptsListTab">
                <div class="table-responsive overflow-auto">
                    <table class="table table-hover" id="modalScriptsList">
                        <thead>
                            <tr>
                                <th data-phrase="Script"></th>
                                <th data-phrase="Order"></th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody class="myMPDclickable"></tbody>
                    </table>
                </div>
            </div>
            <div class="tab-pane active" id="modalScriptsImportTab">
                <div class="input-group">
                    <input id="modalScriptsImportSearchStr" data-is="mympd-input-clear" data-clear-event="keydown" data-placeholder-phrase="Search" class="form-control rounded-end mb-3" />
                </div>
                <ul id="modalScriptsImportList" class="list-group"></ul>
            </div>
        </div>
    </div>
    <div id="modalScriptAPIfooter" class="dialog-footer justify-content-between">
        <button data-href='{"cmd":"hideModalScriptAPItab","options":[]}' type="button" class="btn-solid theme-secondary" data-phrase="Cancel"></button>
    </div>
    <div id="modalScriptsListFooter" class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        <div>
            <button type="button" data-href='{"cmd":"showImportScript","options":["",""]}' class="btn-solid theme-primary myMPDprotected me-3 bi bi-lock" data-phrase="Import"></button>
            <button type="button" data-href='{"cmd":"showModalScriptAPItab","options":["",""]}' class="btn-solid theme-primary myMPDprotected me-3 bi bi-lock" data-phrase="API"></button>
            <button type="button" data-href='{"cmd":"showEditScript","options":["","undefined"]}' class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="New"></button>
        </div>
    </div>
    <div id="modalScriptsEditFooter" class="dialog-footer justify-content-between d-none">
        <div>
            <button data-href='{"cmd":"showListScripts","options":[]}' type="button" class="btn-solid theme-secondary me-3" data-phrase="Cancel"></button>
        </div>
        <div>
            <button type="button" data-href='{"cmd":"showModalScriptAPItab","options":["",""]}' class="btn-solid theme-primary myMPDprotected me-3 bi bi-lock" data-phrase="API"></button>
            <button form="modalScriptsForm" type="submit" class="btn-solid theme-primary myMPDprotected bi bi-lock" data-phrase="Save"></button>
        </div>
    </div>
    <div id="modalScriptsImportFooter" class="dialog-footer justify-content-between d-none">
        <button data-href='{"cmd":"showListScripts","options":[]}' type="button" class="btn-solid theme-secondary" data-phrase="Cancel"></button>
    </div>
</dialog>
