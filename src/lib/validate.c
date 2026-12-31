/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief String validation functions
 */

#include "src/lib/validate.h"

#include "src/lib/log.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep
#include "src/lib/search/search.h"
#include "src/lib/sticker.h"
#include "src/lib/utf8_wrapper.h"
#include "src/lib/webradio.h"
#include "src/mympd_client/playlists.h"

#include <assert.h>
#include <ctype.h>
#include <limits.h>
#include <string.h>

/**
 * Private definitions
 */

/**
 * Invalid characters for json strings
 */
static const char *invalid_json_chars = "\a\b\f\v";

/**
 * Invalid characters for keys and names
 */
static const char *invalid_name_chars = "\a\b\f\n\r\t\v";

/**
 * Invalid characters for filenames
 */
static const char *invalid_filename_chars = "\a\b\f\n\r\t\v/\\";

/**
 * Invalid characters for filepaths
 */
static const char *invalid_filepath_chars = "\a\b\f\n\r\t\v";

/**
 * Valid fields for views
 */
static const char *mympd_fields[]={
    // Columns for tags
    "Value",
    // Columns for songs
    "Name", "Pos", "Duration", "Type", "Priority", "LastPlayed", "Filename", "Filetype",
    "AudioFormat", "Last-Modified", "Lyrics", "Added", "Thumbnail",
    // Columns for stickers
    "playCount", "skipCount", "lastPlayed", "lastSkipped", "like", "rating", "elapsed", "userDefinedSticker",
     // Columns for webradiodb
    "Country", "Region", "Description", "Genres", "Homepage", "Languages", "Name", "StreamUri",
    "Codec", "Bitrate",
    // Columns for albums
    "DiscCount", "SongCount",
    // End
    0,
};

static bool check_for_invalid_chars(sds data, const char *invalid_chars);
static bool validate_json(sds data, char start, char end);
static bool validate_input_utf8(sds data);
static bool is_mympd_field(sds token);
static bool is_uri_with_scheme(sds data);

/**
 * Public functions
 */

/**
 * Checks if string is a json object
 * @param data sds string to check
 * @return true on success else false
 */
bool validate_json_object(sds data) {
    assert(data);
    return validate_json(data, '{', '}');
}

/**
 * Checks if string is a json array
 * @param data sds string to check
 * @return true on success else false
 */
bool validate_json_array(sds data) {
    assert(data);
    return validate_json(data, '[', ']');
}

