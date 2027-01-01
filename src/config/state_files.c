/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief State file implementation
 */

#include "compile_time.h"
#include "src/config/state_files.h"
#include "src/config/statefiles_def.h"

#include "src/lib/filehandler.h"
#include "src/lib/log.h"
#include "src/lib/number/convert.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/sds/sds_file.h"
#include "src/lib/validate.h"

#include <assert.h>
#include <dirent.h>
#include <errno.h>
#include <inttypes.h>
#include <string.h>

/** Expands a state definition to its filename for the cleanup allowlists. */
#define STATE_FILENAME(key, filename, type, field, default_value, validator, min, max) filename,
/** Allowed global state filenames from the central state definitions. */
static const char *const global_state_files[] = {
    MYMPD_GLOBAL_STATE_MPD_ITEMS(STATE_FILENAME)
    MYMPD_GLOBAL_STATE_STICKERDB_ITEMS(STATE_FILENAME)
    MYMPD_GLOBAL_STATE_SETTINGS_BEFORE_VIEWS(STATE_FILENAME)
    MYMPD_GLOBAL_STATE_SETTINGS_AFTER_VIEWS(STATE_FILENAME)
    FILENAME_OVERVIEW,
    FILENAME_VIEW_PROFILES,
    FILENAME_SCRIPTVARS,
    FILENAME_TIMER,
    FILENAME_TRIGGER,
    FILENAME_WEBRADIO_FAVORITES,
};
/** Allowed partition state filenames from the central state definitions. */
static const char *const partition_state_files[] = {
    MYMPD_PARTITION_STATE_ITEMS(STATE_FILENAME)
    FILENAME_JUKEBOX,
    FILENAME_LAST_PLAYED,
    FILENAME_PRESETS,
};
#undef STATE_FILENAME

/**
 * Removes unknown files from global and partition state directories.
 * @param workdir myMPD working directory
 * @return true on success, else false
 */
bool state_files_cleanup(sds workdir) {
    sds state_dir = sdscatfmt(sdsempty(), "%S/%s", workdir, DIR_WORK_STATE);
    bool rc = clean_directory_except(state_dir, global_state_files,
        sizeof global_state_files / sizeof global_state_files[0]);

    sds partitions_dir = sdscatfmt(sdsempty(), "%S/%s", workdir, DIR_WORK_STATE_PARTITIONS);
    DIR *directory = opendir(partitions_dir);
    if (directory == NULL) {
        MYMPD_LOG_ERROR(NULL, "Error opening partitions state directory \"%s\"", partitions_dir);
        MYMPD_LOG_ERRNO(NULL, errno);
        FREE_SDS(partitions_dir);
        FREE_SDS(state_dir);
        return false;
    }
    struct dirent *next_file;
    while (true) {
        errno = 0;
        next_file = readdir(directory);
        if (next_file == NULL) {
            if (errno != 0) {
                MYMPD_LOG_ERROR(NULL, "Error reading partitions state directory \"%s\"", partitions_dir);
                MYMPD_LOG_ERRNO(NULL, errno);
                rc = false;
            }
            break;
        }
        if (strcmp(next_file->d_name, ".") == 0 || strcmp(next_file->d_name, "..") == 0) {
            continue;
        }
        sds partition_dir = sdscatfmt(sdsempty(), "%S/%s", partitions_dir, next_file->d_name);
        if (is_dir(partition_dir, false) == true &&
            clean_directory_except(partition_dir, partition_state_files,
                sizeof partition_state_files / sizeof partition_state_files[0]) == false)
        {
            rc = false;
        }
        FREE_SDS(partition_dir);
    }
    closedir(directory);
    FREE_SDS(partitions_dir);
    FREE_SDS(state_dir);
    return rc;
}

/**
 * Checks if the state dir for a partition exists
 * @param workdir myMPD working directory
 * @param partition partition name
 * @return true on success, else false
 */
bool check_partition_state_dir(sds workdir, sds partition) {
    if (vcb_isfilename(partition) == false) {
        return false;
    }
    sds state_dir_name = sdscatfmt(sdsempty(), "%S/%s/%S", workdir, DIR_WORK_STATE_PARTITIONS, partition);
    errno = 0;
    DIR *state_dir = opendir(state_dir_name);
    if (state_dir == NULL) {
        int errnum = errno;
        MYMPD_LOG_DEBUG(NULL, "Error opening partition state directory \"%s\"", state_dir_name);
        MYMPD_LOG_ERRNO(NULL, errnum);
        FREE_SDS(state_dir_name);
        return false;
    }
    FREE_SDS(state_dir_name);
    closedir(state_dir);
    return true;
}

