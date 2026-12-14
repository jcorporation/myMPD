mympd-script
============

``mympd-script`` is a small command line utility to execute myMPD scripts.

``Key=Value`` parameters can be used to fill the arguments table in the Lua script.

.. code:: sh

   # execute test.lua script with key1=value1 argument
   mympd-script https://localhost default test key1=value1
