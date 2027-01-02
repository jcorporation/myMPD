/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Certificate handling
 */

#include "compile_time.h"
#include "src/config/cert.h"

#include "src/lib/filehandler.h"
#include "src/lib/list/list.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"

#include <errno.h>
#include <ifaddrs.h>
#include <netdb.h>
#include <netinet/in.h>
#include <openssl/bn.h>
#include <openssl/ec.h>
#include <openssl/err.h>
#include <openssl/evp.h>
#include <openssl/opensslv.h>
#include <openssl/pem.h>
#include <openssl/rand.h>
#include <openssl/rsa.h>
#include <openssl/x509v3.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>

//private definitions
static sds print_asn1_time(sds buffer, const ASN1_TIME *time);
static sds print_x509_subject(sds buffer, X509 *cert);
static bool certificates_create(sds dir, sds custom_san);
static void push_san(struct t_list *san_list, const char *san);
static sds get_san(sds buffer);
static bool generate_set_random_serial(X509 *cert);
static X509_REQ *generate_request(EVP_PKEY *pkey);
static bool add_extension(X509V3_CTX *ctx, X509 *cert, int nid, const char *value);
static X509 *sign_certificate_request(EVP_PKEY *ca_key, X509 *ca_cert, X509_REQ *req, sds san);
static EVP_PKEY *generate_keypair(int key_type, unsigned key_bits);
static X509 *generate_selfsigned_cert(EVP_PKEY *pkey);
static bool write_to_disk(sds key_file, EVP_PKEY *pkey, sds cert_file, X509 *cert);
static bool load_certificate(sds key_file, EVP_PKEY **key, sds cert_file, X509 **cert);
static bool certificate_matches_ca(X509 *cert, X509 *ca_cert);
static bool create_ca_certificate(sds cakey_file, EVP_PKEY **ca_key, sds cacert_file, X509 **ca_cert);
static bool create_server_certificate(sds serverkey_file, EVP_PKEY **server_key,
        sds servercert_file, X509 **server_cert, sds custom_san, EVP_PKEY **ca_key,
        X509 **ca_cert);
static int check_expiration(X509 *cert, sds cert_file, int min_days, int max_days);
static bool certificates_cleanup(sds dir, const char *name);

/**
 * Expiration state of certificates
 */
enum expire_check_rcs {
    CERT_EXPIRE_ERROR = -1,  //!< Error condition
    CERT_EXPIRE_OK = 0,      //!< Certificate is valid
    CERT_EXPIRE_RENEW = 1,   //!< Certificate should be renewed
};

/**
 * Public functions
 */

/**
 * Creates the ssl directory, ca and cert and renews before expired
 * @param workdir myMPD working directory
 * @param ssl_san Additional subject alternative names
 * @return true on success else false
 */
bool certificates_check(sds workdir, sds ssl_san) {
    sds testdirname = sdscatfmt(sdsempty(), "%S/%s", workdir, DIR_WORK_SSL);
    int testdir_rc = testdir("SSL cert dir", testdirname, true, false);
    if (testdir_rc == DIR_EXISTS ||
        testdir_rc == DIR_CREATED)
    {
        if (certificates_create(testdirname, ssl_san) == false) {
            //error creating certificates
            MYMPD_LOG_ERROR(NULL, "Certificate creation failed");
            FREE_SDS(testdirname);
            return false;
        }
        FREE_SDS(testdirname);
    }
    else {
        FREE_SDS(testdirname);
        return false;
    }
    return true;
}

/**
 * Returns the certificate details
 * @param cert_content the certificate as pem encoded sds
 * @return certificate details as newly allocated sds
 */
sds certificate_get_detail(sds cert_content) {
    BIO *bio = BIO_new(BIO_s_mem());
    if (bio == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not allocate BIO for certificate details");
        return sdsempty();
    }
    BIO_puts(bio, cert_content);
    X509 *cert = PEM_read_bio_X509(bio, NULL, NULL, NULL);
    sds details = sdsempty();
    if (cert == NULL) {
        MYMPD_LOG_ERROR(NULL, "Failure parsing the x509 certificate");
    }
    else {
        details = print_x509_subject(details, cert);
        const ASN1_TIME *not_after = X509_get0_notAfter(cert);
        const ASN1_TIME *not_before = X509_get0_notBefore(cert);
        details = sdscat(details, ", valid from ");
        details = print_asn1_time(details, not_before);
        details = sdscat(details, " to ");
        details = print_asn1_time(details, not_after);
        X509_free(cert);
    }
    BIO_free_all(bio);
    return details;
}

/**
 * Private functions
 */

/**
 * Prints an asn1 time struct to buffer
 * @param buffer already allocated sds string
 * @param time asn1 time struct to print
 * @return pointer to buffer
 */
