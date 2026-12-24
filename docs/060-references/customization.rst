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
