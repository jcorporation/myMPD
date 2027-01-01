# SPDX-License-Identifier: GPL-3.0-or-later
# myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
# https://github.com/jcorporation/mympd

set(MYMPD_BUILD_DIR "${PROJECT_BINARY_DIR}")
configure_file(utility.h.in "${PROJECT_BINARY_DIR}/test/utility.h")

set(TEST_SOURCES
  main.c
  utility.c
  ../src/config/cacertstore_find.c
  ../src/config/cacertstore.c
  ../src/config/cert.c
  ../src/config/config.c
  ../src/config/env.c
  ../src/config/jukebox_state.c
  ../src/config/mympd_mpd_state.c
  ../src/config/mympd_state.c
  ../src/config/partition_state.c
  ../src/config/state_files.c
  ../src/config/stickerdb_state.c
  ../src/lib/album.c
  ../src/lib/api/api.c
  ../src/lib/api/notify.c
  ../src/lib/api/request.c
  ../src/lib/api/response.c
  ../src/lib/cache/cache_disk.c
  ../src/lib/cache/cache_disk_lyrics.c
  ../src/lib/cache/cache_rax_album.c
  ../src/lib/cache/cache_rax.c
  ../src/lib/datetime.c
  ../src/lib/event.c
  ../src/lib/fields.c
  ../src/lib/filehandler.c
  ../src/lib/http_client/http_client.c
  ../src/lib/http_client/http_client_cache.c
  ../src/lib/json/json_print.c
  ../src/lib/json/json_query.c
  ../src/lib/json/json_rpc.c
  ../src/lib/jukebox.c
  ../src/lib/last_played.c
  ../src/lib/array/array.c
  ../src/lib/array/array_shuffle.c
  ../src/lib/array/array_sort.c
  ../src/lib/list/list.c
  ../src/lib/number/convert.c
  ../src/lib/number/int_array.c
  ../src/lib/list/shuffle.c
  ../src/lib/list/sort.c
  ../src/lib/log.c
  ../src/lib/mimetype.c
  ../src/lib/mem.c
  ../src/lib/mpack.c
  ../src/lib/msg_queue.c
  ../src/lib/random_xoshiro256.c
  ../src/lib/random.c
  ../src/lib/rax_extras.c
  ../src/lib/sds/sds_array.c
  ../src/lib/sds/sds_extras.c
  ../src/lib/sds/sds_file.c
  ../src/lib/sds/sds_hash.c
  ../src/lib/sds/sds_json.c
  ../src/lib/sds/sds_url.c
  ../src/lib/sds/sds_utf8.c
  ../src/lib/search/search_fuzzy.c
  ../src/lib/search/search_pcre.c
  ../src/lib/search/search.c
  ../src/lib/smartpls.c
  ../src/lib/sticker.c
  ../src/lib/timer.c
  ../src/lib/thread.c
  ../src/lib/utf8_wrapper.c
  ../src/lib/utility.c
  ../src/lib/validate.c
  ../src/lib/webradio.c
  ../src/mympd_client/connection.c
  ../src/mympd_client/database.c
  ../src/mympd_client/errorhandler.c
  ../src/mympd_client/features.c
  ../src/mympd_client/jukebox.c
  ../src/mympd_client/presets.c
  ../src/mympd_client/queue.c
  ../src/mympd_client/playlists.c
  ../src/mympd_client/random_select.c
  ../src/mympd_client/search.c
  ../src/mympd_client/shortcuts.c
  ../src/mympd_client/stickerdb/connection.c
  ../src/mympd_client/stickerdb/errorhandler.c
  ../src/mympd_client/stickerdb/internal.c
  ../src/mympd_client/stickerdb/stickerdb.c
  ../src/mympd_client/tags.c
  ../src/mympd_client/jukebox.c
  ../src/mympd_client/volume.c
  ../src/mympd_api/extra_media.c
  ../src/mympd_api/overview.c
  ../src/mympd_api/pictures.c
  ../src/mympd_api/playlists/playlists.c
  ../src/mympd_api/last_played.c
  ../src/mympd_api/jukebox.c
  ../src/mympd_api/lua_mympd_state.c
  ../src/mympd_api/requests.c
  ../src/mympd_api/settings/common.c
  ../src/mympd_api/settings/mpd.c
  ../src/mympd_api/settings/settings.c
  ../src/mympd_api/settings/views.c
  ../src/mympd_api/settings/webserver.c
  ../src/mympd_api/status.c
  ../src/mympd_api/sticker.c
  ../src/mympd_api/timer.c
  ../src/mympd_api/timer_handlers.c
  ../src/mympd_api/trigger.c
  ../src/mympd_api/queue/common.c
  ../src/mympd_api/queue/queue.c
  ../src/mympd_api/webradio.c
  ../src/scripts/events.c
  ../src/webserver/mg_user_data.c
  ../src/webserver/parser.c
  tests/test_album_cache.c
  tests/test_api.c
  tests/test_array_sort.c
  tests/test_cacertstore.c
  tests/test_cache_disk.c
  tests/test_cert.c
  tests/test_convert.c
  tests/test_datetime.c
  tests/test_env.c
  tests/test_filehandler.c
  tests/test_fields.c
  tests/test_http_client.c
  tests/test_http_client_cache.c
  tests/test_int_array.c
  tests/test_jsonprint.c
  tests/test_jsonquery.c
  tests/test_last_played.c
  tests/test_list.c
  tests/test_list_sort.c
  tests/test_list_shuffle.c
  tests/test_mimetype.c
  tests/test_mympd_queue.c
  tests/test_mympd_state.c
  tests/test_overview.c
  tests/test_pictures.c
  tests/test_playlists.c
  tests/test_radix_sort.c
  tests/test_random.c
  tests/test_sds_array.c
  tests/test_sds_extras.c
  tests/test_sds_file.c
  tests/test_sds_hash.c
  tests/test_sds_json.c
  tests/test_sds_url.c
  tests/test_sds_utf8.c
  tests/test_search.c
  tests/test_state_files.c
  tests/test_stickerdb.c
  tests/test_tags.c
  tests/test_timer.c
  tests/test_thread.c
  tests/test_utf8wrap.c
  tests/test_utility.c
  tests/test_validate.c
  tests/test_webserver_parser.c
)