static sds print_asn1_time(sds buffer, const ASN1_TIME *time) {
    BIO *out = BIO_new(BIO_s_mem());
    if (out == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not allocate BIO for certificate time");
        return buffer;
    }
    if (ASN1_TIME_print(out, time) == 1) {
        unsigned char *string;
        long n = BIO_get_mem_data(out, &string);
        if (n > 0) {
            buffer = sdscatlen(buffer, string, (size_t)n);
        }
    }
    else {
        MYMPD_LOG_ERROR(NULL, "Failure reading time");
    }
    BIO_free(out);
    return buffer;
}

/**
 * Prints x509 subject to buffer
 * @param buffer already allocated sds string
 * @param cert x509 certificate
 * @return pointer to buffer
 */
static sds print_x509_subject(sds buffer, X509 *cert) {
    BIO *out = BIO_new(BIO_s_mem());
    if (out == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not allocate BIO for certificate subject");
        return buffer;
    }
    if (X509_NAME_print_ex(out, X509_get_subject_name(cert), 0, XN_FLAG_RFC2253) > -1) {
        unsigned char *subject;
        long n = BIO_get_mem_data(out, &subject);
        if (n > 0) {
            buffer = sdscatlen(buffer, subject, (size_t)n);
        }
    }
    else {
        MYMPD_LOG_ERROR(NULL, "Failure reading subject name");
    }
    BIO_free(out);
    return buffer;
}

/**
 * Creates the ca and cert and renews before expired
 * @param dir key and certificate directory
 * @param custom_san Additional subject alternative names
 * @return true on success else false
 */
static bool certificates_create(sds dir, sds custom_san) {
    bool rc_ca = false;
    bool rc_cert = false;
    bool ca_created = false;

    //read ca certificate / private key or create it
    sds cacert_file = sdscatfmt(sdsempty(), "%S/ca.pem", dir);
    sds cakey_file = sdscatfmt(sdsempty(), "%S/ca.key", dir);
    EVP_PKEY *ca_key = NULL;
    X509 *ca_cert = NULL;

    if (load_certificate(cakey_file, &ca_key, cacert_file, &ca_cert) == false) {
        rc_ca = create_ca_certificate(cakey_file, &ca_key, cacert_file, &ca_cert);
        ca_created = rc_ca;
    }
    else {
        MYMPD_LOG_NOTICE(NULL, "CA certificate and private key found");
        int rc_expires = check_expiration(ca_cert, cacert_file, CA_LIFETIME_MIN, CA_LIFETIME);
        if (rc_expires == CERT_EXPIRE_OK) {
            rc_ca = true;
        }
        else {
            //CA certificate expires soon renew it
            EVP_PKEY_free(ca_key);
            X509_free(ca_cert);
            ca_key = NULL;
            ca_cert = NULL;
            rc_ca = certificates_cleanup(dir, "ca");
            if (rc_ca == true) {
                rc_ca = create_ca_certificate(cakey_file, &ca_key, cacert_file, &ca_cert);
                ca_created = rc_ca;
            }
        }
    }

    //read server certificate / private key or create it
    sds servercert_file = sdscatfmt(sdsempty(), "%S/server.pem", dir);
    sds serverkey_file = sdscatfmt(sdsempty(), "%S/server.key", dir);
    EVP_PKEY *server_key = NULL;
    X509 *server_cert = NULL;

    if (rc_ca == true) {
        bool create_server = ca_created;
        if (create_server == false && load_certificate(serverkey_file, &server_key, servercert_file, &server_cert) == false) {
            create_server = true;
        }
        else if (create_server == false) {
            MYMPD_LOG_NOTICE(NULL, "Server certificate and private key found");
            if (certificate_matches_ca(server_cert, ca_cert) == false) {
                EVP_PKEY_free(server_key);
                X509_free(server_cert);
                server_key = NULL;
                server_cert = NULL;
                create_server = true;
            }
            else {
                int rc_expires = check_expiration(server_cert, servercert_file, CERT_LIFETIME_MIN, CERT_LIFETIME);
                if (rc_expires == CERT_EXPIRE_OK) {
                    rc_cert = true;
                }
                else {
                    EVP_PKEY_free(server_key);
                    X509_free(server_cert);
                    server_key = NULL;
                    server_cert = NULL;
                    create_server = true;
                }
            }
        }
        if (create_server == true) {
            rc_cert = certificates_cleanup(dir, "server");
            if (rc_cert == true) {
                rc_cert = create_server_certificate(serverkey_file, &server_key, servercert_file, &server_cert,
                    custom_san, &ca_key, &ca_cert);
            }
        }
    }

    FREE_SDS(cacert_file);
    FREE_SDS(cakey_file);
    FREE_SDS(servercert_file);
    FREE_SDS(serverkey_file);
    EVP_PKEY_free(ca_key);
    X509_free(ca_cert);
    EVP_PKEY_free(server_key);
    X509_free(server_cert);
    if (rc_ca == false || rc_cert == false) {
        return false;
    }
    return true;
}

