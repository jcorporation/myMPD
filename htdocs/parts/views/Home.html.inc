<div class="container-fluid myMPDappView" id="Home">
    <div id="homeActions" class="btn-group">
        <button data-title-phrase="Homescreen" class="btn-solid btn-xs myMPDbtnTransparent myMPDicon myMPDiconSm bi bi-house-add" type="button" data-bs-toggle="menu"></button>
        <div class="menu p-3">
            <h2 class="menu-header" data-phrase="Add to homescreen"></h2>
            <div class="d-grid gap-3">
                <button data-phrase="External link" data-href='{"cmd": "addExternalLinkToHome", "options": []}' class="btn-solid theme-secondary w-100 btn-sm"></button>
                <button data-phrase="Modal shortcut" data-href='{"cmd": "addOpenModalToHome", "options": []}' class="btn-solid theme-secondary w-100 btn-sm"></button>
                <button data-phrase="Script widget" data-href='{"cmd": "addHomeWidget", "options": ["widget_script"]}' class="btn-solid theme-secondary w-100 btn-sm"></button>
                <button data-phrase="iFrame widget" data-href='{"cmd": "addHomeWidget", "options": ["widget_iframe"]}' class="btn-solid theme-secondary w-100 btn-sm"></button>
            </div>
        </div>
    </div>
    <div id="HomeContainer" class="myMPDcardsContainer myMPDscrollContainer">
        <div id="HomeList" class="myMPDgrid myMPDnoInitChilds"></div>
    </div>
</div>
