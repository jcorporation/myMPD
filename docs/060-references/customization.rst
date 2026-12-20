Customization
=============

Custom CSS and JavaScript
-------------------------

You can define custom CSS and JavaScript to further customize the
frontend. The files are read at startup and are cached by the service
worker.

==================================== ==================================================
FILE                                 DESCRIPTION
==================================== ==================================================
``/var/lib/mympd/config/custom_css`` User defined CSS, served as ``/custom.css``.
``/var/lib/mympd/config/custom_js``  User defined JavaScript, served as ``/custom.js``.
==================================== ==================================================

Restart myMPD after editing the files.

Custom navbar icons
-------------------

The navbar icons can be customized. You must edit the file
``/var/lib/mympd/state/navbar_icons`` and restart myMPD. It must be a
valid JSON array.

+-----------------+----------------------------------------------------------+
| FIELD           | DESCRIPTION                                              |
+=================+==========================================================+
| id              | Stable navbar ID used for active-view highlighting.      |
+-----------------+----------------------------------------------------------+
| ligature        | The same as for home icons from `Material Icons`_.       |
+-----------------+----------------------------------------------------------+
| title           | Title of the icon (will be translated).                  |
+-----------------+----------------------------------------------------------+
| view            | Flat route ID opened when the icon is clicked.           |
+-----------------+----------------------------------------------------------+
| profile         | Optional saved profile for the view; ``"Default"`` selects the reserved default layout profile. |
+-----------------+----------------------------------------------------------+
| contextMenu     | Optional context-menu group: Browse, Queue, Playback.    |
+-----------------+----------------------------------------------------------+
| badgeQueueItems | Set to true to show the current queue item count.        |
+-----------------+----------------------------------------------------------+

.. _Material Icons: https://fonts.google.com/icons?selected=Material+Icons&icon.style=Filled

Default navbar definition:

.. code:: json

   [
     {
       "id": "Home",
       "ligature": "home",
       "title": "Home",
       "view": "Home"
     },
     {
       "id": "Playback",
       "ligature": "equalizer",
       "title": "Playback",
       "contextMenu": "Playback",
       "view": "Playback"
     },
     {
       "id": "Queue",
       "ligature": "queue_music",
       "title":"Queue",
       "contextMenu": "Queue",
       "badgeQueueItems": true,
       "view": "QueueCurrent"
     },
     {
       "id": "Browse",
       "ligature": "library_music",
       "title":"Browse",
       "contextMenu": "Browse",
       "view": "BrowseDatabaseAlbumList"
     },
     {
       "id": "Search",
       "ligature": "search",
       "title": "Search",
       "view": "Search"
     }
   ]

Available flat view IDs
-----------------------

- Home
- Playback
- Search
- QueueCurrent
- QueueLastPlayed
- QueueJukeboxSong
- QueueJukeboxAlbum
- BrowseFilesystem
- BrowsePlaylistList
- BrowsePlaylistDetail
- BrowseDatabaseTagList
- BrowseDatabaseAlbumList
- BrowseDatabaseAlbumDetail
- BrowseRadioFavorites
- BrowseRadioWebradiodb

Some examples
~~~~~~~~~~~~~

.. code:: json

   [
     {
       "id": "BrowseFilesystem",
       "ligature": "library_music",
       "title": "Browse",
       "contextMenu": "Browse",
       "view": "BrowseFilesystem",
       "profile": "Compact"
     },
     {
       "id": "BrowseRadio",
       "ligature": "radio",
       "title": "Radio Favorites",
       "contextMenu": "Browse",
       "view": "BrowseRadioFavorites"
     }
   ]