/**
 * Reads a string from a file or uses the default if the value is missing or invalid.
 * Frees the default value.
 * @param workdir mympd working directory; must not be NULL
 * @param dir subdir; must not be NULL
 * @param name filename to read/write; must not be NULL
 * @param def_value optional default value as sds string (is freed by this function)
 * @param vcb validation callback from validate.h; can be NULL
 * @param write if true create the file if not exists
 * @return newly allocated sds string, or NULL if no default is available for a missing or invalid value
 */
sds state_file_rw_string_sds(sds workdir, const char *dir, const char *name, sds def_value, validate_callback vcb, bool write) {
    sds value = state_file_rw_string(workdir, dir, name, def_value, vcb, write);
    FREE_SDS(def_value);
    return value;
}

/**
 * Reads a string from a file or uses the default if the value is missing or invalid
 * @param workdir mympd working directory; must not be NULL
 * @param dir subdir; must not be NULL
 * @param name filename to read/write; must not be NULL
 * @param def_value optional default value as c string; can be NULL
 * @param vcb validation callback from validate.h; can be NULL
 * @param write if true create the file if not exists
 * @return newly allocated sds string, or NULL if no default is available for a missing or invalid value
 */
sds state_file_rw_string(sds workdir, const char *dir, const char *name, const char *def_value,
        validate_callback vcb, bool write)
{
    assert(workdir);
    assert(dir);
    assert(name);
    sds result = sdsempty();
    sds cfg_file = sdscatfmt(sdsempty(), "%S/%s/%s", workdir, dir, name);
    errno = 0;
    FILE *fp = fopen(cfg_file, OPEN_FLAGS_READ);
    if (fp == NULL) {
        if (errno != ENOENT) {
            MYMPD_LOG_ERROR(NULL, "Can not open file \"%s\"", cfg_file);
            MYMPD_LOG_ERRNO(NULL, errno);
        }
        if (write == true && def_value != NULL) {
            //file does not exist, create it with default value and return
            state_file_write(workdir, dir, name, def_value);
        }
        FREE_SDS(cfg_file);
        if (def_value == NULL) {
            FREE_SDS(result);
            return NULL;
        }
        return sdscat(result, def_value);
    }
    FREE_SDS(cfg_file);
    //file exists - read the value
    int nread = 0;
    errno = 0;
    result = sds_getfile_from_fp(result, fp, LINE_LENGTH_MAX, true, &nread);
    int errnum = errno;
    (void) fclose(fp);
    if (nread > 0 &&          //successfully read the value
        vcb != NULL &&        //has validation callback
        vcb(result) == false) //validation failed, return default
    {
        MYMPD_LOG_ERROR(NULL, "Validation failed for state \"%s\"", name);
        if (def_value == NULL) {
            FREE_SDS(result);
            return NULL;
        }
        sdsclear(result);
        return sdscat(result, def_value);
    }
    if (nread <= 0) {
        if (nread == FILE_ERROR) {
            MYMPD_LOG_WARN(NULL, "Error reading state file \"%s/%s\"", dir, name);
            MYMPD_LOG_ERRNO(NULL, errnum);
        }
        else if (nread == FILE_TO_BIG) {
            MYMPD_LOG_WARN(NULL, "State file \"%s/%s\" is too big", dir, name);
        }
        else if (nread == FILE_IS_EMPTY) {
            MYMPD_LOG_WARN(NULL, "State file \"%s/%s\" is empty", dir, name);
        }
        //error reading state file, use default
        if (def_value == NULL) {
            FREE_SDS(result);
            return NULL;
        }
        sdsclear(result);
        result = sdscat(result, def_value);
    }
    MYMPD_LOG_DEBUG(NULL, "State %s: %s", name, result);
    return result;
}

/**
 * Reads a bool from a file or uses the default if the file is missing.
 * Any value not starting with 't' is read as false. The default is only written if the file does not exist and write is true.
 * @param workdir mympd working directory
 * @param dir subdir
 * @param name filename to read/write
 * @param def_value default value
 * @param write if true create the file if not exists
 * @return newly allocated sds string
 */
bool state_file_rw_bool(sds workdir, const char *dir, const char *name, bool def_value, bool write) {
    bool value = def_value;
    sds line = state_file_rw_string(workdir, dir, name, def_value == true ? "true" : "false", NULL, write);
    if (sdslen(line) > 0) {
        value = line[0] == 't'
            ? true
            : false;
    }
    FREE_SDS(line);
    return value;
}