/**
 * Checks if string is valid base64 encoded; ASCII whitespace is ignored
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isbase64(sds data) {
    assert(data);
    size_t encoded_len = 0;
    size_t padding = 0;
    bool seen_padding = false;
    for (size_t i = 0, len = sdslen(data); i < len; i++) {
        unsigned char c = (unsigned char)data[i];
        if (c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\f' || c == '\v') {
            continue;
        }
        if ((c >= 'A' && c <= 'Z') ||
            (c >= 'a' && c <= 'z') ||
            (c >= '0' && c <= '9') ||
            c == '+' || c == '/')
        {
            if (seen_padding == true) {
                return false;
            }
            encoded_len++;
        }
        else if (c == '=') {
            seen_padding = true;
            padding++;
            encoded_len++;
            if (padding > 2) {
                return false;
            }
        }
        else {
            return false;
        }
    }
    return encoded_len > 0 && encoded_len % 4 == 0;
}

/**
 * Checks if string is alphanumeric, including chars "_-"
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isalnum(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    for (size_t i = 0; i < sdslen(data); i++) {
        if (isalnum((unsigned char)data[i]) == 0 &&
            data[i] != '_' &&
            data[i] != '-')
        {
            MYMPD_LOG_WARN(NULL, "Found none alphanumeric character in string");
            return false;
        }
    }
    return true;
}

/**
 * Checks if string is a number
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isdigit(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    for (size_t i = 0; i < sdslen(data); i++) {
        if (isdigit((unsigned char)data[i]) == 0) {
            MYMPD_LOG_WARN(NULL, "Found none numeric character in string");
            return false;
        }
    }
    return true;
}

/**
 * Checks if string is printable
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isprint(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    for (size_t i = 0; i < sdslen(data); i++) {
        if (isprint((unsigned char)data[i]) == 0) {
            MYMPD_LOG_WARN(NULL, "Found none printable character in string");
            return false;
        }
    }
    return true;
}

/**
 * Checks if string is a hexcolor starting with #
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_ishexcolor(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    size_t len = sdslen(data);
    if ((len != 4 && len != 7) || data[0] != '#') {
        MYMPD_LOG_WARN(NULL, "Invalid hex color \"%s\"", data);
        return false;
    }
    for (size_t i = 1; i < len; i++) {
        if (isxdigit((unsigned char)data[i]) == 0) {
            MYMPD_LOG_WARN(NULL, "Found non-hex character in \"%s\"", data);
            return false;
        }
    }
    return true;
}

/**
 * Checks if string contains invalid chars
 * Invalid chars are "\a\b\f\n\r\t\v"
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isname(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    bool rc = check_for_invalid_chars(data, invalid_name_chars);
    if (rc == false) {
        MYMPD_LOG_WARN(NULL, "Found illegal name character");
    }
    return rc;
}

/**
 * Checks if string is a valid sticker name
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isstickername(sds data) {
    assert(data);
    bool rc = vcb_isname(data) &&
        strchr(data, '=') == NULL;
    if (rc == false) {
        MYMPD_LOG_WARN(NULL, "Invalid sticker name");
    }
    return rc;
}

/**
 * Checks if string contains invalid chars
 * Invalid chars are "\a\b\f\r\v"
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_istext(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    bool rc = check_for_invalid_chars(data, invalid_json_chars);
    if (rc == false) {
        MYMPD_LOG_WARN(NULL, "Found illegal text character");
    }
    return rc;
}

/**
 * Checks if string is a valid uri or filepath
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isuri(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false ||
        sdslen(data) == 0) {
        return false;
    }
    if (is_uri_with_scheme(data) == true) {
        return true;
    }
    return vcb_isfilepath(data);
}

/**
 * Checks if string is a valid stream uri
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isstreamuri(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false ||
        sdslen(data) == 0) {
        return false;
    }
    return is_uri_with_scheme(data);
}

/**
 * Checks if string is a valid filename
 * Does not emit a warning
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isfilename_silent(sds data) {
    assert(data);
    size_t len = sdslen(data);
    if (validate_input_utf8(data) == false ||
        len == 0 ||
        (len == 1 && data[0] == '.') ||
        (len == 2 && data[0] == '.' && data[1] == '.'))
    {
        return false;
    }
    return check_for_invalid_chars(data, invalid_filename_chars);
}

/**
 * Checks if string is a valid filename
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isfilename(sds data) {
    assert(data);
    bool rc = vcb_isfilename_silent(data);
    if (rc == false) {
        MYMPD_LOG_WARN(NULL, "Found illegal filename character");
    }
    return rc;
}

/**
 * Checks if string is a valid filename with path or path only.
 * Checks also for dir traversal.
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isfilepath(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false ||
        sdslen(data) == 0) {
        return false;
    }
    if (strstr(data, "://") != NULL) {
        MYMPD_LOG_WARN(NULL, "Illegal file path, found URI notation");
        return false;
    }
    if (check_dir_traversal(data) == false) {
        //prevent dir traversal
        MYMPD_LOG_WARN(NULL, "Found dir traversal in path \"%s\"", data);
        return false;
    }
    bool rc = check_for_invalid_chars(data, invalid_filepath_chars);
    if (rc == false) {
        MYMPD_LOG_WARN(NULL, "Found illegal character in file path");
    }
    return rc;
}

/**
 * Checks if string is a valid path + filename
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_ispathfilename(sds data) {
    assert(data);
    bool rc = vcb_isfilepath(data);
    if (rc == true) {
        return data[sdslen(data) - 1] == '/'
            ? false
            : true;
    }
    return false;
}

/**
 * Checks if string is a valid column name
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isfield(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    if (mpd_tag_name_iparse(data) != MPD_TAG_UNKNOWN ||
        is_mympd_field(data) == true)
    {
        return true;
    }
    MYMPD_LOG_WARN(NULL, "Unknown column: %s", data);
    return false;
}

/**
 * Checks if string is a valid comma separated list of tags
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_istaglist(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    size_t data_len = sdslen(data);
    if (data_len > (size_t)SSIZE_MAX) {
        MYMPD_LOG_WARN(NULL, "Tag list too long");
        return false;
    }

    int tokens_count = 0;
    sds *tokens = sdssplitlen(data, (ssize_t)sdslen(data), ",", 1, &tokens_count);
    for (int i = 0; i < tokens_count; i++) {
        sdstrim(tokens[i], " ");
        enum mpd_tag_type tag = mpd_tag_name_iparse(tokens[i]);
        if (tag == MPD_TAG_UNKNOWN) {
            MYMPD_LOG_WARN(NULL, "Unknown tag %s", tokens[i]);
            sdsfreesplitres(tokens, tokens_count);
            return false;
        }
    }
    sdsfreesplitres(tokens, tokens_count);
    return true;
}

/**
 * Checks if string is a valid MPD tag
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_ismpdtag(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    enum mpd_tag_type tag = mpd_tag_name_iparse(data);
    if (tag == MPD_TAG_UNKNOWN) {
        MYMPD_LOG_WARN(NULL, "Unknown tag %s", data);
        return false;
    }
    return true;
}

/**
 * Checks if string is a valid MPD tag or special value "any"
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_ismpdtag_or_any(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    if (strcmp(data, "any") == 0 ||
        strcmp(data, "filename") == 0)
    {
        return true;
    }
    return vcb_ismpdtag(data);
}

/**
 * Checks if string is a valid MPD sticker type
 * @param data sds string to check
 * @return true on success, else false
 */
