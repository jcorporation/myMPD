/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/json/json_query.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/timer.h"
#include "src/mympd_api/timer.h"
#include "src/mympd_api/timer_handlers.h"

#include <stdio.h>
#include <sys/stat.h>
#include <sys/timerfd.h>

UTEST(timer, test_timer_set_failure_keeps_fd_open) {
    int fd = mympd_timer_create(CLOCK_MONOTONIC, 0, 0);
    ASSERT_NE(fd, -1);
    ASSERT_FALSE(mympd_timer_set(fd, -1, 0));

    struct itimerspec its;
    ASSERT_EQ(timerfd_gettime(fd, &its), 0);
    mympd_timer_close(fd);
}

UTEST(timer, test_timer_replace_failure_keeps_existing_timer) {
    bool repopulate = false;
    struct t_timer_list l;
    mympd_api_timer_timerlist_init(&l);
    l.repopulate_pfds = &repopulate;

    ASSERT_TRUE(mympd_api_timer_add(&l, 10, 0, timer_handler_by_id, TIMER_ID_DISK_CACHE_CROP, NULL));
    struct t_list_node *timer = l.list.head;
    struct t_timer_node *timer_data = (struct t_timer_node *)timer->user_data;
    int fd = timer_data->fd;
    ASSERT_EQ(1, l.active);

    ASSERT_FALSE(mympd_api_timer_replace(&l, -1, 0, timer_handler_by_id, TIMER_ID_DISK_CACHE_CROP, NULL));
    ASSERT_EQ(1U, l.list.length);
    ASSERT_EQ(1, l.active);
    ASSERT_TRUE(timer == l.list.head);
    ASSERT_EQ(fd, timer_data->fd);
    struct itimerspec its;
    ASSERT_EQ(0, timerfd_gettime(fd, &its));

    mympd_api_timer_timerlist_clear(&l);
}

UTEST(timer, test_timer_add_replace_remove) {
    bool repopulate = false;
    struct t_timer_list l;
    mympd_api_timer_timerlist_init(&l);
    l.repopulate_pfds = &repopulate;
    ASSERT_EQ((unsigned)USER_TIMER_ID_START, l.last_id);

    bool rc = mympd_api_timer_add(&l, 10, 0, timer_handler_by_id, TIMER_ID_DISK_CACHE_CROP, NULL);
    ASSERT_TRUE(rc);
    ASSERT_EQ(1U, l.list.length);
    ASSERT_EQ((unsigned)USER_TIMER_ID_START, l.last_id);

    mympd_api_timer_add(&l, 10, 0, timer_handler_by_id, TIMER_ID_SMARTPLS_UPDATE, NULL);
    mympd_api_timer_add(&l, 10, 0, timer_handler_by_id, TIMER_ID_CACHES_CREATE, NULL);
    ASSERT_EQ(3U, l.list.length);
    
    rc = mympd_api_timer_replace(&l, 10, 0, timer_handler_by_id, TIMER_ID_CACHES_CREATE, NULL);
    ASSERT_TRUE(rc);
    ASSERT_EQ(3U, l.list.length);
    
    mympd_api_timer_remove(&l, TIMER_ID_CACHES_CREATE);
    ASSERT_EQ(2U, l.list.length);

    mympd_api_timer_timerlist_clear(&l);
}

