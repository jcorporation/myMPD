# Agent notes

## Workflow

- Inspect the working tree before editing and preserve user changes; do not revert unrelated modifications.
- Run the narrowest relevant validation first, then broader checks when appropriate. Available project checks are listed below.
- Prefer the simplest design that handles the demonstrated requirements; avoid extra state, abstractions, defensive branches, or synchronization without a concrete need. Keep control flow and ownership obvious.
- Do not run network-dependent dependency updates or refresh vendored assets unless explicitly requested.
- Create temporary files and generated validation output under `/tmp`, never inside the source tree.
- Treat all files under `dist/` as read-only, including outputs from scripts that normally write there. Do not edit or reformat bundled/vendor code; make project-specific changes in `src/` or configuration instead. If a requested task requires refreshed bundles, ask before writing to `dist/` or use a non-`dist/` output location.

## Translations

- Translate only text shown or sent to users, including UI text, API responses, notifications, and user-facing errors. Keep internal `MYMPD_LOG_*` messages in English and do not route them through translation helpers. For frontend translation behavior, refer to `docs/060-references/translating.rst` rather than duplicating its framework details here.
- Use the project’s existing translation mechanisms and preserve exact source wording, punctuation, placeholders, and plural forms in translation keys.
- After adding, changing, or removing user-facing text, run `./build.sh translate` and review its missing/obsolete phrase warnings.
- Treat `i18n/json/phrases.json`, `i18n/json/i18n.json`, and `docs/_includes/translating_status.md` as generated; regenerate them rather than editing by hand.
- Add phrases to `src/i18n/extra_phrases.txt` only when the extractor misses a user-facing phrase. Remove entries that are no longer used or are now extracted automatically. Keep localized JSON keys synchronized with source phrases; preserve existing translations when renaming a key.

## API and asynchronous work

- All JSON-RPC API methods are documented in `contrib/openrpc/openrpc.json`; keep it in sync when adding or changing API methods.
- Build worker responses from the originating request with `create_response(request)` so the response type, connection ID, and JSON-RPC ID are preserved.
- Ensure each async request gets at most one client response: an immediate acknowledgement or a final response, never both. Internal follow-up work must not accidentally reuse the original client response.
- Use `REQUEST_TYPE_DISCARD` for internal work that must not reply to a client.
- If a worker fails before its API handler runs (for example, during MPD connection or partition setup), return an error for the original request and perform any required internal cleanup notifications.
- Keep includes minimal and direct: remove unused includes, and in headers prefer forward declarations when only pointers to a struct/type are needed. Do not include libmpdclient headers directly; use `src/lib/mpdclient.h` exclusively as the project entry point for libmpdclient declarations. Its `#include "src/lib/mpdclient_compat.h"` is intentional and must be retained to provide the project’s compatibility declarations.
- The bundled SDS `sdsnew()` and `sdsdup()` functions abort on allocation failure; they do not return `NULL`. Do not add `NULL` checks to treat allocation failure from these functions as recoverable.
- The allocation helpers in `src/lib/mem.h` (`malloc_assert`, `malloc_assert_count`, `calloc_assert`, `realloc_assert`, and `realloc_assert_count`) log and abort on allocation failure; they never return `NULL` for that failure. The counted helpers also abort for zero-sized requests and multiplication overflow. Do not add recoverable allocation-failure handling around these helpers. Bundled aliases such as `s_malloc`, `s_realloc`, `rax_malloc`, `rax_realloc`, and `MPACK_MALLOC` use the same fatal helpers.
- Free SDS strings with `FREE_SDS()` and other pointer types with `FREE_PTR()` when the pointer should be set to `NULL`; avoid direct `sdsfree()`/`free()` calls for owned pointers.
- Use `./build.sh test` to build and run the test suite with LIBASAN enabled.
- Use `MYMPD_API_TEST_URL=https://host/api/default ./build.sh apitest` for API integration tests. Only run these against a disposable test instance; the suite mutates server state. Optional credentials/configuration belong in environment variables, never in committed test files.
- The disposable local HTTPS API test instance at `https://localhost:8443` uses a self-signed certificate. For Node API tests against that instance, prefix the command with `NODE_TLS_REJECT_UNAUTHORIZED=0`; scope this only to the test command and never disable certificate verification globally or for other hosts.
- Use `./build.sh debug` to build a debug version of myMPD.
- Use `./build.sh release` to build a release version of myMPD.
- Use `./build.sh lint` to lint JavaScript (including JSDoc), HTML and CSS files. Run it before and after modifying any frontend file under `htdocs/`; set `MYMPD_BUILDDIR` to a temporary directory when needed to avoid overwriting generated release assets.
- Use `./build.sh check` to run the static analyzer clang-tidy.
- After editing C source files, run `./build.sh api_doc <temporary-destination>` to validate the Doxygen documentation; keep generated output outside `dist/`.
