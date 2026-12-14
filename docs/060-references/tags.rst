Tags
====

myMPD supports all tags provided by MPD out of the box. The tags must be enabled in MPD and also in the myMPD settings.

Following tags should be enabled for the best user experience:

- Album
- AlbumArtist / MUSICBRAINZ_ALBUMID (for support of multiartist albums)
- Artist
- Date (to group songs by albums)
- Disc (to support multidisc albums)
- Genre
- Name (to display extended playlist information)
- Title
- Track

ListenBrainz scrobbling
-----------------------

myMPD uses a Lua script for ListenBrainz scrobbling. Import the `ListenBrainz Scrobbler <https://github.com/jcorporation/mympd-scripts/blob/main/ListenBrainz/ListenBrainz-Scrobbler.lua>`__ and assign it to ``TRIGGER_MYMPD_SCROBBLE``. The trigger fires after half the track duration or four minutes, whichever comes first; see :doc:`Triggers <trigger>`.

Enable these tags in MPD and myMPD for MusicBrainz metadata:

- MUSICBRAINZ_ALBUMARTISTID
- MUSICBRAINZ_ARTISTID
- MUSICBRAINZ_RELEASETRACKID
- MUSICBRAINZ_TRACKID

I personally use `Picard <https://picard.musicbrainz.org/>`__ to tag my music files.

Important notes
---------------

- Disable the AlbumArtist tag if your music files are not tagged with it.
- If the AlbumArtist tag is not enabled, myMPD falls back to the Artist tag.
- If the AlbumArtist tag is empty, MPD and myMPD fall back to the Artist tag for filters.
- If no tags are enabled, myMPD uses the basename of the filename as title.
- ID3 tags with multiple values work only for ID3v2.4. Older versions use a separator for values in one tag, which MPD does not support.
- MPD does not support multi-value MusicBrainz ID tags: `MPD issue <https://github.com/MusicPlayerDaemon/MPD/issues/687>`__. myMPD implements a workaround and splits the MUSICBRAINZ_ARTISTID and MUSICBRAINZ_ALBUMARTISTID tags by semicolon.

Albums
------

myMPD supports two modes for handling albums.

The default is the advanced album mode. It is the preferred one, except the mpd song database is very huge. You can configure the album mode via ``/var/lib/mympd/config/album_mode``.

You can configure the tag for grouping albums by replacing the tag name in ``/var/lib/mympd/config/album_group_tag``, it defaults to ``Date``. Set it to ``Unknown`` to disable the additional grouping tag.

Advanced album mode
~~~~~~~~~~~~~~~~~~~

The album mode queries each song to build the album cache. This can take a long time, if your mpd song database is very huge.

- If available myMPD uses the MUSICBRAINZ_ALBUMID to group songs into albums, else it falls back to AlbumArtist + Album + Date.
- To support multiartist albums you must use the MUSICBRAINZ_ALBUMID tag or the AlbumArtist tag and set it e. g. to ``Various``.
- To support multiple versions of an album, you must maintain the MUSICBRAINZ_ALBUMID tag or the Date tag.
- To support multidisc albums you must use the Disc tag (numeric or in the format ``1/2``).

Simple album mode
~~~~~~~~~~~~~~~~~

The simple album mode uses a simple command to get all uniq album tags from mpd. It is faster than the advanced album mode, but does not provide the same feature set.

- myMPD uses the combination of Album + AlbumArtist + Date to identify uniq albums.
- All the advanced properties like genre, song count, album duration, etc. are not available.
