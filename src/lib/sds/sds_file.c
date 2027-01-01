/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief File functions for sds strings
 */

#include "compile_time.h"
#include "src/lib/sds/sds_file.h"

#include "dist/sds/sds.h"
#include "src/lib/log.h"
#include "src/lib/sds/sds_extras.h"

#include <assert.h>
#include <errno.h>
#include <limits.h>
#include <string.h>

/**
 * Getline function that trims whitespace characters
 * @param fp a file descriptor to read from
 * @param max max line length to read
 * @param line pointer to sds string that will hold the line read
 * @return Number of bytes read, -1 on EOF, -2 on read error
 */
int sds_getline(FILE *fp, size_t max, sds *line) {
    if (max >= (size_t)INT_MAX) {
        return -2;
    }
    sdsclear(*line);
    *line = sdsMakeRoomFor(*line, max + 1);

    size_t i = 0;
    int c = '\0';
    while (i < max && (c = fgetc(fp)) != EOF && c != '\n') {
        (*line)[i++] = (char)c;
    }

    // Add null terminator and trim whitespace characters
    (*line)[i] = '\0';
    sdssetlen(*line, i);
    sdstrim(*line, "\r \t");

    if (c == EOF) {
        if (ferror(fp)) {
            return -2;
        }
        if (i == 0) {
            return -1;
        }
    }
    return (int)sdslen(*line);
}

/**
 * Reads a file line by line and calls the callback for each non-empty line.
 * Empty lines are skipped, but counted for the line number.
 * @param filepath path of the file to read
 * @param log_partition partition name for log messages, NULL for global messages
 * @param cb callback called for each non-empty line
 * @param userdata pointer passed to the callback
 * @return true if the file was opened, else false
 */
bool sds_file_read_lines(const char *filepath, const char *log_partition, sds_file_line_cb cb, void *userdata) {
    errno = 0;
    FILE *fp = fopen(filepath, OPEN_FLAGS_READ);
    if (fp == NULL) {
        MYMPD_LOG_DEBUG(log_partition, "Can not open file \"%s\"", filepath);
        if (errno != ENOENT) {
            MYMPD_LOG_ERRNO(log_partition, errno);
        }
        return false;
    }
    unsigned line_nr = 0;
    sds line = sdsempty();
    while (sds_getline(fp, LINE_LENGTH_MAX, &line) >= 0) {
        line_nr++;
        if (sdslen(line) == 0) {
            continue;
        }
        if (cb(line, line_nr, userdata) == false) {
            break;
        }
    }
    FREE_SDS(line);
    (void) fclose(fp);
    return true;
}

/**
 * Reads a whole file in the sds string s from *fp
 * Removes whitespace characters from start and end
 * @param s an already allocated sds string that should hold the file content
 * @param file_path filename to read
 * @param max maximum bytes to read
 * @param remove_newline removes CR/LF if true
 * @param preserve_bytes true to leave the file bytes unchanged
 * @param warn log an error if file does not exist
 * @param nread Number of bytes read,
 *              -1 error reading file,
 *              -2 file is too big
 * @return pointer to s
 */
static sds sds_getfile_internal(sds s, const char *file_path, size_t max, bool remove_newline,
        bool preserve_bytes, bool warn, int *nread)
{
    if (max >= (size_t)INT_MAX) {
        *nread =  -2;
        return s;
    }
    errno = 0;
    FILE *fp = fopen(file_path, OPEN_FLAGS_READ);
    if (fp == NULL) {
        if (warn == false &&
            errno == ENOENT)
        {
            MYMPD_LOG_DEBUG(NULL, "File \"%s\" does not exist", file_path);
        }
        else {
            MYMPD_LOG_ERROR(NULL, "Error opening file \"%s\"", file_path);
            MYMPD_LOG_ERRNO(NULL, errno);
        }
        *nread = FILE_NOT_EXISTS;
        return s;
    }
    s = preserve_bytes == true
        ? sds_getfile_from_fp_raw(s, fp, max, nread)
        : sds_getfile_from_fp(s, fp, max, remove_newline, nread);
    (void) fclose(fp);
    return s;
}