if(LIBID3TAG_FOUND)
  set(TEST_SOURCES_LIBID3TAG
    ../src/webserver/lyrics_id3.c
    tests/test_lyrics_id3.c
  )
endif()
if(FLAC_FOUND)
  set(TEST_SOURCES_FLAC
  ../src/webserver/lyrics_flac.c
    tests/test_lyrics_flac.c
  )
endif()

add_executable(unit_test
  ${TEST_SOURCES}
  ${TEST_SOURCES_LIBID3TAG}
  ${TEST_SOURCES_FLAC}
)

target_include_directories(unit_test
  PRIVATE
    ${PROJECT_BINARY_DIR}
    ${PROJECT_BINARY_DIR}/test
    ${PROJECT_SOURCE_DIR}
    ${PROJECT_SOURCE_DIR}/test
)

target_compile_options(unit_test
  PRIVATE
    "-Wno-unused-function"
    "-Wno-redundant-decls"
    "-DMG_MAX_HTTP_HEADERS=50"
)

target_link_libraries(unit_test
  mpack
  mongoose
  rax
  sds
  ${UTF8PROC_LIBRARIES}
  ${CMAKE_THREAD_LIBS_INIT}
  ${MATH_LIB}
  ${OPENSSL_LIBRARIES}
  ${PCRE2_LIBRARIES}
)

if(MYMPD_EMBEDDED_LIBMPDCLIENT)
  target_link_libraries(unit_test mpdclient)
else()
  target_link_libraries(unit_test ${LIBMPDCLIENT_LIBRARIES})
endif()

# link optional dependencies
if(LIBID3TAG_FOUND)
  target_link_libraries(unit_test ${LIBID3TAG_LIBRARIES})
endif()
if(FLAC_FOUND)
  target_link_libraries(unit_test ${FLAC_LIBRARIES})
endif()

add_custom_command(TARGET unit_test PRE_BUILD
  COMMAND ${CMAKE_COMMAND} -E create_symlink
  ${CMAKE_SOURCE_DIR}/test/testfiles ${PROJECT_BINARY_DIR}/testfiles)

# define tests
list(APPEND test_categories
  "album_cache"
  "api"
  "cacertstore"
  "cache_disk"
  "cert"
  "convert"
  "datetime"
  "env"
  "filehandler"
  "fields"
  "http_client"
  "int_array"
  "jsonprint"
  "jsonquery"
  "last_played"
  "list"
  "list_sort"
  "list_shuffle"
  "m3u"
  "mimetype"
  "mympd_queue"
  "mympd_state"
  "overview"
  "pictures"
  "playlists"
  "radix_sort"
  "random"
  "sds_array"
  "sds_extras"
  "sds_file"
  "sds_hash"
  "sds_json"
  "sds_url"
  "sds_utf8"
  "search_local"
  "state_files"
  "stickerdb"
  "tags"
  "timer"
  "thread"
  "utf8wrap"
  "utility"
  "validate"
  "webserver_parser"
)

if(MYMPD_ENABLE_LUA)
  list(APPEND test_categories "scripts")
endif()

if(LIBID3TAG_FOUND)
  list(APPEND test_categories "lyrics_id3")
endif()
if(FLAC_FOUND)
  list(APPEND test_categories "lyrics_flac")
endif()

foreach(CAT IN LISTS test_categories)
  add_test(NAME "test_${CAT}" COMMAND "unit_test" "--filter=${CAT}.*")
endforeach()
