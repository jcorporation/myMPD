/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "src/mympd_api/overview.h"

#include "src/lib/filehandler.h"
#include "src/lib/json/json_query.h"
#include "src/lib/list/list.h"
#include "src/lib/sds/sds_extras.h"

#include "dist/utest/utest.h"

#include <string.h>
#include <stdlib.h>
#include <sys/stat.h>
#include <unistd.h>

UTEST(overview, items_are_scoped_ordered_and_keep_request_id) {
    struct t_list pages;
    list_init(&pages);
    sds first = sdsnew("{\"type\":\"shortcut\",\"target\":\"albums\"}");
    sds second = sdsnew("{\"type\":\"widget\",\"target\":\"recent\"}");
    sds playback = sdsnew("{\"type\":\"shortcut\",\"target\":\"now-playing\"}");
    ASSERT_TRUE(mympd_api_overview_item_save(&pages, "library", false, 0, first));
    ASSERT_TRUE(mympd_api_overview_item_save(&pages, "library", false, 0, second));
    ASSERT_TRUE(mympd_api_overview_item_save(&pages, "playback", false, 0, playback));
    ASSERT_TRUE(mympd_api_overview_item_move(&pages, "library", 0, 1));

    sds response = mympd_api_overview_item_list(&pages, "library", sdsempty(), 37, 0, 99);
    ASSERT_TRUE(strstr(response, "\"id\":37") != NULL);
    ASSERT_TRUE(strstr(response, "\"pageId\":\"library\"") != NULL);
    ASSERT_TRUE(strstr(response, "\"initialized\":true") != NULL);
    const char *recent = strstr(response, "recent");
    const char *albums = strstr(response, "albums");
    ASSERT_TRUE(recent != NULL && albums != NULL && recent < albums);
    ASSERT_TRUE(strstr(response, "now-playing") == NULL);
    FREE_SDS(response);

    response = mympd_api_overview_item_get(&pages, "playback", sdsempty(), 52, 0);
    ASSERT_TRUE(strstr(response, "\"id\":52") != NULL);
    ASSERT_TRUE(strstr(response, "now-playing") != NULL);
    FREE_SDS(response);

    response = mympd_api_overview_item_list(&pages, "future-page", sdsempty(), 71, 0, 10);
    ASSERT_TRUE(strstr(response, "\"id\":71") != NULL);
    ASSERT_TRUE(strstr(response, "\"initialized\":false") != NULL);
    ASSERT_TRUE(strstr(response, "\"data\":[]") != NULL);
    FREE_SDS(response);

    sds empty_item = sdsnew("{\"type\":\"shortcut\"}");
    ASSERT_TRUE(mympd_api_overview_item_save(&pages, "empty-layout", false, 0, empty_item));
    ASSERT_TRUE(mympd_api_overview_item_delete(&pages, "empty-layout", 0));
    response = mympd_api_overview_item_list(&pages, "empty-layout", sdsempty(), 72, 0, 10);
    ASSERT_TRUE(strstr(response, "\"initialized\":true") != NULL);
    ASSERT_TRUE(strstr(response, "\"data\":[]") != NULL);
    FREE_SDS(response);
    FREE_SDS(empty_item);
    FREE_SDS(first);
    FREE_SDS(second);
    FREE_SDS(playback);
    mympd_api_overview_pages_clear(&pages);
}

