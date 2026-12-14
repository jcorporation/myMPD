Quick start
===========

myMPD is a web client for MPD, not an MPD server. MPD must be installed, running, and configured to access your music.

1. Install myMPD using a `distribution package <010-installation/distributions>`__ if available; otherwise use a `prebuilt package <010-installation/prebuild-packages>`__. See :doc:`all installation options <010-installation/index>`.
2. Start the service on systemd systems:

   .. code-block:: sh

      sudo systemctl enable --now mympd

   For other startup methods, see :doc:`Running <030-running>`.

3. Open ``https://<host>:8443`` in a browser (use ``localhost`` on the same machine). The default certificate is signed by myMPD's local CA; import the CA from the About dialog to trust it.
4. On first startup, myMPD tries to detect a local MPD socket. If it does not connect, open **Main menu → MPD connection** and configure the socket or host and port. See :doc:`MPD connection <020-configuration/mpd-connection>`.
5. Browse the database and play a track.

If the service does not start, check ``journalctl -u mympd``. Do not run myMPD as root.
