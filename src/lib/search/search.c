/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Search implementation
 */

#include "src/lib/search/search.h"

#include "src/lib/datetime.h"
#include "src/lib/log.h"
#include "src/lib/mem.h"
#include "src/lib/number/convert.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/search/search_fuzzy.h"
#include "src/lib/search/search_pcre.h"
#include "src/lib/utf8_wrapper.h"

#include <ctype.h>
#include <inttypes.h>

#include <string.h>

/**
 * Private definitions
 */

/**
 * Search operators like them from MPD
 */
enum search_operators {
    SEARCH_OP_UNKNOWN = -1,
    SEARCH_OP_EQUAL,
    SEARCH_OP_STARTS_WITH,
    SEARCH_OP_CONTAINS,
    SEARCH_OP_NOT_EQUAL,
    SEARCH_OP_REGEX,
    SEARCH_OP_NOT_REGEX,
    SEARCH_OP_GREATER,
    SEARCH_OP_GREATER_EQUAL,
    SEARCH_OP_FUZZY,
    SEARCH_OP_LESS,
    SEARCH_OP_LESS_EQUAL,
};

/**
 * Search filter types
 */
enum search_filters {
    SEARCH_FILTER_ANY_TAG = -2,
    SEARCH_FILTER_MODIFIED_SINCE = -3,
    SEARCH_FILTER_ADDED_SINCE = -4,
    SEARCH_FILTER_FILE = -5,
    SEARCH_FILTER_BITRATE = -6,
    SEARCH_FILTER_BASE = -7,
    SEARCH_FILTER_PRIO = -8,
    SEARCH_FILTER_AUDIO_FORMAT = -9,
    SEARCH_FILTER_DISC_COUNT = -10,
    SEARCH_FILTER_SONG_COUNT = -11,
};

/**
 * Struct to hold a parsed search expression triple
 */
struct t_search_expression {
    int tag;                      //!< Tag to search in
    enum search_operators op;     //!< Search operator
    sds value;                    //!< Value
    char *value_utf8;             //!< Normalized utf8 value to match
    size_t value_utf8_len;        //!< Length of value_utf8
    int64_t value_i;              //!< Integer value to match
    pcre2_code *re_compiled;      //!< Compiled regex if operator is a regex
    pcre2_match_data *match_data; //!< Pcre match data to reuse
};

static int expr_get_tag_song(const char *p, size_t *len);
static int expr_get_tag_album(const char *p, size_t *len);
static int expr_get_tag_webradio(const char *p, size_t *len);
static int expr_get_op(const char *p, int tag, size_t *len);
static sds expr_get_value(const char *p, const char *end, int tag, sds buf, bool *rc);
static bool expr_parse_value(struct t_search_expression *expr);
static void *free_search_expression_struct(struct t_search_expression *expr);
static void free_search_expression_node(struct t_list_node *current);
static bool match_tag(const char *value, size_t value_len, struct t_search_expression *expr);
static bool exit_search_loop(bool rc, struct t_search_expression *expr);

/**
 * Public functions
 */

/**
 * Parses a mpd search expression string to a list
 * @param expression mpd search expression
 * @param type type of struct for the search expression
 * @return list of the expression or NULL on error
 */
