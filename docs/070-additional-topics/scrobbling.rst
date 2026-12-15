Scrobbling
==========

myMPD uses scripts for scrobbling music listening data. It has no native support for scrobbling. The general flow is to import a scrobbler script and assign it to the ``TRIGGER_MYMPD_SCROBBLE`` trigger. The trigger fires after half the track duration or four minutes, whichever comes first.

Following scrobblers are available:

- `ListenBrainz <https://github.com/jcorporation/mympd-scripts/tree/main/ListenBrainz>`__
- `Maloja <https://github.com/jcorporation/mympd-scripts/tree/main/Maloja>`__
- `Last.fm <https://github.com/jcorporation/mympd-scripts/tree/main/Last.fm>`__