UTEST(overview, page_init_is_atomic_and_preserves_existing_empty_pages) {
    struct t_list pages;
    list_init(&pages);
    struct t_json_parse_error parse_error;
    json_parse_error_init(&parse_error);
    bool created = false;

    sds defaults = sdsnew("{\"params\":{\"items\":[{\"type\":\"shortcut\",\"target\":\"albums\"},{\"type\":\"widget\",\"target\":\"recent\"}]}}");
    ASSERT_TRUE(mympd_api_overview_page_init(&pages, "library", defaults, &parse_error, &created));
    ASSERT_TRUE(created);
    sds response = mympd_api_overview_page_init_response(&pages, "library", sdsempty(), 91);
    ASSERT_TRUE(strstr(response, "\"id\":91") != NULL);
    ASSERT_TRUE(strstr(response, "MYMPD_API_OVERVIEW_PAGE_INIT") != NULL);
    ASSERT_TRUE(strstr(response, "\"initialized\":true") != NULL);
    const char *albums = strstr(response, "albums");
    const char *recent = strstr(response, "recent");
    ASSERT_TRUE(albums != NULL && recent != NULL && albums < recent);
    FREE_SDS(response);

    sds alternate_defaults = sdsnew("{\"params\":{\"items\":[{\"type\":\"shortcut\",\"target\":\"overwrite\"}]}}");
    ASSERT_TRUE(mympd_api_overview_page_init(&pages, "library", alternate_defaults,
        &parse_error, &created));
    ASSERT_FALSE(created);
    response = mympd_api_overview_page_init_response(&pages, "library", sdsempty(), 94);
    ASSERT_TRUE(strstr(response, "albums") != NULL);
    ASSERT_TRUE(strstr(response, "recent") != NULL);
    ASSERT_TRUE(strstr(response, "overwrite") == NULL);
    FREE_SDS(response);

    sds empty_defaults = sdsnew("{\"params\":{\"items\":[]}}");
    ASSERT_TRUE(mympd_api_overview_page_init(&pages, "intentionally-empty", empty_defaults,
        &parse_error, &created));
    ASSERT_TRUE(created);
    response = mympd_api_overview_page_init_response(&pages, "intentionally-empty", sdsempty(), 92);
    ASSERT_TRUE(strstr(response, "\"initialized\":true") != NULL);
    ASSERT_TRUE(strstr(response, "\"data\":[]") != NULL);
    FREE_SDS(response);

    ASSERT_TRUE(mympd_api_overview_page_init(&pages, "intentionally-empty", defaults,
        &parse_error, &created));
    ASSERT_FALSE(created);
    response = mympd_api_overview_page_init_response(&pages, "intentionally-empty", sdsempty(), 93);
    ASSERT_TRUE(strstr(response, "\"initialized\":true") != NULL);
    ASSERT_TRUE(strstr(response, "\"data\":[]") != NULL);
    ASSERT_TRUE(strstr(response, "albums") == NULL);
    FREE_SDS(response);

    sds invalid = sdsnew("{\"params\":{\"items\":[{\"type\":\"shortcut\"},{\"target\":\"missing-type\"}]}}");
    ASSERT_FALSE(mympd_api_overview_page_init(&pages, "invalid-page", invalid, &parse_error, &created));
    ASSERT_FALSE(created);
    ASSERT_TRUE(mympd_api_overview_page_get(&pages, "invalid-page", false) == NULL);

    json_parse_error_clear(&parse_error);
    FREE_SDS(defaults);
    FREE_SDS(alternate_defaults);
    FREE_SDS(empty_defaults);
    FREE_SDS(invalid);
    mympd_api_overview_pages_clear(&pages);
}

UTEST(overview, page_remove_rolls_back_created_page) {
    struct t_list pages;
    list_init(&pages);
    struct t_json_parse_error parse_error;
    json_parse_error_init(&parse_error);
    bool created = false;
    sds defaults = sdsnew("{\"params\":{\"items\":[{\"type\":\"shortcut\",\"target\":\"albums\"}]}}");
    ASSERT_TRUE(mympd_api_overview_page_init(&pages, "rollback", defaults, &parse_error, &created));
    ASSERT_TRUE(created);

    mympd_api_overview_page_remove(&pages, "rollback");
    ASSERT_TRUE(mympd_api_overview_page_get(&pages, "rollback", false) == NULL);
    sds response = mympd_api_overview_page_init_response(&pages, "rollback", sdsempty(), 95);
    ASSERT_TRUE(strstr(response, "\"initialized\":false") != NULL);
    FREE_SDS(response);

    json_parse_error_clear(&parse_error);
    FREE_SDS(defaults);
    mympd_api_overview_pages_clear(&pages);
}