struct t_list *search_expression_parse(const char *expression, enum search_type type) {
    struct t_list *expr_list = list_new();
    int count = 0;
    sds *tokens = sdssplitlen(expression, (ssize_t)strlen(expression), ") AND (", 7, &count);
    for (int j = 0; j < count; j++) {
        sdstrim(tokens[j], "() ");
        size_t token_len = sdslen(tokens[j]);
        if (token_len == 0) {
            MYMPD_LOG_ERROR(NULL, "Can not parse empty search expression token");
            search_expression_free(expr_list);
            expr_list = NULL;
            break;
        }
        MYMPD_LOG_DEBUG(NULL, "Parsing expression: %s", tokens[j]);
        struct t_search_expression *expr = malloc_assert(sizeof(struct t_search_expression));
        expr->value = sdsempty();
        expr->value_utf8 = NULL;
        expr->value_utf8_len = 0;
        expr->re_compiled = NULL;
        expr->match_data = NULL;
        char *p = tokens[j];
        char *end = p + token_len - 1;
        // Tag
        size_t skip;
        expr->tag = type == SEARCH_TYPE_SONG
            ? expr_get_tag_song(p, &skip)
            : type == SEARCH_TYPE_ALBUM
                ? expr_get_tag_album(p, &skip)
                : expr_get_tag_webradio(p, &skip);
        p += skip;
        if (expr->tag == MPD_TAG_UNKNOWN ||
            p > end)
        {
            MYMPD_LOG_ERROR(NULL, "Can not parse search expression, tag: %d, skip: %lu", expr->tag, (unsigned long)skip);
            free_search_expression_struct(expr);
            search_expression_free(expr_list);
            expr_list = NULL;
            break;
        }

        // Operator
        expr->op = expr_get_op(p, expr->tag, &skip);
        p += skip;
        if (expr->op == SEARCH_OP_UNKNOWN ||
            p > end)
        {
            MYMPD_LOG_ERROR(NULL, "Can not parse search expression, tag: %d, op: %d, skip: %lu", expr->tag, expr->op, (unsigned long)skip);
            free_search_expression_struct(expr);
            search_expression_free(expr_list);
            expr_list = NULL;
            break;
        }

        // Value
        bool rc;
        expr->value = expr_get_value(p, end, expr->tag, expr->value, &rc);
        if (rc == false ||
            expr_parse_value(expr) == false)
        {
            MYMPD_LOG_ERROR(NULL, "Can not parse search expression, tag: %d, op: %d, value: \"%s\"", expr->tag, expr->op, expr->value);
            free_search_expression_struct(expr);
            search_expression_free(expr_list);
            expr_list = NULL;
            break;
        }
        expr->value_utf8 = utf8_wrap_normalize(expr->value, sdslen(expr->value), &expr->value_utf8_len);
        list_push(expr_list, "", 0, NULL, expr);
        MYMPD_LOG_DEBUG(NULL, "Parsed expression tag: \"%d\", op: \"%d\", value:\"%s\"", expr->tag, expr->op, expr->value);
    }
    sdsfreesplitres(tokens, count);
    return expr_list;
}

/**
 * Frees the search expression list
 * @param expr_list pointer to the list
 */
void search_expression_free(struct t_list *expr_list) {
    if (expr_list == NULL) {
        return;
    }
    list_free_user_data(expr_list, free_search_expression_node);
}

/**
 * Implements search expressions for mpd songs.
 * @param song pointer to mpd song struct
 * @param expr_list expression list returned by parse_search_expression
 * @param any_tag_types tags for special "any" tag in expression
 * @return expression result
 */
bool search_expression_song(const struct mpd_song *song, const struct t_list *expr_list, const struct t_mympd_mpd_tags *any_tag_types) {
    struct t_mympd_mpd_tags one_tag;
    one_tag.len = 1;
    struct t_list_node *current = expr_list->head;
    while (current != NULL) {
        struct t_search_expression *expr = (struct t_search_expression *)current->user_data;
        switch (expr->tag) {
            case SEARCH_FILTER_MODIFIED_SINCE:
                if (expr->value_i > mpd_song_get_last_modified(song)) {
                    return false;
                }
                break;
            case SEARCH_FILTER_ADDED_SINCE:
                if (expr->value_i > mpd_song_get_added(song)) {
                    return false;
                }
                break;
            case SEARCH_FILTER_FILE:
                if (strcmp(mpd_song_get_uri(song), expr->value) != 0) {
                    return false;
                }
                break;
            case SEARCH_FILTER_BASE:
                if (strncmp(expr->value, mpd_song_get_uri(song), sdslen(expr->value)) != 0) {
                    return false;
                }
                break;
            case SEARCH_FILTER_PRIO:
                if (expr->value_i > mpd_song_get_prio(song)) {
                    return false;
                }
                break;
            case SEARCH_FILTER_AUDIO_FORMAT:
                // Not implemented
                break;
            default: {
                one_tag.tags[0] = (enum mpd_tag_type)expr->tag;
                const struct t_mympd_mpd_tags *tags = expr->tag == SEARCH_FILTER_ANY_TAG
                    ? any_tag_types  //any - use provided tags
                    : &one_tag;      //use only selected tag
                bool rc = false;
                for (size_t tag_count = 0; tag_count < tags->len; tag_count++) {
                    rc = false;
                    unsigned value_count = 0;
                    const char *value = NULL;
                    char *value_utf8 = NULL;
                    size_t value_utf8_len;
                    while ((value = mpd_song_get_tag(song, tags->tags[tag_count], value_count)) != NULL) {
                        value_utf8 = utf8_wrap_normalize(value, strlen(value), &value_utf8_len);
                        value_count++;
                        rc = match_tag(value_utf8, value_utf8_len, expr);
                        if (exit_search_loop(rc, expr) == true) {
                            FREE_PTR(value_utf8);
                            break;
                        }
                        FREE_PTR(value_utf8);
                    }
                    if (value_count == 0) {
                        //no tag value found
                        rc = expr->op == SEARCH_OP_NOT_EQUAL || expr->op == SEARCH_OP_NOT_REGEX
                            ? true
                            : false;
                    }
                    if (exit_search_loop(rc, expr) == true) {
                        break;
                    }
                }
                if (rc == false) {
                    //exit on first expression mismatch
                    return false;
                }
            }
        }
        current = current->next;
    }
    //complete expression has matched
    return true;
}