/**
 * Reads a whole file into an SDS string, optionally removing line breaks or trimming whitespace.
 * @param s an already allocated SDS string that should hold the file content
 * @param file_path filename to read
 * @param max maximum bytes to read
 * @param remove_newline removes CR/LF if true
 * @param warn log an error if file does not exist
 * @param nread number of bytes read or a negative FILE_* status
 * @return pointer to s
 */
sds sds_getfile(sds s, const char *file_path, size_t max, bool remove_newline, bool warn, int *nread) {
    return sds_getfile_internal(s, file_path, max, remove_newline, false, warn, nread);
}

/**
 * Reads a whole file without modifying its bytes.
 * @param s an already allocated sds string that should hold the file content
 * @param file_path filename to read
 * @param max maximum bytes to read
 * @param warn log an error if file does not exist
 * @param nread number of bytes read or a negative FILE_* status
 * @return pointer to s
 */
sds sds_getfile_raw(sds s, const char *file_path, size_t max, bool warn, int *nread) {
    return sds_getfile_internal(s, file_path, max, false, true, warn, nread);
}

/**
 * Reads a whole file in the sds string s from *fp
 * Removes whitespace characters from start and end
 * @param s an already allocated sds string that should hold the file content
 * @param fp FILE pointer to read
 * @param max maximum bytes to read
 * @param remove_newline removes CR/LF if true
 * @param preserve_bytes true to leave the file bytes unchanged
 * @param nread Number of bytes read,
 *              -2 if file is too big
 * @return pointer to s
 */
static sds sds_getfile_from_fp_internal(sds s, FILE *fp, size_t max, bool remove_newline,
        bool preserve_bytes, int *nread)
{
    if (max >= (size_t)(INT_MAX - 1)) {
        *nread =  -2;
        return s;
    }
    sdsclear(s);
    s = sdsMakeRoomFor(s, max + 1);
    size_t nr_read = fread(s, sizeof(char), max + 1, fp);
    bool too_big = nr_read > max;
    if (too_big == true) {
        nr_read = max;
    }
    sdsIncrLen(s, (ssize_t)nr_read);

    if (preserve_bytes == false) {
        if (remove_newline == true) {
            sds_merge_lines(s);
        } else {
            sdstrim(s, "\r \t\n");
        }
    }
    *nread = ferror(fp) != 0
        ? FILE_ERROR
        : too_big == true ? FILE_TO_BIG : (int)sdslen(s);
    return s;
}

/**
 * Reads a whole file from a FILE pointer into an SDS string, optionally trimming bytes.
 * @param s an already allocated SDS string that should hold the file content
 * @param fp FILE pointer to read
 * @param max maximum bytes to read
 * @param remove_newline removes CR/LF if true
 * @param nread number of bytes read or a negative FILE_* status
 * @return pointer to s
 */
sds sds_getfile_from_fp(sds s, FILE *fp, size_t max, bool remove_newline, int *nread) {
    return sds_getfile_from_fp_internal(s, fp, max, remove_newline, false, nread);
}

/**
 * Reads a whole file without modifying its bytes.
 * @param s an already allocated sds string that should hold the file content
 * @param fp FILE pointer to read
 * @param max maximum bytes to read
 * @param nread number of bytes read or a negative FILE_* status
 * @return pointer to s
 */
sds sds_getfile_from_fp_raw(sds s, FILE *fp, size_t max, int *nread) {
    return sds_getfile_from_fp_internal(s, fp, max, false, true, nread);
}

/**
 * Replacement for basename function.
 * Modifies the sds string in place.
 * @param s sds string to apply basename function; must not be NULL
 * @return new pointer to s
 */
sds sds_basename(sds s) {
    assert(s);
    if (s[0] == '\0') {
        return sdscat(s, ".");
    }

    size_t idx = sdslen(s) - 1;
    int end = -1;
    // remove trailing slash
    for (; idx && s[idx] == '/'; idx--) {
        end--;
    }
    // get non-slash component
    for (; idx && s[idx - 1] != '/'; idx--) {
        // count only
    }
    sdsrange(s, (ssize_t)idx, end);
    return s;
}

