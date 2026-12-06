# Agent notes

- Treat all files under `dist/` as read-only. Do not edit or reformat bundled/vendor code there; make project-specific changes in `src/` or configuration instead.
- Keep includes minimal and direct: remove unused includes, and in headers prefer forward declarations when only pointers to a struct/type are needed. Do not include libmpdclient headers directly; use `src/lib/mpdclient.h` exclusively as the project entry point for libmpdclient declarations. Its `#include "src/lib/mpdclient_compat.h"` is intentional and must be retained to provide the project’s compatibility declarations.
- The bundled SDS `sdsnew()` and `sdsdup()` functions abort on allocation failure; they do not return `NULL`. Do not add `NULL` checks to treat allocation failure from these functions as recoverable.
- The allocation helpers in `src/lib/mem.h` (`malloc_assert`, `malloc_assert_count`, `calloc_assert`, `realloc_assert`, and `realloc_assert_count`) log and abort on allocation failure; they never return `NULL` for that failure. The counted helpers also abort for zero-sized requests and multiplication overflow. Do not add recoverable allocation-failure handling around these helpers. Bundled aliases such as `s_malloc`, `s_realloc`, `rax_malloc`, `rax_realloc`, and `MPACK_MALLOC` use the same fatal helpers.
- Use `./build.sh test` to build and run the test suite with LIBASAN enabled.
- Use `./build.sh debug` to build a debug version of myMPD.
- Use `./build.sh release` to build a release version of myMPD.
- Use `./build.sh lint` to lint javascript, html and css files.
- Use `./build.sh check` to run the static analyzer clang-tidy.
