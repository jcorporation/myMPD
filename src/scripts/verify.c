/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Script signature functions
 */

#include "compile_time.h"
#include "src/scripts/verify.h"

#include "src/lib/log.h"
#include "src/lib/mem.h"

#include <assert.h>
#include <openssl/err.h>
#include <openssl/evp.h>
#include <openssl/pem.h>

// Private definitions
static size_t calc_b64_decode_len(sds b64input);
static int b64_decode(sds b64message, unsigned char **buffer);

// Public functions

/**
 * Verifies a script signature
 * @param script Script text to verify
 * @param signature_base64 Base64 encoded signature
 * @return true on success, else false
 */
bool script_sig_verify(sds script, sds signature_base64) {
    uint8_t dataPEM[] = SCRIPTS_SIGN_KEY_PUB;
    BIO *bio = BIO_new_mem_buf(dataPEM, -1);
    if (bio == NULL) {
        MYMPD_LOG_ERROR(NULL, "Failure creating bio");
        return false;
    }

    char *name = NULL;
    char *header = NULL;
    uint8_t *data = NULL;
    long datalen = 0;
    EVP_PKEY *pub_key = NULL;
    EVP_MD_CTX *verify_ctx = NULL;
    unsigned char *signature = NULL;
    bool verified = false;

    if (PEM_read_bio(bio, &name, &header, &data, &datalen) <= 0) {
        MYMPD_LOG_ERROR(NULL, "Failure reading bio");
        goto cleanup;
    }

    const uint8_t *data_pkey = (const uint8_t *)data;
    if (d2i_PUBKEY(&pub_key, &data_pkey, datalen) == NULL) {
        MYMPD_LOG_ERROR(NULL, "Failure reading public key");
        goto cleanup;
    }

    verify_ctx = EVP_MD_CTX_create();
    if (verify_ctx == NULL) {
        MYMPD_LOG_ERROR(NULL, "Failure creating digest context");
        goto cleanup;
    }
    if (EVP_DigestVerifyInit(verify_ctx, NULL, EVP_sha256(), NULL, pub_key) != 1 ||
        EVP_DigestVerifyUpdate(verify_ctx, script, sdslen(script)) != 1)
    {
        MYMPD_LOG_ERROR(NULL, "Failure verifying signature");
        goto cleanup;
    }

    int signature_len = b64_decode(signature_base64, &signature);
    if (signature_len <= 0 || signature == NULL) {
        MYMPD_LOG_ERROR(NULL, "Failure decoding signature");
        goto cleanup;
    }
    ERR_clear_error();
    int verify_rc = EVP_DigestVerifyFinal(verify_ctx, signature, (size_t)signature_len);
    if (verify_rc == 1) {
        verified = true;
    }
    else if (verify_rc == 0) {
        MYMPD_LOG_WARN(NULL, "Script signature does not match");
    }
    else {
        unsigned long errnum = ERR_get_error();
        if (errnum != 0) {
            char errbuf[256];
            ERR_error_string_n(errnum, errbuf, sizeof(errbuf));
            MYMPD_LOG_ERROR(NULL, "OpenSSL error verifying script signature: %s", errbuf);
        }
        else {
            MYMPD_LOG_ERROR(NULL, "OpenSSL error verifying script signature");
        }
        ERR_clear_error();
    }

cleanup:
    FREE_PTR(signature);
    EVP_MD_CTX_free(verify_ctx);
    EVP_PKEY_free(pub_key);
    BIO_free_all(bio);
    OPENSSL_free(name);
    OPENSSL_free(header);
    OPENSSL_free(data);
    return verified;
}

// Private functions

/**
 * Decodes a Base64 string.
 * @param b64message Message to decode
 * @param buffer Pointer to buffer to allocate
 * @return Decoded length, or -1 on invalid input or decode failure
 */
static int b64_decode(sds b64message, unsigned char **buffer) {
    *buffer = NULL;
    assert(b64message);

    size_t decode_len = calc_b64_decode_len(b64message);
    BIO *input = BIO_new_mem_buf(b64message, (int)sdslen(b64message));
    if (input == NULL) {
        return -1;
    }
    BIO *decoder = BIO_new(BIO_f_base64());
    if (decoder == NULL) {
        BIO_free_all(input);
        return -1;
    }
    BIO *bio = BIO_push(decoder, input);

    *buffer = malloc_assert(decode_len + 1);
    (*buffer)[decode_len] = '\0';
    int length = BIO_read(bio, *buffer, (int)decode_len);
    BIO_free_all(bio);
    if (length <= 0) {
        FREE_PTR(*buffer);
        return -1;
    }
    return length;
}

/**
 * Calculates the length for base64 decoded message
 * @param b64input Base64 decoded message
 * @return size_t Length of decoded message
 */
static size_t calc_b64_decode_len(sds b64input) {
    size_t len = sdslen(b64input);
    if (len == 0) {
        return 0;
    }

    size_t padding = 0;

    if (len >= 2 && b64input[len - 1] == '=' && b64input[len - 2] == '=') {
        padding = 2;
    }
    else if (len >= 1 && b64input[len - 1] == '=') {
        padding = 1;
    }
    return ((len / 4) * 3) - padding;
}