UTEST(timer, test_auto_timer_id_wrap_skips_used_id) {
    bool repopulate = false;
    struct t_timer_list l;
    mympd_api_timer_timerlist_init(&l);
    l.repopulate_pfds = &repopulate;
    l.last_id = USER_TIMER_ID_MAX;

    bool rc = mympd_api_timer_add(&l, 10, 0, timer_handler_by_id, USER_TIMER_ID_MIN, NULL);
    ASSERT_TRUE(rc);

    struct t_partition_state partition_state = {0};
    partition_state.name = sdsnew(MPD_PARTITION_DEFAULT);
    sds error = sdsempty();
    sds params = sdsnew("{\"params\":{\"name\":\"auto timer\",\"enabled\":true,\"startHour\":7,\"startMinute\":0,\"action\":\"player\",\"subaction\":\"startplay\",\"preset\":\"\",\"volume\":50,\"playlist\":\"\",\"arguments\":{},\"weekdays\":[true,true,true,true,true,true,true]}}");
    struct t_timer_definition *definition = mympd_api_timer_parse(params, MPD_PARTITION_DEFAULT, NULL);
    ASSERT_TRUE(definition != NULL);

    rc = mympd_api_timer_save(&partition_state, &l, 86400, 0, definition, &error);
    ASSERT_TRUE(rc);
    ASSERT_STREQ("", error);
    ASSERT_EQ(USER_TIMER_ID_MIN + 1U, l.last_id);

    unsigned allocated_count = 0;
    struct t_list_node *current = l.list.head;
    while (current != NULL) {
        if (current->value_i == (int64_t)(USER_TIMER_ID_MIN + 1U)) {
            allocated_count++;
        }
        current = current->next;
    }
    ASSERT_EQ(1U, allocated_count);

    sdsfree(params);
    sdsfree(error);
    sdsfree(partition_state.name);
    mympd_api_timer_timerlist_clear(&l);
}

UTEST(timer, test_timer_requires_weekday) {
    struct t_json_parse_error parse_error;
    json_parse_error_init(&parse_error);
    sds request = sdsnew("{\"params\":{\"name\":\"weekday timer\",\"enabled\":true,\"startHour\":7,\"startMinute\":0,\"action\":\"player\",\"subaction\":\"startplay\",\"preset\":\"\",\"volume\":50,\"playlist\":\"\",\"arguments\":{},\"weekdays\":[false,false,false,false,false,false,false]}}");

    struct t_timer_definition *definition = mympd_api_timer_parse(request, MPD_PARTITION_DEFAULT, &parse_error);
    ASSERT_TRUE(definition == NULL);
    ASSERT_STREQ("Minimum one weekday must be selected", parse_error.message);
    ASSERT_STREQ("$.params.weekdays", parse_error.path);

    json_parse_error_clear(&parse_error);
    FREE_SDS(request);
    request = sdsnew("{\"params\":{\"name\":\"weekday timer\",\"enabled\":true,\"startHour\":7,\"startMinute\":0,\"action\":\"unknown\",\"subaction\":\"startplay\",\"preset\":\"\",\"volume\":50,\"playlist\":\"\",\"arguments\":{},\"weekdays\":[true,false,false,false,false,false,false]}}");
    definition = mympd_api_timer_parse(request, MPD_PARTITION_DEFAULT, &parse_error);
    ASSERT_TRUE(definition == NULL);
    ASSERT_STREQ("No action selected", parse_error.message);
    ASSERT_STREQ("$.params.action", parse_error.path);

    json_parse_error_clear(&parse_error);
    FREE_SDS(request);
    request = sdsnew("{\"params\":{\"name\":\"weekday timer\",\"enabled\":true,\"startHour\":7,\"startMinute\":0,\"action\":\"player\",\"subaction\":\"startplay\",\"preset\":\"\",\"volume\":50,\"playlist\":\"\",\"arguments\":{},\"weekdays\":[true,false,false,false,false,false,false]}}");
    definition = mympd_api_timer_parse(request, MPD_PARTITION_DEFAULT, &parse_error);
    ASSERT_TRUE(definition != NULL);
    ASSERT_TRUE(parse_error.message == NULL);
    ASSERT_TRUE(parse_error.path == NULL);
    definition = mympd_api_timer_free_definition(definition);
    ASSERT_TRUE(definition == NULL);

    json_parse_error_clear(&parse_error);
    FREE_SDS(request);
}