/**
 * Implements search expressions for albums.
 * @param album pointer to album struct
 * @param expr_list expression list returned by parse_search_expression
 * @param any_tag_types tags for special "any" tag in expression
 * @return expression result
 */
bool search_expression_album(const struct t_album *album, const struct t_list *expr_list, const struct t_mympd_mpd_tags *any_tag_types) {
    struct t_mympd_mpd_tags one_tag;
    one_tag.len = 1;
    struct t_list_node *current = expr_list->head;
    while (current != NULL) {
        struct t_search_expression *expr = (struct t_search_expression *)current->user_data;
        switch (expr->tag) {
            case SEARCH_FILTER_MODIFIED_SINCE:
                if (expr->value_i > album_get_last_modified(album)) {
                    return false;
                }
                break;
            case SEARCH_FILTER_ADDED_SINCE:
                if (expr->value_i > album_get_added(album)) {
                    return false;
                }
                break;
            case SEARCH_FILTER_FILE:
            case SEARCH_FILTER_BASE:
            case SEARCH_FILTER_PRIO:
            case SEARCH_FILTER_AUDIO_FORMAT:
                // Not implemented
                break;
            case SEARCH_FILTER_DISC_COUNT: {
                unsigned count = album_get_disc_count(album);
                if (expr->op == SEARCH_OP_EQUAL && expr->value_i != count) { return false; }
                if (expr->op == SEARCH_OP_GREATER && count <= expr->value_i) { return false; }
                if (expr->op == SEARCH_OP_LESS && count >= expr->value_i) { return false; }
                if (expr->op == SEARCH_OP_GREATER_EQUAL && count < expr->value_i) { return false; }
                if (expr->op == SEARCH_OP_LESS_EQUAL && count > expr->value_i) { return false; }
                break;
            }
            case SEARCH_FILTER_SONG_COUNT: {
                unsigned count = album_get_song_count(album);
                if (expr->op == SEARCH_OP_EQUAL && expr->value_i != count) { return false; }
                if (expr->op == SEARCH_OP_GREATER && count <= expr->value_i) { return false; }
                if (expr->op == SEARCH_OP_LESS && count >= expr->value_i) { return false; }
                if (expr->op == SEARCH_OP_GREATER_EQUAL && count < expr->value_i) { return false; }
                if (expr->op == SEARCH_OP_LESS_EQUAL && count > expr->value_i) { return false; }
                break;
            }
            default: {
                one_tag.tags[0] = (enum mpd_tag_type)expr->tag;
                const struct t_mympd_mpd_tags *tags = expr->tag == SEARCH_FILTER_ANY_TAG
                    ? any_tag_types  //any - use provided tags
                    : &one_tag;      //use only selected tag

                bool rc = false;
                for (size_t tag_count = 0; tag_count < tags->len; tag_count++) {
                    rc = false;
                    const char *value = NULL;
                    char *value_utf8 = NULL;
                    size_t value_utf8_len;
                    struct t_album_tag_iterator tag_iterator;
                    album_tag_iterator_init(&tag_iterator, album, tags->tags[tag_count]);
                    while ((value = album_tag_iterator_next(&tag_iterator)) != NULL) {
                        value_utf8 = utf8_wrap_normalize(value, strlen(value), &value_utf8_len);
                        rc = match_tag(value_utf8, value_utf8_len, expr);
                        if (exit_search_loop(rc, expr) == true) {
                            FREE_PTR(value_utf8);
                            break;
                        }
                        FREE_PTR(value_utf8);
                    }
                    if (value == NULL) {
                        //no tag value found
                        rc = expr->op == SEARCH_OP_NOT_EQUAL || expr->op == SEARCH_OP_NOT_REGEX
                            ? true
                            : false;
                    }
                    if (exit_search_loop(rc, expr) == true) {
                        break;
                    }
                }
                if (rc == false) {
                    //exit on first expression mismatch
                    return false;
                }
            }
        }
        current = current->next;
    }
    //complete expression has matched
    return true;
}