/**
 * Replacement for dirname function.
 * Modifies the sds string in place.
 * @param s sds string to apply dirname function; must not be NULL
 * @return new pointer to s
 */
sds sds_dirname(sds s) {
    assert(s);
    if (s[0] == '\0') {
        return sdscat(s, ".");
    }
    size_t idx = sdslen(s) - 1;
    // remove trailing slash
    for (; s[idx] == '/'; idx--) {
        if (!idx) {
            sdsclear(s);
            return sdscat(s, "/");
        }
    }
    // remove last non-slash component
    for (; s[idx] != '/'; idx--) {
        if (!idx) {
            sdsclear(s);
            return sdscat(s, ".");
        }
    }
    // remove trailing slash
    for (; s[idx] == '/'; idx--) {
        if (!idx) {
            sdsclear(s);
            return sdscat(s, "/");
        }
    }
    sdsrange(s, 0, (ssize_t)idx);
    return s;
}

/**
 * Calculates the basename for files and uris
 * - for files the path is removed
 * - for uris the query string and hash is removed
 * @param uri sds string to modify in place; must not be NULL
 */
void sds_basename_uri(sds uri) {
    assert(uri);
    size_t len = sdslen(uri);
    if (len == 0) {
        return;
    }

    if (strstr(uri, "://") == NULL) {
        //filename, remove path
        for (int i = (int)len - 1; i >= 0; i--) {
            if (uri[i] == '/') {
                sdsrange(uri, i + 1, -1);
                break;
            }
        }
        return;
    }

    //uri, remove query and hash
    for (size_t i = 0; i < len; i++) {
        if (uri[i] == '#' ||
            uri[i] == '?')
        {
            sdssubstr(uri, 0, i);
            break;
        }
    }
}

/**
 * Strips all slashes from the end
 * @param dirname sds string to strip
 */
void sds_strip_slash(sds dirname) {
    size_t len = sdslen(dirname);
    while (len > 0 && dirname[len - 1] == '/') {
        len--;
    }
    dirname[len] = '\0';
    sdssetlen(dirname, len);
}

/**
 * Removes the file extension
 * @param filename sds string to remove the extension
 */
void sds_strip_file_extension(sds filename) {
    size_t len = sdslen(filename);
    while (len > 0) {
        if (filename[len - 1] == '.') {
            len--;
            filename[len] = '\0';
            sdssetlen(filename, len);
            break;
        }
        len--;
    }
}

/**
 * Replaces the file extension
 * @param filename sds string to replace the extension
 * @param ext new file extension
 * @return newly allocated sds string with new file extension
 */
sds sds_replace_file_extension(sds filename, const char *ext) {
    assert(filename);
    assert(ext);

    sds newname = sdsdup(filename);
    sds_strip_file_extension(newname);
    if (sdslen(newname) == 0) {
        return newname;
    }
    newname = sdscatfmt(newname, ".%s", ext);
    return newname;
}

/**
 * Invalid and uncommon characters for filenames.
 */
static const char *invalid_filename_chars = "<>/.:?&$%!#=;\a\b\f\n\r\t\v\\|";

/**
 * Replaces invalid and uncommon filename characters with "_"
 * @param filename sds string to sanitize
 */
void sds_sanitize_filename(sds filename) {
    assert(filename);

    const size_t len = strlen(invalid_filename_chars);
    for (size_t i = 0; i < len; i++) {
        for (size_t j = 0; j < sdslen(filename); j++) {
            if (filename[j] == invalid_filename_chars[i]) {
                filename[j] = '_';
            }
        }
    }
}

/**
 * Invalid characters for filenames.
 */
static const char *invalid_filename_chars2 = "\a\b\f\n\r\t\v/\\";

/**
 * Replaces invalid filename characters with "_",
 * same chars as vcb_isfilename
 * @param filename sds string to sanitize
 */
void sds_sanitize_filename2(sds filename) {
    assert(filename);

    const size_t len = strlen(invalid_filename_chars2);
    for (size_t i = 0; i < len; i++) {
        for (size_t j = 0; j < sdslen(filename); j++) {
            if (filename[j] == invalid_filename_chars2[i]) {
                filename[j] = '_';
            }
        }
    }
}
