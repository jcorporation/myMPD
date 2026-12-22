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
#include "src/config/cert.h"

#include <sys/stat.h>
#include <unistd.h>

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