/**
 * Implements search expressions for webradios.
 * @param webradio pointer to webradio struct
 * @param expr_list expression list returned by parse_search_expression
 * @param any_tag_types tags for special "any" tag in expression
 * @return expression result
 */
bool search_expression_webradio(const struct t_webradio_data *webradio, const struct t_list *expr_list, const struct t_webradio_tags *any_tag_types) {
    struct t_webradio_tags one_tag;
    one_tag.len = 1;
    struct t_list_node *current = expr_list->head;
    while (current != NULL) {
        struct t_search_expression *expr = (struct t_search_expression *)current->user_data;
        switch (expr->tag) {
            case SEARCH_FILTER_BITRATE: {
                struct t_list_node *uris = webradio->uris.head;
                bool rc = false;
                while (uris != NULL) {
                    if (expr->value_i > uris->value_i) {
                        rc = true;
                        break;
                    }
                    uris = uris->next;
                }
                if (rc == false) {
                    return false;
                }
                break;
            }
            default: {
                one_tag.tags[0] = (enum webradio_tag_type)expr->tag;
                const struct t_webradio_tags *tags = expr->tag == SEARCH_FILTER_ANY_TAG
                    ? any_tag_types  //any - use provided tags
                    : &one_tag;      //use only selected tag

                bool rc = false;
                for (size_t tag_count = 0; tag_count < tags->len; tag_count++) {
                    rc = false;
                    unsigned value_count = 0;
                    const char *value = NULL;
                    char *value_utf8 = NULL;
                    size_t value_utf8_len;
                    while ((value = webradio_get_tag(webradio, tags->tags[tag_count], value_count)) != NULL) {
                        value_utf8 = utf8_wrap_normalize(value, strlen(value), &value_utf8_len);
                        value_count++;
                        rc = match_tag(value_utf8, value_utf8_len, expr);
                        if (exit_search_loop(rc, expr) == true) {
                            FREE_PTR(value_utf8);
                            break;
                        }
                        FREE_PTR(value_utf8);
                    }
                    if (value_count == 0) {
                        //no tag value found
                        rc = expr->op == SEARCH_OP_NOT_EQUAL || expr->op == SEARCH_OP_NOT_REGEX
                            ? true
                            : false;
                    }
                    if (exit_search_loop(rc, expr) == true) {
                        break;
                    }
                }
                if (rc == false) {
                    //exit on first expression mismatch
                    return false;
                }
            }
        }
        current = current->next;
    }
    //complete expression has matched
    return true;
}

/**
 * Private functions
 */

/**
 * Search expression matching against a tag value
 * @param value Value to match search expression against
 * @param value_len Value length
 * @param expr Search expression
 * @return true if search expression matches, else false
 */