/**
 * Deletes the key and certificate by name
 * @param dir key and certificate directory
 * @param name basename
 * @return true on success else false
 */
static bool certificates_cleanup(sds dir, const char *name) {
    sds filepath = sdscatfmt(sdsempty(), "%S/%s.pem", dir, name);
    int rc_cert = try_rm_file(filepath);
    sdsclear(filepath);
    filepath = sdscatfmt(filepath, "%S/%s.key", dir, name);
    int rc_key = try_rm_file(filepath);
    FREE_SDS(filepath);

    return rc_cert != RM_FILE_ERROR && rc_key != RM_FILE_ERROR ? true : false;
}

/**
 * Checks the expiration date of a certificate
 * @param cert pointer to X509 struct
 * @param cert_file filename of the certificate
 * @param min_days
 * @param max_days
 * @return CERT_EXPIRE_OK if cert is valid gt min_days and lt max_days
 *         CERT_EXPIRE_ERROR on error reading certificate
 *         CERT_EXPIRE_RENEW cert must be renewed
 */
static int check_expiration(X509 *cert, sds cert_file, int min_days, int max_days) {
    const ASN1_TIME *not_after = X509_get0_notAfter(cert);
    int pday = 0;
    int psec = 0;
    int rc = ASN1_TIME_diff(&pday, &psec, NULL, not_after);
    if (rc == 1) {
        MYMPD_LOG_DEBUG(NULL, "Certificate %s expires in %d days", cert_file, pday);
        if (pday > max_days ||
            pday < min_days)
        {
            MYMPD_LOG_WARN(NULL, "Certificate %s must be renewed, expires in %d days", cert_file, pday);
            return CERT_EXPIRE_RENEW;
        }
    }
    else {
        MYMPD_LOG_ERROR(NULL, "Can not parse date from certificate file: %s", cert_file);
        return CERT_EXPIRE_ERROR;
    }
    return CERT_EXPIRE_OK;
}

/**
 * Creates a self-signed CA certificate
 * @param cakey_file filename to save the key
 * @param ca_key pointer to EVP_KEY struct to populate
 * @param cacert_file filename to save the cert
 * @param ca_cert pointer to X509 struct to populate
 * @return true on success else false
 */
static bool create_ca_certificate(sds cakey_file, EVP_PKEY **ca_key, sds cacert_file, X509 **ca_cert) {
    MYMPD_LOG_NOTICE(NULL, "Creating self signed ca certificate");
    *ca_key = generate_keypair(CA_KEY_TYPE, CA_KEY_LENGTH);
    if (*ca_key == NULL) {
        return false;
    }

    *ca_cert = generate_selfsigned_cert(*ca_key);
    if (*ca_cert == NULL) {
        EVP_PKEY_free(*ca_key);
        *ca_key = NULL;
        return false;
    }
    bool rc_ca = write_to_disk(cakey_file, *ca_key, cacert_file, *ca_cert);
    if (rc_ca == false) {
        EVP_PKEY_free(*ca_key);
        *ca_key = NULL;
        X509_free(*ca_cert);
        *ca_cert = NULL;
    }
    return rc_ca;
}

/**
 * Creates the server certificate and signs it with the CA
 * @param serverkey_file filename to save the key
 * @param server_key pointer to EVP_KEY struct to populate
 * @param servercert_file filename to save the cert
 * @param server_cert pointer to X509 struct to populate
 * @param custom_san SAN to append
 * @param ca_key CA key for signing
 * @param ca_cert CA cert for signing
 * @return true on success else false
 */
