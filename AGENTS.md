# Agent notes

- Treat all files under `dist/` as read-only. Do not edit or reformat bundled/vendor code there; make project-specific changes in `src/` or configuration instead.
- The bundled SDS `sdsnew()` and `sdsdup()` functions abort on allocation failure; they do not return `NULL`. Do not add `NULL` checks to treat allocation failure from these functions as recoverable.
- The allocation helpers in `src/lib/mem.h` (`malloc_assert`, `malloc_assert_count`, `calloc_assert`, `realloc_assert`, and `realloc_assert_count`) log and abort on allocation failure; they never return `NULL` for that failure. The counted helpers also abort for zero-sized requests and multiplication overflow. Do not add recoverable allocation-failure handling around these helpers. Bundled aliases such as `s_malloc`, `s_realloc`, `rax_malloc`, `rax_realloc`, and `MPACK_MALLOC` use the same fatal helpers.