static bool match_tag(const char *value, size_t value_len, struct t_search_expression *expr) {
    switch (expr->op) {
        case SEARCH_OP_CONTAINS:    return strstr(value, expr->value_utf8) != NULL;
        case SEARCH_OP_STARTS_WITH: return strncmp(value, expr->value_utf8, expr->value_utf8_len) == 0;
        case SEARCH_OP_EQUAL:       return strcmp(value, expr->value_utf8) == 0;
        case SEARCH_OP_REGEX:       return mympd_search_pcre_match(value, value_len, expr->re_compiled, expr->match_data);
        case SEARCH_OP_FUZZY:       return mympd_search_fuzzy_match(value, value_len, expr->value_utf8, expr->value_utf8_len);
        case SEARCH_OP_NOT_EQUAL:   return strcmp(value, expr->value_utf8) != 0;
        case SEARCH_OP_NOT_REGEX:   return mympd_search_pcre_match(value, value_len, expr->re_compiled, expr->match_data) == false;
        default:                    return false;
    }
}

/**
 * Determines if the search loop can end
 * @param rc Result of match_tag function
 * @param expr Search expression
 * @return true if search loop can be prematurely exited, else false
 */
static bool exit_search_loop(bool rc, struct t_search_expression *expr) {
    if (expr->op != SEARCH_OP_NOT_EQUAL &&
        expr->op != SEARCH_OP_NOT_REGEX)
    {
        //exit on first match
        if (rc == true) {
            return true;
        }
    }
    else if (rc == false) {
        //exit on first mismatch
        return true;
    }
    return false;
}

/**
 * Extracts the tag from a song search expression
 * @param p Pointer to start of expression
 * @param len Set to count of bytes parsed
 * @return MPD song tag, filter type or -1 on error
 */
static int expr_get_tag_song(const char *p, size_t *len) {
    size_t tag_len = 0;
    *len = 0;
    while (*p != ' ') {
        if (*p == '\0') {
            return MPD_TAG_UNKNOWN;
        }
        tag_len++;
        p++;
    }
    sds tag_str = sdsnewlen(p - tag_len, tag_len);
    int tag = mpd_tag_name_iparse(tag_str);
    if (tag == MPD_TAG_UNKNOWN) {
        if (strcasecmp(tag_str, "any") == 0) {
            tag = SEARCH_FILTER_ANY_TAG;
        }
        else if (strcasecmp(tag_str, "modified-since") == 0) {
            tag = SEARCH_FILTER_MODIFIED_SINCE;
        }
        else if (strcasecmp(tag_str, "added-since") == 0) {
            tag = SEARCH_FILTER_ADDED_SINCE;
        }
        else if (strcasecmp(tag_str, "file") == 0) {
            tag = SEARCH_FILTER_FILE;
        }
        else if (strcasecmp(tag_str, "base") == 0) {
            tag = SEARCH_FILTER_BASE;
        }
        else if (strcasecmp(tag_str, "prio") == 0) {
            tag = SEARCH_FILTER_PRIO;
        }
        else if (strcasecmp(tag_str, "AudioFormat") == 0) {
            tag = SEARCH_FILTER_AUDIO_FORMAT;
        }
        else {
            FREE_SDS(tag_str);
            return MPD_TAG_UNKNOWN;
        }
    }
    FREE_SDS(tag_str);
    while (*p == ' ') {
        tag_len++;
        p++;
    }
    *len = tag_len;
    return tag;
}

/**
 * Extracts the tag from a song search expression
 * @param p Pointer to start of expression
 * @param len Set to count of bytes parsed
 * @return MPD song tag, filter type or -1 on error
 */
static int expr_get_tag_album(const char *p, size_t *len) {
    size_t tag_len = 0;
    *len = 0;
    while (*p != ' ') {
        if (*p == '\0') {
            return MPD_TAG_UNKNOWN;
        }
        tag_len++;
        p++;
    }
    sds tag_str = sdsnewlen(p - tag_len, tag_len);
    int tag = mpd_tag_name_iparse(tag_str);
    if (tag == MPD_TAG_UNKNOWN) {
        if (strcasecmp(tag_str, "any") == 0) {
            tag = SEARCH_FILTER_ANY_TAG;
        }
        else if (strcasecmp(tag_str, "modified-since") == 0) {
            tag = SEARCH_FILTER_MODIFIED_SINCE;
        }
        else if (strcasecmp(tag_str, "added-since") == 0) {
            tag = SEARCH_FILTER_ADDED_SINCE;
        }
        else if (strcasecmp(tag_str, "file") == 0) {
            tag = SEARCH_FILTER_FILE;
        }
        else if (strcasecmp(tag_str, "base") == 0) {
            tag = SEARCH_FILTER_BASE;
        }
        else if (strcasecmp(tag_str, "prio") == 0) {
            tag = SEARCH_FILTER_PRIO;
        }
        else if (strcasecmp(tag_str, "AudioFormat") == 0) {
            tag = SEARCH_FILTER_AUDIO_FORMAT;
        }
        else if (strcasecmp(tag_str, "DiscCount") == 0) {
            tag = SEARCH_FILTER_DISC_COUNT;
        }
        else if (strcasecmp(tag_str, "SongCount") == 0) {
            tag = SEARCH_FILTER_SONG_COUNT;
        }
        else {
            FREE_SDS(tag_str);
            return MPD_TAG_UNKNOWN;
        }
    }
    FREE_SDS(tag_str);
    while (*p == ' ') {
        tag_len++;
        p++;
    }
    *len = tag_len;
    return tag;
}