static bool create_server_certificate(sds serverkey_file, EVP_PKEY **server_key,
        sds servercert_file, X509 **server_cert, sds custom_san, EVP_PKEY **ca_key,
        X509 **ca_cert)
{
    if (ca_key == NULL || *ca_key == NULL || ca_cert == NULL || *ca_cert == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not create server certificate without CA key and certificate");
        return false;
    }
    MYMPD_LOG_NOTICE(NULL, "Creating server certificate");
    *server_key = generate_keypair(CERT_KEY_TYPE, CERT_KEY_LENGTH);
    if (*server_key == NULL) {
        return false;
    }
    X509_REQ *server_req = generate_request(*server_key);
    if (server_req == NULL) {
        EVP_PKEY_free(*server_key);
        *server_key = NULL;
        return false;
    }
    //get subject alternative names
    sds san = sdsempty();
    san = get_san(san);
    if (sdslen(custom_san) > 0) {
        MYMPD_LOG_DEBUG(NULL, "Adding custom san: %s", custom_san);
        san = sdscatfmt(san, ",%S", custom_san);
    }
    MYMPD_LOG_NOTICE(NULL, "Set server certificate san to: %s", san);
    *server_cert = sign_certificate_request(*ca_key, *ca_cert, server_req, san);
    X509_REQ_free(server_req);
    FREE_SDS(san);
    if (*server_cert == NULL) {
        EVP_PKEY_free(*server_key);
        *server_key = NULL;
        return false;
    }
    bool rc_cert = write_to_disk(serverkey_file, *server_key, servercert_file, *server_cert);
    if (rc_cert == false) {
        EVP_PKEY_free(*server_key);
        *server_key = NULL;
        X509_free(*server_cert);
        *server_cert = NULL;
    }
    return rc_cert;
}

/**
 * Loads the key and cert from the filesystem
 * @param key_file filename for the key
 * @param key pointer to EVP_KEY struct to populate
 * @param cert_file filename for the cert
 * @param cert pointer to X509 struct to populate
 * @return true on success, else false
 */
static bool load_certificate(sds key_file, EVP_PKEY **key, sds cert_file, X509 **cert) {
    *cert = NULL;
    *key = NULL;

    /* Load private key. */
    BIO *bio = BIO_new(BIO_s_file());
    if (bio == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not allocate BIO for private key file \"%s\"", key_file);
        return false;
    }
    errno = 0;
    if (BIO_read_filename(bio, key_file) != 1) {
        int errnum = errno;
        if (errnum == ENOENT) {
            MYMPD_LOG_DEBUG(NULL, "Private key file \"%s\" does not exist", key_file);
        }
        else {
            MYMPD_LOG_ERROR(NULL, "Can not read private key file \"%s\"", key_file);
            if (errnum != 0) {
                MYMPD_LOG_ERRNO(NULL, errnum);
            }
        }
        BIO_free_all(bio);
        ERR_clear_error();
        return false;
    }
    *key = PEM_read_bio_PrivateKey(bio, NULL, NULL, NULL);
    BIO_free_all(bio);
    if (*key == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not parse private key file \"%s\"", key_file);
        ERR_clear_error();
        return false;
    }

    /* Load certificate. */
    bio = BIO_new(BIO_s_file());
    if (bio == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not allocate BIO for certificate file \"%s\"", cert_file);
        EVP_PKEY_free(*key);
        *key = NULL;
        return false;
    }
    errno = 0;
    if (BIO_read_filename(bio, cert_file) != 1) {
        int errnum = errno;
        if (errnum == ENOENT) {
            MYMPD_LOG_DEBUG(NULL, "Certificate file \"%s\" does not exist", cert_file);
        }
        else {
            MYMPD_LOG_ERROR(NULL, "Can not read certificate file \"%s\"", cert_file);
            if (errnum != 0) {
                MYMPD_LOG_ERRNO(NULL, errnum);
            }
        }
        BIO_free_all(bio);
        EVP_PKEY_free(*key);
        *key = NULL;
        ERR_clear_error();
        return false;
    }
    *cert = PEM_read_bio_X509(bio, NULL, NULL, NULL);
    BIO_free_all(bio);
    if (*cert == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not parse certificate file \"%s\"", cert_file);
        EVP_PKEY_free(*key);
        *key = NULL;
        ERR_clear_error();
        return false;
    }
    if (X509_check_private_key(*cert, *key) != 1) {
        MYMPD_LOG_ERROR(NULL, "Private key does not match certificate \"%s\"", cert_file);
        X509_free(*cert);
        *cert = NULL;
        EVP_PKEY_free(*key);
        *key = NULL;
        ERR_clear_error();
        return false;
    }

    return true;
}

/**
 * Checks that a certificate was issued and signed by the supplied CA.
 * @param cert certificate to verify
 * @param ca_cert certificate authority certificate
 * @return true if the certificate is signed by the CA, else false
 */
static bool certificate_matches_ca(X509 *cert, X509 *ca_cert) {
    if (X509_check_issued(ca_cert, cert) != X509_V_OK) {
        MYMPD_LOG_WARN(NULL, "Server certificate issuer does not match the current CA");
        return false;
    }
    EVP_PKEY *ca_public_key = X509_get_pubkey(ca_cert);
    if (ca_public_key == NULL) {
        MYMPD_LOG_ERROR(NULL, "Can not read public key from current CA certificate");
        ERR_clear_error();
        return false;
    }
    int rc = X509_verify(cert, ca_public_key);
    EVP_PKEY_free(ca_public_key);
    if (rc != 1) {
        MYMPD_LOG_WARN(NULL, "Server certificate signature does not match the current CA");
        ERR_clear_error();
        return false;
    }
    return true;
}

