/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/sds/sds.h"
#include "dist/utest/utest.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/config/cert.h"
#include "src/config/state_files.h"

#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

static sds read_test_ssl_file(const char *filename) {
    sds filepath = sdscatfmt(sdsempty(), "%S/%s/%s", workdir, DIR_WORK_SSL, filename);
    int nread = 0;
    sds content = sds_getfile(sdsempty(), filepath, SSL_FILE_MAX, false, true, &nread);
    FREE_SDS(filepath);
    return content;
}

UTEST(cert, test_certificates_check) {
    init_testenv();

    sds ssl_san = sdsempty();
    certificates_check(workdir, ssl_san);
    FREE_SDS(ssl_san);
    bool rc = unlink("/tmp/mympd-test/ssl/ca.key");
    ASSERT_EQ(0, rc);
    rc = unlink("/tmp/mympd-test/ssl/ca.pem");
    ASSERT_EQ(0, rc);
    rc = unlink("/tmp/mympd-test/ssl/server.key");
    ASSERT_EQ(0, rc);
    rc = unlink("/tmp/mympd-test/ssl/server.pem");
    ASSERT_EQ(0, rc);

    clean_testenv();
}

UTEST(cert, test_server_certificate_recreated_after_ca_regeneration) {
    init_testenv();

    sds ssl_san = sdsempty();
    ASSERT_TRUE(certificates_check(workdir, ssl_san));
    sds server_cert_before = read_test_ssl_file("server.pem");
    ASSERT_GT(sdslen(server_cert_before), 0U);

    ASSERT_EQ(0, unlink("/tmp/mympd-test/ssl/ca.key"));
    ASSERT_TRUE(certificates_check(workdir, ssl_san));
    sds server_cert_after = read_test_ssl_file("server.pem");
    ASSERT_GT(sdslen(server_cert_after), 0U);
    ASSERT_NE(0, strcmp(server_cert_before, server_cert_after));

    ASSERT_TRUE(certificates_check(workdir, ssl_san));
    sds server_cert_after_reload = read_test_ssl_file("server.pem");
    ASSERT_STREQ(server_cert_after, server_cert_after_reload);

    FREE_SDS(server_cert_before);
    FREE_SDS(server_cert_after);
    FREE_SDS(server_cert_after_reload);
    FREE_SDS(ssl_san);
    clean_testenv();
}

UTEST(cert, test_server_certificate_recreated_when_private_key_mismatches) {
    init_testenv();

    sds ssl_san = sdsempty();
    ASSERT_TRUE(certificates_check(workdir, ssl_san));
    sds server_cert_before = read_test_ssl_file("server.pem");
    sds ca_key = read_test_ssl_file("ca.key");
    ASSERT_GT(sdslen(server_cert_before), 0U);
    ASSERT_GT(sdslen(ca_key), 0U);
    ASSERT_TRUE(state_file_write_sds(workdir, DIR_WORK_SSL, "server.key", ca_key));

    ASSERT_TRUE(certificates_check(workdir, ssl_san));
    sds server_cert_after = read_test_ssl_file("server.pem");
    ASSERT_GT(sdslen(server_cert_after), 0U);
    ASSERT_NE(0, strcmp(server_cert_before, server_cert_after));

    ASSERT_TRUE(certificates_check(workdir, ssl_san));
    sds server_cert_after_reload = read_test_ssl_file("server.pem");
    ASSERT_STREQ(server_cert_after, server_cert_after_reload);

    FREE_SDS(server_cert_before);
    FREE_SDS(server_cert_after);
    FREE_SDS(server_cert_after_reload);
    FREE_SDS(ca_key);
    FREE_SDS(ssl_san);
    clean_testenv();
}

UTEST(cert, test_no_server_certificate_when_server_extension_creation_fails) {
    init_testenv();

    sds ssl_san = sdsnew("invalid-san");
    ASSERT_FALSE(certificates_check(workdir, ssl_san));
    FREE_SDS(ssl_san);
    ASSERT_EQ(0, access("/tmp/mympd-test/ssl/ca.pem", F_OK));
    ASSERT_EQ(0, access("/tmp/mympd-test/ssl/ca.key", F_OK));
    ASSERT_EQ(-1, access("/tmp/mympd-test/ssl/server.key", F_OK));
    ASSERT_EQ(-1, access("/tmp/mympd-test/ssl/server.pem", F_OK));

    clean_testenv();
}

UTEST(cert, test_no_server_certificate_when_ca_creation_fails) {
    init_testenv();
    ASSERT_EQ(0, mkdir("/tmp/mympd-test/ssl", 0770));
    ASSERT_EQ(0, mkdir("/tmp/mympd-test/ssl/ca.pem", 0770));

    sds ssl_san = sdsempty();
    ASSERT_FALSE(certificates_check(workdir, ssl_san));
    FREE_SDS(ssl_san);
    ASSERT_EQ(-1, access("/tmp/mympd-test/ssl/server.key", F_OK));
    ASSERT_EQ(-1, access("/tmp/mympd-test/ssl/server.pem", F_OK));

    clean_testenv();
}