/**
 * Extracts the tag from a webradio search expression
 * @param p Pointer to start of expression
 * @param len Set to count of bytes parsed
 * @return Webradio tag, filter type or -1 on error
 */
static int expr_get_tag_webradio(const char *p, size_t *len) {
    size_t tag_len = 0;
    *len = 0;
    while (*p != ' ') {
        if (*p == '\0') {
            return WEBRADIO_TAG_UNKNOWN;
        }
        tag_len++;
        p++;
    }
    sds tag_str = sdsnewlen(p - tag_len, tag_len);
    int tag = webradio_tag_name_parse(tag_str);
    if (tag == WEBRADIO_TAG_UNKNOWN) {
        if (strcasecmp(tag_str, "any") == 0) {
            tag = SEARCH_FILTER_ANY_TAG;
        }
    }
    FREE_SDS(tag_str);
    while (*p == ' ') {
        tag_len++;
        p++;
    }
    *len = tag_len;
    return tag;
}

/**
 * Extracts the search operator
 * @param p Pointer to start of operator in the expression
 * @param tag Filter type
 * @param len Set to count of bytes parsed
 * @return Search operator or -1 on error
 */
static int expr_get_op(const char *p, int tag, size_t *len) {
    *len = 0;
    switch (tag) {
        case SEARCH_FILTER_MODIFIED_SINCE:
        case SEARCH_FILTER_ADDED_SINCE:
        case SEARCH_FILTER_BITRATE:
            return SEARCH_OP_GREATER;
        case SEARCH_FILTER_BASE:
            return SEARCH_OP_STARTS_WITH;
        case SEARCH_FILTER_FILE:
            return SEARCH_OP_EQUAL;
    }
    size_t op_len = 0;
    *len = 0;
    while (*p != ' ') {
        if (*p == '\0') {
            return SEARCH_OP_UNKNOWN;
        }
        op_len++;
        p++;
    }
    int op = SEARCH_OP_UNKNOWN;
    sds op_str = sdsnewlen(p - op_len, op_len);
    if (strcmp(op_str, "contains") == 0) { op = SEARCH_OP_CONTAINS; }
    else if (strcmp(op_str, "starts_with") == 0) { op = SEARCH_OP_STARTS_WITH; }
    else if (strcmp(op_str, "==") == 0) { op = SEARCH_OP_EQUAL; }
    else if (strcmp(op_str, "!=") == 0) { op = SEARCH_OP_NOT_EQUAL; }
    else if (strcmp(op_str, "=~") == 0) { op = SEARCH_OP_REGEX; }
    else if (strcmp(op_str, "!~") == 0) { op = SEARCH_OP_NOT_REGEX; }
    else if (strcmp(op_str, "~~") == 0) { op = SEARCH_OP_FUZZY; }
    else if (tag == SEARCH_FILTER_PRIO && strcmp(op_str, ">=") == 0) { op = SEARCH_OP_GREATER_EQUAL; }
    else if (tag == SEARCH_FILTER_DISC_COUNT || tag == SEARCH_FILTER_SONG_COUNT) {
        if (strcmp(op_str, "==") == 0) { op = SEARCH_OP_EQUAL; }
        else if (strcmp(op_str, ">") == 0) { op = SEARCH_OP_GREATER; }
        else if (strcmp(op_str, "<") == 0) { op = SEARCH_OP_LESS; }
        else if (strcmp(op_str, ">=") == 0) { op = SEARCH_OP_GREATER_EQUAL; }
        else if (strcmp(op_str, "<=") == 0) { op = SEARCH_OP_LESS_EQUAL; }
    }
    FREE_SDS(op_str);
    while (*p == ' ') {
        op_len++;
        p++;
    }
    *len = op_len;
    return op;
}