/**
 * Adds a uniq string to the san list
 * @param san_list pointer to the san list
 * @param san string to add
 */
static void push_san(struct t_list *san_list, const char *san) {
    if (list_get_node(san_list, san) == NULL) {
        MYMPD_LOG_DEBUG(NULL, "Adding %s to SAN", san);
        list_push(san_list, san, 0, NULL, NULL);
    }
}

/**
 * Gets local hostnames and ips for subject alternative names
 * @param buffer sds string to populate
 * @return pointer to buffer
 */
static sds get_san(sds buffer) {
    sds key = sdsempty();
    struct t_list san;
    list_init(&san);
    push_san(&san, "DNS:localhost");
    #ifdef MYMPD_ENABLE_IPV6
        push_san(&san, "DNS:ip6-localhost");
        push_san(&san, "DNS:ip6-loopback");
    #endif

    //Retrieve short hostname
    char hostbuffer[256]; /* Flawfinder: ignore */
    errno = 0;
    int hostname = gethostname(hostbuffer, sizeof(hostbuffer));
    if (hostname == 0) {
        key = sdscatfmt(key, "DNS:%s", hostbuffer);
        push_san(&san, key);
        //Retrieve fqdn
        struct addrinfo hints = {0};
        hints.ai_family = AF_UNSPEC;
        hints.ai_flags = AI_CANONNAME;
        struct addrinfo *res;
        int gai_rc = getaddrinfo(hostbuffer, 0, &hints, &res);
        if (gai_rc == 0) {
            sdsclear(key);
            key = sdscatfmt(key, "DNS:%s", res->ai_canonname);
            push_san(&san, key);
            freeaddrinfo(res);
        }
        else {
            MYMPD_LOG_WARN(NULL, "Could not resolve hostname \"%s\" for certificate SAN: %s",
                hostbuffer, gai_strerror(gai_rc));
        }
    }
    else {
        int errnum = errno;
        MYMPD_LOG_WARN(NULL, "Could not get hostname for certificate SAN");
        MYMPD_LOG_ERRNO(NULL, errnum);
    }
    //retrieve interface ip addresses
    struct ifaddrs *ifaddr;
    struct ifaddrs *ifa;

    errno = 0;
    if (getifaddrs(&ifaddr) == 0) {
        for (ifa = ifaddr; ifa != NULL; ifa = ifa->ifa_next) {
            if (ifa->ifa_addr == NULL) {
                continue;
            }
            int family = ifa->ifa_addr->sa_family;
            if (family == AF_INET ||
                family == AF_INET6)
            {
                char host[NI_MAXHOST];
                int s = getnameinfo(ifa->ifa_addr,
                    (family == AF_INET) ? sizeof(struct sockaddr_in) :
                                          sizeof(struct sockaddr_in6),
                    host, NI_MAXHOST,
                    NULL, 0, NI_NUMERICHOST);

                if (s != 0) {
                    MYMPD_LOG_ERROR(NULL, "getnameinfo() failed: %s\n", gai_strerror(s));
                    continue;
                }
                sdsclear(key);
                char *crap;
                //remove zone info from ipv6
                char *ip = strtok_r(host, "%", &crap);
                key = sdscatfmt(key, "IP:%s", ip);
                push_san(&san, key);
            }
        }
        freeifaddrs(ifaddr);
    }
    else {
        MYMPD_LOG_ERROR(NULL, "Can not get list of interface ip addresses");
        MYMPD_LOG_ERRNO(NULL, errno);
    }
    //create san string
    struct t_list_node *current = san.head;
    int i = 0;
    while (current != NULL) {
        if (i++) {
            buffer = sdscatlen(buffer, ",", 1);
        }
        buffer = sdscatsds(buffer, current->key);
        current = current->next;
    }
    list_clear(&san);
    FREE_SDS(key);
    return buffer;
}

/**
 * Generates a 20 byte random serial number and sets it in the certificate.
 * @param cert pointer to X509 struct to set the serial
 * @return true on success else false
 */