/**
 * Reads a tag name from a file and parses it to a mpd_tag_type.
 * Uses the default if the file is missing or the value is unknown. Writes the default only if the file does not exist and write is true.
 * @param workdir mympd working directory
 * @param dir subdir
 * @param name filename to read/write
 * @param def_value default value as mpd_tag_type
 * @param write if true create the file if not exists
 * @return parsed string as mpd_tag_type
 */
enum mpd_tag_type state_file_rw_tag(sds workdir, const char *dir, const char *name, enum mpd_tag_type def_value, bool write) {
    sds line = state_file_rw_string(workdir, dir, name, mpd_tag_name(def_value), NULL, write);
    enum mpd_tag_type value = sdslen(line) > 0
        ? mpd_tag_name_iparse(line)
        : def_value;
    FREE_SDS(line);
    return value == MPD_TAG_UNKNOWN
        ? def_value
        : value;
}

/**
 * Reads an int value from a file or uses the default if the file is missing or the value is invalid or out of range.
 * Invalid values in an existing file are not rewritten. The default is only written if the file does not exist and write is true.
 * @param workdir mympd working directory
 * @param dir subdir
 * @param name filename to read/write
 * @param def_value default value
 * @param min minimum value
 * @param max maximum value
 * @param write if true create the file if not exists
 * @return parsed int value or default
 */
int state_file_rw_int(sds workdir, const char *dir, const char *name, int def_value, int min, int max, bool write) {
    sds def_value_str = sdsfromlonglong((long long)def_value);
    sds line = state_file_rw_string(workdir, dir, name, def_value_str, NULL, write);
    FREE_SDS(def_value_str);
    int value;
    enum str2int_errno rc = str2int(&value, line);
    if (rc == STR2INT_SUCCESS && value >= min && value <= max) {
        FREE_SDS(line);
        return value;
    }
    MYMPD_LOG_WARN(NULL, "Invalid value \"%s\" for state \"%s\", using default", line, name);
    FREE_SDS(line);
    return def_value;
}

/**
 * Reads an unsigned value from a file or uses the default if the file is missing or the value is invalid or out of range.
 * Invalid values in an existing file are not rewritten. The default is only written if the file does not exist and write is true.
 * @param workdir mympd working directory
 * @param dir subdir
 * @param name filename to read/write
 * @param def_value default value
 * @param min minimum value
 * @param max maximum value
 * @param write if true create the file if not exists
 * @return parsed unsigned value or default
 */
unsigned state_file_rw_uint(sds workdir, const char *dir, const char *name, unsigned def_value, unsigned min, unsigned max, bool write) {
    sds def_value_str = sdsfromlonglong((long long)def_value);
    sds line = state_file_rw_string(workdir, dir, name, def_value_str, NULL, write);
    FREE_SDS(def_value_str);
    unsigned value;
    enum str2int_errno rc = str2uint(&value, line);
    if (rc == STR2INT_SUCCESS && value >= min && value <= max) {
        FREE_SDS(line);
        return value;
    }
    MYMPD_LOG_WARN(NULL, "Invalid value \"%s\" for state \"%s\", using default", line, name);
    FREE_SDS(line);
    return def_value;
}

/**
 * Writes the statefile using a value and its length.
 * @param workdir mympd working directory
 * @param subdir subdirectory
 * @param filename filename to write
 * @param value value to write to file
 * @param value_len length of value
 * @return true on success, else false
 */
static bool state_file_write_len(sds workdir, const char *subdir, const char *filename, const char *value, size_t value_len) {
    sds state_dir = sdscatfmt(sdsempty(), "%S/%s", workdir, subdir);
    bool rc = false;
    if (testdir(subdir, state_dir, true, true) < 2) {
        //dir exists or was created, write state file
        sds filepath = sdscatfmt(sdsempty(), "%S/%s", state_dir, filename);
        rc = write_data_to_file(filepath, value, value_len);
        FREE_SDS(filepath);
    }
    FREE_SDS(state_dir);
    return rc;
}

/**
 * Writes a NUL-terminated C-string value to a state file.
 * @param workdir mympd working directory
 * @param subdir subdirectory
 * @param filename filename to write
 * @param value C-string value to write to file
 * @return true on success, else false
 */
bool state_file_write(sds workdir, const char *subdir, const char *filename, const char *value) {
    return state_file_write_len(workdir, subdir, filename, value, strlen(value));
}

/**
 * Writes an SDS value to a state file.
 * @param workdir mympd working directory
 * @param subdir subdirectory
 * @param filename filename to write
 * @param value SDS value to write to file
 * @return true on success, else false
 */
bool state_file_write_sds(sds workdir, const char *subdir, const char *filename, sds value) {
    return state_file_write_len(workdir, subdir, filename, value, sdslen(value));
}