bool vcb_ismpdstickertype(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    if (mympd_sticker_type_name_parse(data) == STICKER_TYPE_UNKNOWN) {
        MYMPD_LOG_WARN(NULL, "Unknown MPD sticker type \"%s\"", data);
        return false;
    }
    return true;
}

/**
 * Checks if string is a valid sort tag for mpd
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_ismpdsort(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    enum mpd_tag_type tag = mpd_tag_name_iparse(data);
    if (tag == MPD_TAG_UNKNOWN &&
        strcmp(data, "filename") != 0 &&
        strcmp(data, "shuffle") != 0 &&
        strcmp(data, "Last-Modified") != 0 &&
        strcmp(data, "Added") != 0 &&
        strcmp(data, "Date") != 0 &&
        strcmp(data, "Priority") != 0)
    {
        MYMPD_LOG_WARN(NULL, "Unknown sort tag \"%s\"", data);
        return false;
    }
    return true;
}

/**
 * Checks if string is a valid sort tag for mpd
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isplaylistsort(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    if (playlist_parse_sort(data) == PLSORT_UNKNOWN) {
        MYMPD_LOG_WARN(NULL, "Unknown playlist sort \"%s\"", data);
        return false;
    }
    return true;
}

/**
 * Checks if string is a valid sort tag for webradios
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_iswebradiosort(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    enum webradio_tag_type tag = webradio_tag_name_parse(data);
    if (tag == WEBRADIO_TAG_UNKNOWN) {
        MYMPD_LOG_WARN(NULL, "Unknown sort tag \"%s\"", data);
        return false;
    }
    return true;
}

/**
 * Checks if string is a valid sticker sort type
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isstickersort(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false ||
        sticker_sort_parse(data) == MPD_STICKER_SORT_UNKNOWN) {
        MYMPD_LOG_WARN(NULL, "Unknown sticker sort: %s", data);
        return false;
    }
    return true;
}

/**
 * Checks if string is valid sticker or mpd sort type
 * @param data sds string to check
 * @return bool true on success else false
 */