static bool generate_set_random_serial(X509 *cert) {
    unsigned char serial_bytes[20]; /* Flawfinder: ignore */
    if (RAND_bytes(serial_bytes, sizeof(serial_bytes)) != 1) {
        MYMPD_LOG_ERROR(NULL, "Unable to generate random certificate serial");
        return false;
    }
    serial_bytes[0] &= 0x7f; // Ensure positive serial!

    bool rc = false;
    BIGNUM *bn = BN_new();
    ASN1_INTEGER *serial = NULL;
    if (bn == NULL) {
        MYMPD_LOG_ERROR(NULL, "Unable to allocate certificate serial number");
        goto cleanup;
    }
    if (BN_bin2bn(serial_bytes, sizeof(serial_bytes), bn) == NULL) {
        MYMPD_LOG_ERROR(NULL, "Unable to convert certificate serial number");
        goto cleanup;
    }
    serial = ASN1_INTEGER_new();
    if (serial == NULL) {
        MYMPD_LOG_ERROR(NULL, "Unable to allocate ASN.1 certificate serial number");
        goto cleanup;
    }
    if (BN_to_ASN1_INTEGER(bn, serial) == NULL) {
        MYMPD_LOG_ERROR(NULL, "Unable to convert certificate serial number to ASN.1");
        goto cleanup;
    }
    if (X509_set_serialNumber(cert, serial) != 1) {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate serial number");
        goto cleanup;
    }
    rc = true;

cleanup:
    ASN1_INTEGER_free(serial);
    BN_free(bn);
    return rc;
}

/**
 * Generates a certificate signing request
 * @param pkey pointer to private key
 * @return certificate signing request as X509_REQ struct
 */
static X509_REQ *generate_request(EVP_PKEY *pkey) {
    X509_REQ *req = X509_REQ_new();
    if (!req) {
        MYMPD_LOG_ERROR(NULL, "Unable to create X509_REQ structure");
        return NULL;
    }
    if (X509_REQ_set_pubkey(req, pkey) != 1) {
        MYMPD_LOG_ERROR(NULL, "Unable to set request public key");
        X509_REQ_free(req);
        return NULL;
    }

    /* Set the DN */
    time_t now = time(NULL);
    sds cn = sdscatfmt(sdsempty(), "myMPD Server Certificate %I", (int64_t)now);

    X509_NAME *name = (X509_NAME *)X509_REQ_get_subject_name(req);
    if (name == NULL ||
        X509_NAME_add_entry_by_txt(name, "C",  MBSTRING_ASC, (unsigned char *)"DE", -1, -1, 0) != 1 ||
        X509_NAME_add_entry_by_txt(name, "O",  MBSTRING_ASC, (unsigned char *)"myMPD", -1, -1, 0) != 1 ||
        X509_NAME_add_entry_by_txt(name, "CN", MBSTRING_ASC, (unsigned char *)cn, -1, -1, 0) != 1)
    {
        MYMPD_LOG_ERROR(NULL, "Unable to set request subject name");
        FREE_SDS(cn);
        X509_REQ_free(req);
        return NULL;
    }

    FREE_SDS(cn);

    if (!X509_REQ_sign(req, pkey, EVP_sha256())) {
        MYMPD_LOG_ERROR(NULL, "Error signing request");
        X509_REQ_free(req);
        return NULL;
    }
    return req;
}

/**
 * Adds X509V3 extension to the certificate
 * @param ctx pointer to already creates X509V3_CTX struct
 * @param cert pointer to X509 struct to add the extension
 * @param nid X509V3 extension to set
 * @param value value for the extension nid
 * @return true on success, else false
 */
static bool add_extension(X509V3_CTX *ctx, X509 *cert, int nid, const char *value) {
    X509_EXTENSION *ex = X509V3_EXT_conf_nid(NULL, ctx, nid, value);
    if (!ex) {
        MYMPD_LOG_ERROR(NULL, "Error creating extension with value: %s", value);
        return false;
    }
    bool rc = X509_add_ext(cert, ex, -1) == 1;
    X509_EXTENSION_free(ex);
    if (rc == false) {
        MYMPD_LOG_ERROR(NULL, "Error attaching extension with value: %s", value);
    }
    return rc;
}

/**
 * Signs the certificate request
 * @param ca_key CA key for signing
 * @param ca_cert CA cert for signing
 * @param req pointer to the certificate signing request
 * @param san Subject Alternative Name to set
 * @return on success a pointer to allocated X509 struct else NULL
 */
