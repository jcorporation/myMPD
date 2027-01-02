/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief File handling
 */

#ifndef MYMPD_FILEHANDLER_H
#define MYMPD_FILEHANDLER_H

#include "dist/sds/sds.h"

#include <stdbool.h>
#include <stddef.h>
#include <stdio.h>
#include <time.h>

/**
 * Status for a directory
 */
enum testdir_status {
    DIR_EXISTS = 0,
    DIR_CREATED = 1,
    DIR_CREATE_FAILED = 2,
    DIR_NOT_EXISTS = 3,
};

/**
 * Status of file remove function
 */
enum try_rm_file_status {
    RM_FILE_OK = 0,
    RM_FILE_ENOENT = 1,
    RM_FILE_ERROR = 2,
};

bool update_mtime(const char *filename);
time_t get_mtime(const char *filepath);
time_t get_mtime_at(int dir_fd, const char *filename);

bool create_tmp_file(const char *filepath);
FILE *open_tmp_file(sds filepath);
bool rename_tmp_file(FILE *fp, sds tmp_file, bool write_rc);
bool write_data_to_file(const char *filepath, const char *data, size_t data_len);
bool rm_file(const char *filepath);
bool rm_file_at(int dir_fd, const char *filepath);
int try_rm_file(const char *filepath);

bool rename_file(const char *src, const char *dst);

enum testdir_status testdir(const char *desc, const char *dir_name, bool create, bool silent);
bool is_dir(const char *dir_name, bool follow_symlink);
bool is_file(const char *file_name, bool follow_symlink);
bool is_file_at(int dir_fd, const char *file_name, bool follow_symlink);
bool is_file_silent(const char *file_name, bool follow_symlink);
bool clean_directory(const char *dir_name);
bool clean_directory_except(const char *dir_name, const char *const allowed_files[], size_t allowed_count);
bool rm_directory(const char *dir_name);
bool clean_rm_directory(const char *dir_name);

#endif