UTEST(timer, test_timer_parse_definition) {
    bool repopulate = false;
    struct t_timer_list l;
    mympd_api_timer_timerlist_init(&l);
    l.repopulate_pfds = &repopulate;
    sds e = sdsempty();
    sds s1 = sdsnew("{\"params\":{\"partition\":\"default\",\"timerid\":103,\"name\":\"example timer1\",\"interval\":86400,\"enabled\":true,\"startHour\":7,\"startMinute\":0,\"action\":\"player\",\"subaction\":\"startplay\",\"playlist\":\"test\",\"volume\":50,\"preset\":\"\",\"weekdays\":[false,false,false,false,false,true,true],\"arguments\": {\"arg1\":\"value1\"}}}");
    struct t_json_parse_error parse_error;
    json_parse_error_init(&parse_error);
    struct t_timer_definition *def1 =  mympd_api_timer_parse(s1, MPD_PARTITION_DEFAULT, &parse_error);
    ASSERT_TRUE(parse_error.message == NULL);
    bool rc = mympd_api_timer_add(&l, 10, 0, timer_handler_select, 103, def1);
    ASSERT_TRUE(rc);
    struct t_timer_node *timer_node = (struct t_timer_node *)l.list.head->user_data;
    ASSERT_STREQ("example timer1", timer_node->definition->name);

    sds s2 = sdsnew("{\"params\":{\"partition\":\"default\",\"timerid\":103,\"name\":\"example timer2\",\"interval\":86400,\"enabled\":true,\"startHour\":7,\"startMinute\":0,\"action\":\"player\",\"subaction\":\"startplay\",\"playlist\":\"\",\"volume\":50,\"preset\":\"test-preset\",\"weekdays\":[false,false,false,false,false,true,true],\"arguments\": {\"arg1\":\"value1\"}}}");
    struct t_timer_definition *def2 = mympd_api_timer_parse(s2, MPD_PARTITION_DEFAULT, &parse_error);
    ASSERT_TRUE(parse_error.message == NULL);
    rc = mympd_api_timer_replace(&l, 10, 0, timer_handler_select, 103, def2);
    ASSERT_TRUE(rc);
    timer_node = (struct t_timer_node *)l.list.head->user_data;
    ASSERT_STREQ("example timer2", timer_node->definition->name);

    ASSERT_TRUE(timer_node->definition->enabled);
    rc = mympd_api_timer_toggle(&l, 103, &e);
    ASSERT_TRUE(rc);
    ASSERT_STREQ("", e);
    ASSERT_FALSE(timer_node->definition->enabled);

    sdsfree(e);
    sdsfree(s1);
    sdsfree(s2);
    mympd_api_timer_timerlist_clear(&l);
    json_parse_error_clear(&parse_error);
}

UTEST(timer, test_timer_write_read) {
    init_testenv();
    bool repopulate = false;
    struct t_timer_list l;
    mympd_api_timer_timerlist_init(&l);
    l.repopulate_pfds = &repopulate;
    sds s1 = sdsnew("{\"params\":{\"partition\":\"default\",\"timerid\":103,\"name\":\"example timer1\",\"interval\":86400,\"enabled\":true,\"startHour\":7,\"startMinute\":0,\"action\":\"player\",\"subaction\":\"startplay\",\"playlist\":\"\",\"volume\":50,\"preset\":\"test-preset\",\"weekdays\":[false,false,false,false,false,true,true],\"arguments\": {\"arg1\":\"value1\"}}}");
    struct t_json_parse_error parse_error;
    json_parse_error_init(&parse_error);
    struct t_timer_definition *def1 =  mympd_api_timer_parse(s1, MPD_PARTITION_DEFAULT, &parse_error);
    ASSERT_TRUE(parse_error.message == NULL);
    bool rc = mympd_api_timer_add(&l, 10, 0, timer_handler_select, 103, def1);
    ASSERT_TRUE(rc);

    rc = mympd_api_timer_file_save(&l, workdir);
    ASSERT_TRUE(rc);
    mympd_api_timer_timerlist_clear(&l);

    sds timer_file = sdscatfmt(sdsempty(), "%S/%s/%s", workdir, DIR_WORK_STATE, FILENAME_TIMER);
    FILE *fp = fopen(timer_file, "a");
    ASSERT_TRUE(fp != NULL);
    ASSERT_TRUE(fputs("not valid json\n\n", fp) >= 0);
    ASSERT_EQ(fclose(fp), 0);
    FREE_SDS(timer_file);

    rc = mympd_api_timer_file_read(&l, workdir);
    ASSERT_EQ(1U, l.list.length);
    ASSERT_TRUE(rc);
    struct t_timer_node *timer_node = (struct t_timer_node *)l.list.head->user_data;
    ASSERT_STREQ("example timer1", timer_node->definition->name);

    mympd_api_timer_timerlist_clear(&l);
    sdsfree(s1);

    clean_testenv();
}