bool vcb_ismpd_sticker_sort(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    if (sticker_sort_parse(data) == MPD_STICKER_SORT_UNKNOWN &&
        vcb_ismpdsort(data) == false)
    {
        return false;
    }
    return true;
}

/**
 * Checks if string is a compare operator
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_isstickerop(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false ||
        sticker_oper_parse(data) == MPD_STICKER_OP_UNKNOWN) {
        MYMPD_LOG_WARN(NULL, "Unknown compare operator: %s", data);
        return false;
    }
    return true;
}

/**
 * Checks if string is a valid song search expression for mpd songs
 * Only some basic checks, we do not support the complete MPD search expression syntax.
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_issearchexpression_song(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    size_t len = sdslen(data);
    if (len == 0) {
        return true;
    }
    if (check_for_invalid_chars(data, invalid_name_chars) == false) {
        MYMPD_LOG_WARN(NULL, "Invalid character in song search expression \"%s\"", data);
        return false;
    }
    if (len < 2 ||
        data[0] != '(' ||
        data[len - 1] != ')')
    {
        MYMPD_LOG_ERROR(NULL, "String is not a valid search expression: \"%s\"", data);
        return false;
    }
    return true;
}

/**
 * Checks if string is a valid song search expression for webradios
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_issearchexpression_webradio(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    size_t len = sdslen(data);
    if (len == 0) {
        return true;
    }
    if (check_for_invalid_chars(data, invalid_name_chars) == false) {
        MYMPD_LOG_WARN(NULL, "Invalid character in webradio search expression \"%s\"", data);
        return false;
    }

    struct t_list *expr = search_expression_parse(data, SEARCH_TYPE_WEBRADIO);
    if (expr == NULL) {
        MYMPD_LOG_WARN(NULL, "Can not parse webradio search expression \"%s\"", data);
        return false;
    }
    search_expression_free(expr);
    return true;
}

/**
 * Checks if string is a valid song search expression for albums
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_issearchexpression_album(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    size_t len = sdslen(data);
    if (len == 0) {
        return true;
    }
    if (check_for_invalid_chars(data, invalid_name_chars) == false) {
        MYMPD_LOG_WARN(NULL, "Invalid character in album search expression \"%s\"", data);
        return false;
    }

    struct t_list *expr = search_expression_parse(data, SEARCH_TYPE_ALBUM);
    if (expr == NULL) {
        MYMPD_LOG_WARN(NULL, "Can not parse album search expression \"%s\"", data);
        return false;
    }
    search_expression_free(expr);
    return true;
}

/**
 * Checks if string is a valid song search expression supported by myMPD
 * @param data sds string to check
 * @return true on success else false
 */
bool vcb_issearchexpression_song_mympd(sds data) {
    assert(data);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    size_t len = sdslen(data);
    if (len == 0) {
        return true;
    }
    if (check_for_invalid_chars(data, invalid_name_chars) == false) {
        MYMPD_LOG_WARN(NULL, "Invalid character in myMPD song search expression \"%s\"", data);
        return false;
    }

    struct t_list *expr = search_expression_parse(data, SEARCH_TYPE_SONG);
    if (expr == NULL) {
        MYMPD_LOG_WARN(NULL, "Can not parse myMPD song search expression \"%s\"", data);
        return false;
    }
    search_expression_free(expr);
    return true;
}

/**
 * Private functions
 */

/**
 * Checks for a URI-style scheme followed by a non-empty value.
 * @param data sds string to check
 * @return true if the value has URI notation, else false
 */