static X509 *sign_certificate_request(EVP_PKEY *ca_key, X509 *ca_cert, X509_REQ *req, sds san) {
    X509 *cert = X509_new();
    if (!cert) {
        MYMPD_LOG_ERROR(NULL, "Unable to create X509 structure");
        return NULL;
    }

    /* Set version to X509v3 */
    if (X509_set_version(cert, 2) != 1) {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate version");
        X509_free(cert);
        return NULL;
    }

    /* Set the serial number. */
    if (generate_set_random_serial(cert) == false) {
        X509_free(cert);
        return NULL;
    }

    /* Set issuer to CA's subject. */
    const X509_NAME *issuer = X509_get_subject_name(ca_cert);
    if (issuer == NULL || X509_set_issuer_name(cert, issuer) != 1) {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate issuer name");
        X509_free(cert);
        return NULL;
    }

    /* This certificate is valid from now until one year from now. */
    if (X509_gmtime_adj(X509_getm_notBefore(cert), 0) == NULL ||
        X509_time_adj_ex(X509_getm_notAfter(cert), CERT_LIFETIME, 0, NULL) == NULL)
    {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate validity period");
        X509_free(cert);
        return NULL;
    }

    /* Get the request's subject and just use it (we don't bother checking it since we generated
     * it ourself). Also take the request's public key. */
    const X509_NAME *subject = X509_REQ_get_subject_name(req);
    if (subject == NULL || X509_set_subject_name(cert, subject) != 1) {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate subject name");
        X509_free(cert);
        return NULL;
    }
    EVP_PKEY *req_pubkey = X509_REQ_get_pubkey(req);
    if (req_pubkey == NULL) {
        MYMPD_LOG_ERROR(NULL, "Unable to get request public key");
        X509_free(cert);
        return NULL;
    }
    if (X509_set_pubkey(cert, req_pubkey) != 1) {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate public key");
        EVP_PKEY_free(req_pubkey);
        X509_free(cert);
        return NULL;
    }
    EVP_PKEY_free(req_pubkey);

    /* Set extensions. */
    X509V3_CTX ctx;
    X509V3_set_ctx_nodb(&ctx);
    X509V3_set_ctx(&ctx, ca_cert, cert, NULL, NULL, 0);
    if (add_extension(&ctx, cert, NID_basic_constraints, "CA:false") == false ||
        add_extension(&ctx, cert, NID_key_usage, "Digital Signature, Key Encipherment, Data Encipherment") == false ||
        add_extension(&ctx, cert, NID_ext_key_usage, "TLS Web Server Authentication") == false ||
        add_extension(&ctx, cert, NID_subject_alt_name, san) == false)
    {
        X509_free(cert);
        return NULL;
    }

    /* Now perform the actual signing with the CA. */
    if (X509_sign(cert, ca_key, EVP_sha256()) == 0) {
        X509_free(cert);
        return NULL;
    }

    return cert;
}

/**
 * Generates a private/public key pair
 * @param key_type key type: EVP_PKEY_RSA or EVP_PKEY_EC
 * @param key_bits number of bits for the key
 * @return newly allocated key or NULL on error
 */
static EVP_PKEY *generate_keypair(int key_type, unsigned key_bits) {
    ERR_clear_error();
    #ifdef OPENSSL_VERSION_MAJOR
        EVP_PKEY *pkey = NULL;
        if (key_type == EVP_PKEY_RSA) {
            pkey = EVP_RSA_gen(key_bits);
        }
        else if (key_type == EVP_PKEY_EC) {
            switch (key_bits) {
                case 256: pkey = EVP_EC_gen("P-256"); break;
                case 384: pkey = EVP_EC_gen("P-384"); break;
                default:
                    MYMPD_LOG_ERROR(NULL, "Invalid private key length");
                    return NULL;
            }
        }
        else {
            MYMPD_LOG_ERROR(NULL, "Invalid private key type");
            return NULL;
        }
        if (pkey == NULL) {
            MYMPD_LOG_ERROR(NULL, "Error generating private key: %s", ERR_error_string(ERR_get_error(), NULL));
        }
        return pkey;
    #else
        // Support older versions of OpenSSL.
        // Ignore key type, always use rsa keys.
        (void)key_type;
        EVP_PKEY *pkey = NULL;
        EVP_PKEY_CTX *ctx = EVP_PKEY_CTX_new_id(EVP_PKEY_RSA, NULL);
        if (!ctx) {
            MYMPD_LOG_ERROR(NULL, "Error creating private key context: %s", ERR_error_string(ERR_get_error(), NULL));
            return NULL;
        }
        if (EVP_PKEY_keygen_init(ctx) <= 0) {
            MYMPD_LOG_ERROR(NULL, "Error initializing private key generation: %s", ERR_error_string(ERR_get_error(), NULL));
            EVP_PKEY_CTX_free(ctx);
            return NULL;
        }
        if (EVP_PKEY_CTX_set_rsa_keygen_bits(ctx, (int)key_bits) <= 0) {
            MYMPD_LOG_ERROR(NULL, "Error setting private key length: %s", ERR_error_string(ERR_get_error(), NULL));
            EVP_PKEY_CTX_free(ctx);
            return NULL;
        }
        if (EVP_PKEY_keygen(ctx, &pkey) <= 0) {
            MYMPD_LOG_ERROR(NULL, "Error generating private key: %s", ERR_error_string(ERR_get_error(), NULL));
            EVP_PKEY_CTX_free(ctx);
            return NULL;
        }
        EVP_PKEY_CTX_free(ctx);
        return pkey;
    #endif
}

