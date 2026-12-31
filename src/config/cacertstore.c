/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief CA cert store handling
 */

#include "compile_time.h"
#include "src/config/cacertstore.h"

#include "src/lib/log.h"
#include "src/lib/sds/sds_file.h"

#include <errno.h>

/**
 * Reads the ca certificates
 * @param config Pointer to central config
 * @return true on success or disabled certificate checking, else false
 */
bool mympd_read_ca_certificates(struct t_config *config) {
    if (config->cert_check == false) {
        return true;
    }
    if (config->ca_cert_store == NULL ||
        sdslen(config->ca_cert_store) == 0)
    {
        MYMPD_LOG_EMERG(NULL, "System certificate store not found.");
        return false;
    }
    MYMPD_LOG_INFO(NULL, "Reading ca certificates from %s", config->ca_cert_store);
    config->ca_certs = sdsempty();
    int nread;
    config->ca_certs = sds_getfile(config->ca_certs, config->ca_cert_store, CACERT_STORE_SIZE_MAX, false, true, &nread);
    if (nread == FILE_TO_BIG) {
        MYMPD_LOG_EMERG(NULL, "System certificate store \"%s\" is too big", config->ca_cert_store);
        return false;
    }
    if (nread == FILE_NOT_EXISTS) {
        MYMPD_LOG_EMERG(NULL, "Could not open system certificate store \"%s\"", config->ca_cert_store);
        return false;
    }
    if (nread == FILE_ERROR) {
        int errnum = errno;
        MYMPD_LOG_EMERG(NULL, "Error reading system certificate store \"%s\"", config->ca_cert_store);
        MYMPD_LOG_ERRNO(NULL, errnum);
        return false;
    }
    if (nread == FILE_IS_EMPTY) {
        MYMPD_LOG_EMERG(NULL, "System certificate store \"%s\" is empty", config->ca_cert_store);
        return false;
    }
    return true;
}
