/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

#include "dist/utest/utest.h"
#include "src/lib/log.h"

#include <stdio.h>
#include <string.h>
#include <unistd.h>

UTEST(log, escape_non_printable_text) {
    FILE *capture = tmpfile();
    ASSERT_TRUE(capture != NULL);
    int saved_stdout = dup(STDOUT_FILENO);
    ASSERT_TRUE(saved_stdout >= 0);

    fflush(stdout);
    int redirect_rc = dup2(fileno(capture), STDOUT_FILENO);

    enum log_types saved_log_type = log_type;
    int saved_loglevel = loglevel;
    sds saved_thread_logname = thread_logname;
    sds saved_thread_logline = thread_logline;
    thread_logname = sdsnew("test\n");
    thread_logline = sdsempty();
    log_type = LOG_TO_STDOUT;
    loglevel = LOG_DEBUG;

    bool log_written = false;
    if (redirect_rc == STDOUT_FILENO) {
        const char message[] = "line1\nline2\r\ttab\x1b[31m \xc2\x85 \xe2\x98\xbb";
        mympd_log(LOG_INFO, "", 0, "part\r", "payload=%s zero=%c", message, '\0');
        log_written = fflush(stdout) == 0;
    }

    int restore_rc = dup2(saved_stdout, STDOUT_FILENO);
    close(saved_stdout);
    log_type = saved_log_type;
    loglevel = saved_loglevel;
    sdsfree(thread_logname);
    sdsfree(thread_logline);
    thread_logname = saved_thread_logname;
    thread_logline = saved_thread_logline;

    bool read_ok = fseek(capture, 0, SEEK_SET) == 0;
    char output[1024] = {0};
    size_t output_len = read_ok ? fread(output, 1, sizeof(output) - 1, capture) : 0;
    output[output_len] = '\0';
    fclose(capture);

    ASSERT_EQ(redirect_rc, STDOUT_FILENO);
    ASSERT_EQ(restore_rc, STDOUT_FILENO);
    ASSERT_TRUE(log_written);
    ASSERT_TRUE(read_ok);
    ASSERT_TRUE(strstr(output, "payload=line1\\nline2\\r\\ttab\\x1b[31m \\u0085 \xe2\x98\xbb zero=\\x00") != NULL);
    ASSERT_TRUE(strstr(output, "test\n") != NULL);
    ASSERT_TRUE(strstr(output, "test\\n") == NULL);
    ASSERT_TRUE(strstr(output, "\"part\r\": ") != NULL);
    ASSERT_TRUE(strstr(output, "\"part\\r\": ") == NULL);
    ASSERT_TRUE(strchr(output, '\x1b') == NULL);
    ASSERT_TRUE(strstr(output, "\xc2\x85") == NULL);
}
