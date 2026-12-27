<dialog class="dialog dialog-lg dialog-scrollable" id="modalNotifications" tabindex="-1" aria-labelledby="modalNotificationsDialogTitle">
    <h2 class="visually-hidden" id="modalNotificationsDialogTitle" data-phrase="Notifications"></h2>
    <div class="dialog-header pb-0">
        <ul class="nav nav-tabs border-bottom-0">
            <li class="nav-item">
                <a id="modalNotificationsMessagesTab" class="nav-link active" href="#modalNotificationsMessagesTabPane" data-bs-toggle="tab" data-height="true" data-phrase="Notifications" aria-controls="modalNotificationsMessagesTabPane"></a>
            </li>
            <li class="nav-item">
                <a id="modalNotificationsLogsTab" class="nav-link" href="#modalNotificationsLogsTabPane" data-bs-toggle="tab" data-height="true" data-phrase="Logs" aria-controls="modalNotificationsLogsTabPane"></a>
            </li>
        </ul>
        <button type="button" class="btn-close" data-title-phrase="Close" data-bs-dismiss="dialog"></button>
    </div>
    <div class="dialog-body">
        <div class="tab-content">
            <div class="tab-pane active" id="modalNotificationsMessagesTabPane" role="tabpanel" aria-labelledby="modalNotificationsMessagesTab">
                <div class="table-responsive">
                    <table id="modalNotificationsMessagesList" class="table">
                        <thead>
                            <tr>
                                <th data-phrase="Timestamp"></th>
                                <th data-phrase="Facility"></th>
                                <th>#</th>
                                <th data-phrase="Message"></th>
                            </tr>
                        </thead>
                        <tbody></tbody>
                    </table>
                </div>
            </div>
            <div class="tab-pane" id="modalNotificationsLogsTabPane" role="tabpanel" aria-labelledby="modalNotificationsLogsTab">
                <div class="table-responsive">
                    <table id="modalNotificationsLogsList" class="table">
                        <thead>
                            <tr>
                                <th data-phrase="Timestamp"></th>
                                <th data-phrase="Loglevel"></th>
                                <th data-phrase="Message"></th>
                            </tr>
                        </thead>
                        <tbody></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
    <div class="dialog-footer justify-content-between">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog" data-phrase="Close"></button>
        <div>
            <select class="form-control" id="modalNotificationsSeveritySelect"></select>
        </div>
        <div>
            <button type="button" class="btn-solid theme-secondary me-3" data-href='{"cmd": "refreshMessages", "options": ["target"]}' data-phrase="Refresh"></button>
            <button type="button" class="btn-solid theme-secondary" data-href='{"cmd": "clearMessages", "options": ["target"]}' data-phrase="Clear"></button>
        </div>
    </div>
</dialog>