/**
 * Extracts the value to search for
 * @param p Pointer to start of value in the expression
 * @param end Pointer to end of the expression
 * @param tag Filter type
 * @param buf Already allocated sds string to append the value
 * @param rc Set to true on success, else false
 * @return Pointer to buf
 */
static sds expr_get_value(const char *p, const char *end, int tag, sds buf, bool *rc) {
    if (tag == SEARCH_FILTER_PRIO ||
        tag == SEARCH_FILTER_DISC_COUNT ||
        tag == SEARCH_FILTER_SONG_COUNT)
    {
        // Value is not in quotes and must be a number
        while (*p != '\0') {
            if (isdigit((unsigned char)*p) == 0) {
                *rc = false;
                return buf;
            }
            buf = sds_catchar(buf, *p);
            p++;
        }
        *rc = true;
        return buf;
    }
    // Value must be enclosed in quotes
    if (*p != '\'' && *p != '"') {
        *rc = false;
        return buf;
    }
    // Must end with same quote type
    if (p == end || *p != *end) {
        *rc = false;
        return buf;
    }
    p++;
    // Parse and unescape value
    while (p < end) {
        if (*p == '\\') {
            if (p + 1 >= end) {
                // Escape char should not be the last
                *rc = false;
                return buf;
            }
            // Skip escaping backslash
            p++;
        }
        buf = sds_catchar(buf, *p);
        p++;
    }
    *rc = true;
    return buf;
}

/**
 * Parses the search expression value
 * @param expr The parsed search expression
 * @return true on success, else false
 */
static bool expr_parse_value(struct t_search_expression *expr) {
    if (expr->tag == SEARCH_FILTER_BITRATE ||
        expr->tag == SEARCH_FILTER_PRIO ||
        expr->tag == SEARCH_FILTER_DISC_COUNT ||
        expr->tag == SEARCH_FILTER_SONG_COUNT)
    {
        // Convert to number
        if (str2int64(&expr->value_i, expr->value) != STR2INT_SUCCESS) {
            MYMPD_LOG_ERROR(NULL, "Can not parse search expression, invalid number");
            return false;
        }
    }
    else if (expr->tag == SEARCH_FILTER_ADDED_SINCE ||
             expr->tag == SEARCH_FILTER_MODIFIED_SINCE)
    {
        // Parse date
        expr->value_i = parse_date(expr->value);
        if (expr->value_i == 0) {
            return false;
        }
    }
    else if (expr->tag == SEARCH_FILTER_AUDIO_FORMAT) {
        // Not implemented
        return true;
    }
    else if (expr->op == SEARCH_OP_REGEX ||
             expr->op == SEARCH_OP_NOT_REGEX)
    {
        // Compile regex
        expr->re_compiled = mympd_search_pcre_compile(expr->value);
        if (expr->re_compiled == NULL) {
            return false;
        }
        expr->match_data = pcre2_match_data_create_from_pattern(expr->re_compiled, NULL);
        if (expr->match_data == NULL) {
            return false;
        }
    }
    return true;
}

/**
 * Frees the t_search_expression struct
 * @param expr pointer to t_search_expression struct
 * @return NULL
 */
static void *free_search_expression_struct(struct t_search_expression *expr) {
    FREE_SDS(expr->value);
    FREE_PTR(expr->value_utf8);
    pcre2_code_free(expr->re_compiled);
    pcre2_match_data_free(expr->match_data);
    FREE_PTR(expr);
    return NULL;
}

/**
 * Callback function for freeing a list node with t_search_expression user_data
 * @param current pointer to list node
 */
static void free_search_expression_node(struct t_list_node *current) {
    struct t_search_expression *expr = (struct t_search_expression *)current->user_data;
    free_search_expression_struct(expr);
}