static bool is_uri_with_scheme(sds data) {
    const char *separator = strstr(data, "://");
    if (separator == NULL ||
        separator == data ||
        separator[3] == '\0')
    {
        return false;
    }
    unsigned char first = (unsigned char)data[0];
    if (first > 0x7f || isalpha(first) == 0) {
        return false;
    }
    for (const unsigned char *p = (const unsigned char *)data + 1;
            (const char *)p < separator; p++)
    {
        if (*p > 0x7f ||
            (isalnum(*p) == 0 && *p != '+' && *p != '-' && *p != '.'))
        {
            return false;
        }
    }
    for (const unsigned char *p = (const unsigned char *)separator + 3; *p != '\0'; p++) {
        if (*p <= 0x20 || *p == 0x7f || *p == 0x5c) {
            return false;
        }
    }
    return true;
}

/**
 * Checks that input is valid UTF-8 and contains no embedded null bytes.
 * @param data sds string to check
 * @return true on success else false
 */
static bool validate_input_utf8(sds data) {
    assert(data);
    if (data == NULL) {
        return false;
    }
    size_t len = sdslen(data);
    if (memchr(data, '\0', len) != NULL ||
        utf8_wrap_validate(data, len) == false)
    {
        MYMPD_LOG_ERROR(NULL, "Input is not valid UTF-8 or contains a null byte");
        return false;
    }
    return true;
}

/**
 * Helper function to check for invalid chars in a string
 * @param data sds string to check
 * @param invalid_chars invalid characters
 * @return true on success else false
 */
static bool check_for_invalid_chars(sds data, const char *invalid_chars) {
    assert(data);
    assert(invalid_chars);
    size_t len = sdslen(data);
    for (size_t i = 0; i < len; i++) {
        if (data[i] == '\0' ||
            strchr(invalid_chars, data[i]) != NULL)
        {
            return false;
        }
        if (i + 1 < len && data[i] == '\\' &&
            (data[i + 1] == 'u' || data[i + 1] == 'U' || data[i + 1] == 'x'))
        {
            MYMPD_LOG_ERROR(NULL, "Unicode and hex escapes are forbidden");
            return false;
        }
    }
    return true;
}

/**
 * Helper function that checks string for json validity
 * @param data sds string to check
 * @param start char the string must start with
 * @param end char the string must end with
 * @return true on success else false
 */
static bool validate_json(sds data, char start, char end) {
    assert(data);
    assert(start);
    assert(end);
    if (validate_input_utf8(data) == false) {
        return false;
    }
    size_t len = sdslen(data);
    //only some basic checks
    if (len < 2 ||
        data[0] != start ||
        data[len - 1] != end)
    {
        MYMPD_LOG_ERROR(NULL, "String is not valid json");
        return false;
    }
    return check_for_invalid_chars(data, invalid_json_chars);
}

/**
 * Helper function that checks if token is a valid field name
 * @param token string to check
 * @return true on success else false
 */
static bool is_mympd_field(sds token) {
    assert(token);
    const char **ptr = mympd_fields;
    while (*ptr != 0) {
        if (strcmp(token, *ptr) == 0) {
            return true;
        }
        ++ptr;
    }
    return false;
}

/**
 * Checks for dir traversal attempts in string
 * @param str string to check
 * @return true if filepath is sane, else false
 */
bool check_dir_traversal(const char *str) {
    assert(str);
    size_t len = strlen(str);
    if (strncmp(str, "../", 3) == 0 ||
        strstr(str, "//") != NULL ||
        strstr(str, "/../") != NULL ||
        strstr(str, "/./") != NULL ||
        strcmp(str, "..") == 0 ||
        (len >= 3 && strcmp(str + len - 3, "/..") == 0))
    {
        return false;
    }
    return true;
}

/**
 * Checks if a child path is within a parent folder
 * @param parent parent folder path
 * @param child child path to check
 * @return true if child is within parent, else false
 */
bool path_in_folder(const char *parent, const char *child) {
    assert(parent);
    assert(child);
    size_t parent_len = strlen(parent);
    size_t child_len = strlen(child);

    if (parent_len == 0 ||
        child_len == 0 ||
        child_len <= parent_len ||
        strncmp(parent, child, parent_len) != 0 ||
        child[parent_len] != '/' ||
        check_dir_traversal(child) == false)
    {
        return false;
    }
    return true;
}