/**
 * Generates a self-signed x509 certificate.
 * @param pkey pointer to the private key
 * @return newly allocated cert or NULL
 */
static X509 *generate_selfsigned_cert(EVP_PKEY *pkey) {
    //Allocate memory for the X509 structure.
    X509 *cert = X509_new();
    if (!cert) {
        MYMPD_LOG_ERROR(NULL, "Unable to create X509 structure");
        return NULL;
    }

    //Set version to X509v3
    if (X509_set_version(cert, 2) != 1) {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate version");
        X509_free(cert);
        return NULL;
    }

    //Set the serial number
    if (generate_set_random_serial(cert) == false) {
        X509_free(cert);
        return NULL;
    }

    //This certificate is valid from now until ten years from now.
    if (X509_gmtime_adj(X509_getm_notBefore(cert), 0) == NULL ||
        X509_time_adj_ex(X509_getm_notAfter(cert), CA_LIFETIME, 0, NULL) == NULL)
    {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate validity period");
        X509_free(cert);
        return NULL;
    }

    //Set the public key for our certificate.
    if (X509_set_pubkey(cert, pkey) != 1) {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate public key");
        X509_free(cert);
        return NULL;
    }

    //We want to copy the subject name to the issuer name.
    X509_NAME *name = (X509_NAME *)X509_get_subject_name(cert);
    if (name == NULL) {
        MYMPD_LOG_ERROR(NULL, "Unable to get certificate subject name");
        X509_free(cert);
        return NULL;
    }

    //Set the DN
    time_t now = time(NULL);
    sds cn = sdscatfmt(sdsempty(), "myMPD CA %I", (int64_t)now);
    if (X509_NAME_add_entry_by_txt(name, "C",  MBSTRING_ASC, (unsigned char *)"DE", -1, -1, 0) != 1 ||
        X509_NAME_add_entry_by_txt(name, "O",  MBSTRING_ASC, (unsigned char *)"myMPD", -1, -1, 0) != 1 ||
        X509_NAME_add_entry_by_txt(name, "CN", MBSTRING_ASC, (unsigned char *)cn, -1, -1, 0) != 1)
    {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate subject name");
        FREE_SDS(cn);
        X509_free(cert);
        return NULL;
    }
    FREE_SDS(cn);

    // Now set the issuer name.
    if (X509_set_issuer_name(cert, name) != 1) {
        MYMPD_LOG_ERROR(NULL, "Unable to set certificate issuer name");
        X509_free(cert);
        return NULL;
    }

    //Set ca extension.
    X509V3_CTX ctx;
    X509V3_set_ctx_nodb(&ctx);
    X509V3_set_ctx(&ctx, cert, cert, NULL, NULL, 0);
    if (add_extension(&ctx, cert, NID_basic_constraints, "critical, CA:true") == false ||
        add_extension(&ctx, cert, NID_key_usage, "critical, Certificate Sign, CRL Sign") == false)
    {
        X509_free(cert);
        return NULL;
    }

    //Self sign the certificate with our key.
    if (!X509_sign(cert, pkey, EVP_sha256())) {
        MYMPD_LOG_ERROR(NULL, "Error signing certificate");
        X509_free(cert);
        return NULL;
    }

    return cert;
}

/**
 * Writes the private key and cert to disc
 * @param key_file filename to save the key
 * @param pkey pointer to the private key
 * @param cert_file filename to save the cert
 * @param cert  pointer to the cert
 * @return true on success else false
 */
static bool write_to_disk(sds key_file, EVP_PKEY *pkey, sds cert_file, X509 *cert) {
    /* Write the key to disk. */
    sds tmp_file = sdscatfmt(sdsempty(), "%S.XXXXXX", key_file);
    FILE *fp = open_tmp_file(tmp_file);
    if (fp == NULL) {
        FREE_SDS(tmp_file);
        return false;
    }
    errno = 0;
    bool write_rc = PEM_write_PrivateKey(fp, pkey, NULL, NULL, 0, NULL, NULL) == 0 ? false : true;
    bool rc = rename_tmp_file(fp, tmp_file, write_rc);
    if (rc == false) {
        FREE_SDS(tmp_file);
        return rc;
    }
    sdsclear(tmp_file);

    /* Write the certificate to disk. */
    tmp_file = sdscatfmt(tmp_file, "%S.XXXXXX", cert_file);
    fp = open_tmp_file(tmp_file);
    if (fp == NULL) {
        FREE_SDS(tmp_file);
        return false;
    }
    errno = 0;
    write_rc = PEM_write_X509(fp, cert) == 0 ? false : true;
    rc = rename_tmp_file(fp, tmp_file, write_rc);
    FREE_SDS(tmp_file);
    return rc;
}
