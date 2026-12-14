Scripting
=========

.. toctree::
   :glob:
   :hidden:

   functions/index.rst
   *

myMPD integrates `Lua <http://www.lua.org>`__ for scripting purposes. Scripts are executed asynchronously and can not block the main thread of myMPD. There are two types of scripts.

The first type of scripts are executed by triggers, timers or manually through the web UI. The script output is printed to STDOUT and the return value is broadcast to all connected clients in the current partition. These scripts should return a plain string or a JSON-RPC response.

- :doc:`Triggers </060-references/trigger>`

The second type of script is called by HTTP requests (``/script/<partition>/<script>``), special triggers and widgets. These scripts should return a valid HTTP response including status code, headers and body.

- :doc:`Widgets <widgets>`

Global variables
----------------

myMPD populates automatically some global variables.

myMPD uses function and variable names prefixed with ``mympd``. You should avoid this in your naming convention.

myMPD environment
~~~~~~~~~~~~~~~~~

myMPD environment variables are populated in the lua table ``mympd_env``.

+---------------------+--------+------------------------------------------------------------------------------+
| KEY                 | TYPE   | DESCRIPTION                                                                  |
+=====================+========+==============================================================================+
| ``cachedir_cover``  | string | myMPD cover cache directory                                                  |
+---------------------+--------+------------------------------------------------------------------------------+
| ``cachedir_lyrics`` | string | myMPD lyrics cache directory                                                 |
+---------------------+--------+------------------------------------------------------------------------------+
| ``cachedir_misc``   | string | myMPD misc cache directory                                                   |
+---------------------+--------+------------------------------------------------------------------------------+
| ``cachedir_thumbs`` | string | myMPD thumbs cache directory                                                 |
+---------------------+--------+------------------------------------------------------------------------------+
| ``partition``       | string | MPD partition                                                                |
+---------------------+--------+------------------------------------------------------------------------------+
| ``requestid``       | number | Jsonrpc request id                                                           |
+---------------------+--------+------------------------------------------------------------------------------+
| ``scriptevent``     | string | Script start event: ``extern``, ``http``, ``timer``, ``trigger`` or ``user`` |
+---------------------+---------------+-----------------------------------------------------------------------+
| ``scriptname``      | string | Script name                                                                  |
+---------------------+--------+------------------------------------------------------------------------------+
| ``var``             | table  | Subtable with user defined variables                                         |
+---------------------+--------+------------------------------------------------------------------------------+
| ``workdir``         | string | myMPD working directory                                                      |
+---------------------+--------+------------------------------------------------------------------------------+

Arguments
~~~~~~~~~

Script arguments are populated in the lua table ``mympd_arguments``. All arguments are of type string.

.. code:: lua

   -- return the argument named playlist
   return mympd_arguments["playlist"]

Arguments can be defined as simple names (text input field) or with typical html form element types.

+-----------------------------------+-------------------------------------------------------------------+
| DEFINITION                        | DESCRIPTION                                                       |
+===================================+===================================================================+
| ``<argument>\|text``              | Text input field.                                                 |
+-----------------------------------+-------------------------------------------------------------------+
| ``<argument>\|password``          | Password input field.                                             |
+-----------------------------------+-------------------------------------------------------------------+
| ``<argument>\|hidden``            | Hidden input field.                                               |
+-----------------------------------+-------------------------------------------------------------------+
| ``<argument>\|select;opt1;opt2;`` | Selectbox, options are separated by semicolon.                    |
+-----------------------------------+-------------------------------------------------------------------+
| ``<argument>\|checkbox``          | Simple checkbox, returns the string ``true`` if checked.          |
+-----------------------------------+-------------------------------------------------------------------+
| ``<argument>\|radio;r1;r2;r3``    | Radioboxes, returns the selected option. Options are separated by |
|                                   | semicolon.                                                        |
+-----------------------------------+-------------------------------------------------------------------+
| ``<argument>\|list;r1;r2;r3``     | List of values, returns the selected values separated by ``;;``.  |
|                                   | Values are separated by semicolon.                                |
+-----------------------------------+-------------------------------------------------------------------+

myMPD state
~~~~~~~~~~~

The mympd_state global Lua table is NOT populated automatically. You must call ``mympd.init()`` to populate it.

- :doc:`mympd.init <functions/mympd_init>`

Custom myMPD lua functions
--------------------------

myMPD provides custom lua functions through the ``mympd`` and ``json`` lua library.

- :doc:`List of all functions <functions/index>`

Lua manual
----------

- `Lua manual <https://www.lua.org/manual/5.4/>`__

Error handling and return value
-------------------------------

Lua errors are caught by myMPD, logged and displayed in the web interface. Use ``pcall`` to handle the errors yourself.

Return value handling:

- If the script does not return any value a generic ``executed successfully`` message is displayed (LOG_INFO severity).
- If the script returns a string, the string is displayed (LOG_INFO severity).
- If the script's return string starts with a curly brace ``{`` it is interpreted as a JSON-RPC response message. These messages can be created with ``mympd.jsonrpc_error`` for example.

.. code-block:: lua

   -- Return JSON-RPC error
   return mympd.jsonrpc_error("Error message")

   -- Return JSON-RPC warning
   return mympd.jsonrpc_warn("Warning message")

   -- Return info message
   return "Info message"

Example
-------

Below is a simple example. This script must be called with an argument named playlist.

Complete scripts that can be imported are in the `mympd-scripts repository <https://github.com/jcorporation/mympd-scripts>`__.

.. code-block:: lua

   -- check for the required argument
   local rc, msg = mympd.check_arguments({playlist = "notempty"})
   if rc == false then
      return mympd.jsonrpc_error(msg)
   end

   -- load a playlist
   rc, result = mympd.api("MYMPD_API_QUEUE_REPLACE_PLAYLIST", {play = false, plists = { mympd_arguments.playlist }})
   if rc == 0 then
      -- start playing
      mympd.api("MYMPD_API_PLAYER_PLAY")
      -- broadcast message to all connected myMPD clients
      return("Loaded playlist: " .. mympd_arguments.playlist)
   end
   return mympd.jsonrpc_error("Loading playlist failed: " .. result.message)

Script file format
------------------

Scripts are saved in the directory ``/var/lib/mympd/scripts`` with the
extension ``.lua``. The metadata is saved in the first line in a lua
comment as json object.

.. code-block:: lua

  -- {"name": "scriptname", "file": "category/scriptname.lua", "version": 1, "desc": "short description", "order":1,"arguments":["testarg1", "testarg2"]}

  return("Arguments are:" .. mympd_arguments.testarg1 .. mympd_arguments.testarg2)

Metadata
~~~~~~~~

+--------------+------------------------------------------------------------------------------+
| KEY          | DESCRIPTION                                                                  |
+==============+==============================================================================+
| name         | Friendly name of the script (for importing scripts).                         |
+--------------+------------------------------------------------------------------------------+
| file         | Script filename in the mympd-scripts repository.                             |
+--------------+------------------------------------------------------------------------------+
| version      | Version number of the script.                                                |
+--------------+------------------------------------------------------------------------------+
| desc         | A short description.                                                         |
+--------------+------------------------------------------------------------------------------+
| order        | Sort order of the script, 0 disables listing in main menu.                   |
+--------------+------------------------------------------------------------------------------+
| arguments    | Name of the keys for the script arguments, the GUI asks for these arguments. |
|              | Arguments are populated in a lua table called ``mympd_arguments``.           |
+--------------+------------------------------------------------------------------------------+