UTEST(overview, state_file_roundtrip_keeps_pages_and_order) {
    char tempdir[] = "/tmp/mympd-overview-test-XXXXXX";
    ASSERT_TRUE(mkdtemp(tempdir) != NULL);
    sds workdir = sdsnew(tempdir);
    struct t_list pages;
    list_init(&pages);
    sds first = sdsnew("{\"type\":\"shortcut\",\"target\":\"one\"}");
    sds second = sdsnew("{\"type\":\"future\",\"target\":\"two\"}");
    ASSERT_TRUE(mympd_api_overview_item_save(&pages, "library", false, 0, first));
    ASSERT_TRUE(mympd_api_overview_item_save(&pages, "library", false, 0, second));
    ASSERT_TRUE(mympd_api_overview_item_save(&pages, "playback", false, 0, first));
    ASSERT_TRUE(mympd_api_overview_file_save(&pages, workdir));

    struct t_list restored;
    list_init(&restored);
    ASSERT_TRUE(mympd_api_overview_file_read(&restored, workdir));
    sds response = mympd_api_overview_item_list(&restored, "library", sdsempty(), 83, 0, 99);
    const char *two = strstr(response, "two");
    const char *one = strstr(response, "one");
    ASSERT_TRUE(one != NULL && two != NULL && one < two);
    ASSERT_TRUE(strstr(response, "playback") == NULL);
    FREE_SDS(response);

    sds filepath = sdscatfmt(sdsempty(), "%S/state/%s", workdir, FILENAME_OVERVIEW);
    ASSERT_EQ(unlink(filepath), 0);
    FREE_SDS(filepath);
    sds state_dir = sdscatfmt(sdsempty(), "%S/state", workdir);
    ASSERT_EQ(rmdir(state_dir), 0);
    FREE_SDS(state_dir);
    ASSERT_EQ(rmdir(tempdir), 0);
    FREE_SDS(first);
    FREE_SDS(second);
    FREE_SDS(workdir);
    mympd_api_overview_pages_clear(&pages);
    mympd_api_overview_pages_clear(&restored);
}

UTEST(overview, state_file_read_skips_invalid_records) {
    char tempdir[] = "/tmp/mympd-overview-invalid-test-XXXXXX";
    ASSERT_TRUE(mkdtemp(tempdir) != NULL);
    sds workdir = sdsnew(tempdir);
    sds state_dir = sdscatfmt(sdsempty(), "%S/state", workdir);
    ASSERT_EQ(mkdir(state_dir, 0770), 0);
    sds filepath = sdscatfmt(sdsempty(), "%S/%s", state_dir, FILENAME_OVERVIEW);
    const char *content = "{\"pageId\":\"library\",\"item\":{\"type\":\"shortcut\",\"target\":\"albums\"}}\n"
        "not json\n"
        "\n"
        "{\"item\":{\"type\":\"shortcut\",\"target\":\"missing-page\"}}\n"
        "{\"pageId\":\"library\",\"item\":{\"type\":\"widget\",\"target\":\"recent\"}}\n";
    ASSERT_TRUE(write_data_to_file(filepath, content, strlen(content)));

    struct t_list restored;
    list_init(&restored);
    ASSERT_TRUE(mympd_api_overview_file_read(&restored, workdir));
    sds response = mympd_api_overview_item_list(&restored, "library", sdsempty(), 84, 0, 99);
    const char *albums = strstr(response, "albums");
    const char *recent = strstr(response, "recent");
    ASSERT_TRUE(albums != NULL && recent != NULL && albums < recent);
    ASSERT_TRUE(strstr(response, "missing-page") == NULL);
    ASSERT_TRUE(mympd_api_overview_page_get(&restored, "missing-page", false) == NULL);
    FREE_SDS(response);

    ASSERT_EQ(unlink(filepath), 0);
    FREE_SDS(filepath);
    ASSERT_EQ(rmdir(state_dir), 0);
    FREE_SDS(state_dir);
    ASSERT_EQ(rmdir(tempdir), 0);
    FREE_SDS(workdir);
    mympd_api_overview_pages_clear(&restored);
}
