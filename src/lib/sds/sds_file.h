/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief File functions for sds strings
 */

#ifndef MYMPD_SDS_FILE_H
#define MYMPD_SDS_FILE_H

#include "dist/sds/sds.h"

#include <stdbool.h>
#include <stdio.h>

/**
 * Status of sds_getfile functions
 */
enum getfile_status {
    FILE_IS_EMPTY = 0,
    FILE_NOT_EXISTS = -1,
    FILE_TO_BIG = -2,
    FILE_ERROR = -3,
};

int sds_getline(FILE *fp, size_t max, sds *line);
/** Callback for sds_file_read_lines, returns false to stop reading. */
typedef bool (*sds_file_line_cb)(sds line, unsigned line_nr, void *userdata);
bool sds_file_read_lines(const char *filepath, const char *log_partition, sds_file_line_cb cb, void *userdata);
/** Reads a file into an SDS string, optionally trimming line breaks or whitespace. */
sds sds_getfile(sds s, const char *file_path, size_t max, bool remove_newline, bool warn, int *nread);
/** Reads a file into an SDS string without modifying its bytes. */
sds sds_getfile_raw(sds s, const char *file_path, size_t max, bool warn, int *nread);
/** Reads a FILE pointer into an SDS string, optionally trimming line breaks or whitespace. */
sds sds_getfile_from_fp(sds s, FILE *fp, size_t max, bool remove_newline, int *nread);
/** Reads a FILE pointer into an SDS string without modifying its bytes. */
sds sds_getfile_from_fp_raw(sds s, FILE *fp, size_t max, int *nread);

sds sds_basename(sds s);
sds sds_dirname(sds s);

void sds_basename_uri(sds uri);
void sds_strip_file_extension(sds filename);
sds sds_replace_file_extension(sds filename, const char *ext);
void sds_strip_slash(sds dirname);
void sds_sanitize_filename(sds filename);
void sds_sanitize_filename2(sds filename);

#endif
