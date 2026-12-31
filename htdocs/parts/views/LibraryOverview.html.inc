<div class="container-fluid myMPDappView d-none" id="LibraryOverview">
    <h1 class="myMPDviewTitle"><span class="myMPDicon bi bi-collection me-6" aria-hidden="true"></span><span data-phrase="Library"></span></h1>
    <div id="LibraryOverviewActions" class="btn-group myMPDoverviewActions">
        <button data-title-phrase="Add to overview" class="btn-solid btn-xs myMPDbtnTransparent myMPDicon myMPDiconSm bi bi-house-add" type="button" data-bs-toggle="menu"></button>
        <!-- @include: parts/shared/OverviewActionsMenu.html.inc -->
    </div>
    <div class="myMPDoverviewTopbar d-flex flex-wrap gap-5 mb-5"></div>
    <div id="LibraryOverviewContainer" class="myMPDcardsContainer myMPDscrollContainer">
        <div id="LibraryOverviewList" class="myMPDgrid myMPDnoInitChilds myMPDoverviewGrid"></div>
    </div>

</div>
