Overview page items
===================

myMPD stores an ordered collection of generic items for each overview page. Page IDs
are validated strings (1–64 ASCII letters, digits, underscores, or hyphens; the first
character must be alphanumeric). There is no page allowlist, so pages such as ``home``,
``library``, and ``playback`` use the same backend API and future pages need no backend
registration.

The JSON-RPC methods are:

- ``MYMPD_API_OVERVIEW_ITEM_LIST`` and ``MYMPD_API_OVERVIEW_ITEM_GET`` to read a page's
  ordered items;
- ``MYMPD_API_OVERVIEW_PAGE_INIT`` to atomically seed defaults on first use and return
  the authoritative collection without overwriting an existing one;
- ``MYMPD_API_OVERVIEW_ITEM_SAVE``, ``MYMPD_API_OVERVIEW_ITEM_MOVE``, and
  ``MYMPD_API_OVERVIEW_ITEM_RM`` to mutate one item collection.

Every method is scoped by ``pageId``. Items are opaque JSON objects with a required
non-empty ``type`` string; item-specific properties are not interpreted by the backend.
The optional ``layout`` object is likewise generic, allowing each page to define its
own fields. A page can contain up to 99 items.

Successful changes emit the ``update_overview`` JSON-RPC notification with
``params.pageId`` identifying the changed page. Collections are persisted together in
the myMPD state directory and restored as part of the normal state lifecycle.
The OpenRPC document at ``contrib/openrpc/openrpc.json`` describes request and result
schemas for each method.
