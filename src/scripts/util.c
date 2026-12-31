/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Script thread utility functions
 */

#include "src/scripts/util.h"

#include "src/config/config_def.h"
#include "src/lib/api/response.h"
#include "src/lib/log.h"
#include "src/lib/mem.h"
#include "src/lib/sds/sds_extras.h"
#include "src/scripts/api_tmp.h"
#include "src/scripts/api_vars.h"
#include <time.h>

// Private definitions
static const char *lua_err_to_str(int rc);

// Public functions

/**
 * Saves in-memory states to disc. This is done on shutdown and on SIGHUP.
 * @param scripts_state pointer to central scripts state
 * @param free_data true=free the struct, else not
 */
void scripts_state_save(struct t_scripts_state *scripts_state, bool free_data) {
    if (scripts_vars_file_save(&scripts_state->var_list, scripts_state->config->workdir) == false) {
        MYMPD_LOG_ERROR(NULL, "Could not save script variables state");
    }
    if (free_data == true) {
        scripts_state_free(scripts_state);
    }
}

/**
 * Sets scripts_state defaults.
 * @param scripts_state pointer to central scripts state
 * @param config pointer to static config
 */
void scripts_state_default(struct t_scripts_state *scripts_state, struct t_config *config) {
    scripts_state->config = config;
    list_init(&scripts_state->var_list);
    list_init(&scripts_state->script_list);
    scripts_state->tmp_list = raxNew();
    scripts_state->tmp_list_next_exp = time(NULL) + 60;
}

/**
 * Callback function to free script_list user_data.
 * @param current list node
 */
void list_free_cb_script_list_user_data(struct t_list_node *current) {
    struct t_script_list_data *data = (struct t_script_list_data *)current->user_data;
    FREE_SDS(data->script);
    FREE_SDS(data->bytecode);
    FREE_PTR(current->user_data);
}

/**
 * Frees the scripts_state.
 * @param scripts_state pointer to central scripts state
 */
void scripts_state_free(struct t_scripts_state *scripts_state) {
    scripts_tmp_list_expire(scripts_state->tmp_list, true);
    list_clear(&scripts_state->var_list);
    list_clear_user_data(&scripts_state->script_list, list_free_cb_script_list_user_data);
    //struct itself
    FREE_PTR(scripts_state);
}

/**
 * Frees the t_script_thread_arg struct
 * @param script_thread_arg pointer to the struct to free
 */
void free_t_script_thread_arg(struct t_script_thread_arg *script_thread_arg) {
    FREE_SDS(script_thread_arg->script_name);
    FREE_SDS(script_thread_arg->partition);
    if (script_thread_arg->lua_vm != NULL) {
        lua_close(script_thread_arg->lua_vm);
    }
    FREE_PTR(script_thread_arg);
}

/**
 * Gets the result from script loading or execution
 * @param lua_vm lua instance
 * @param rc return code
 * @return newly allocated sds string with script return value or error string
 */
sds script_get_result(lua_State *lua_vm, int rc) {
    //it should be only one value on the stack
    int nr_return = lua_gettop(lua_vm);
    MYMPD_LOG_DEBUG(NULL, "Lua script returns %d values", nr_return);
    if (rc == 0) {
        if (nr_return != 1) {
            MYMPD_LOG_WARN(NULL, "Lua script returned %d values, expected exactly one", nr_return);
            lua_settop(lua_vm, 0);
            return sdsempty();
        }
        //success
        sds script_return_data;
        sds *http_reply = (sds *)luaL_testudata(lua_vm, 1, "mympd.http_reply");
        if (http_reply != NULL) {
            script_return_data = *http_reply;
            *http_reply = NULL;
        }
        else if (lua_type(lua_vm, 1) == LUA_TLIGHTUSERDATA) {
            script_return_data = (sds)lua_touserdata(lua_vm, 1);
        }
        else {
            const char *return_text = lua_tostring(lua_vm, 1);
            script_return_data = return_text != NULL ? sdsnew(return_text) : sdsempty();
        }
        if (script_return_data == NULL) {
            script_return_data = sdsempty();
        }
        MYMPD_LOG_DEBUG(NULL, "Got return data from script with %lu bytes", (unsigned long)sdslen(script_return_data));
        return script_return_data;
    }
    //error
    const char *error_text = lua_tostring(lua_vm, 1);
    const char *err_str = lua_err_to_str(rc);
    sds result = sdsnew(err_str);
    if (error_text != NULL) {
        result = sdscatfmt(result, ": %s", error_text);
    }
    lua_pop(lua_vm, nr_return);
    return result;
}

/**
 * Sends the scripts raw response to the webserver queue
 * @param conn_id mongoose connection id
 * @param partition MPD partition
 * @param data raw http response to send
 */
void send_script_raw_response(unsigned long conn_id, const char *partition, sds data) {
    struct t_work_response *response = create_response_new(RESPONSE_TYPE_RAW, conn_id, 0, INTERNAL_API_RAW, partition);
    response->data = sdscatsds(response->data, data);
    push_response(response);
}

/**
 * Sends the scripts raw error to the webserver queue
 * @param conn_id mongoose connection id
 * @param partition MPD partition
 * @param data raw http response to send
 */
void send_script_raw_error(unsigned long conn_id, const char *partition, const char *data) {
    struct t_work_response *response = create_response_new(RESPONSE_TYPE_RAW, conn_id, 0, INTERNAL_API_RAW, partition);
    sds body = sdscatfmt(sdsempty(), "<!DOCTYPE html><html><head><title>myMPD error</title></head><body>"
        "<h1>myMPD error</h1>"
        "<p>%s</p>"
        "</body></html>",
        data);
    response->data = sdscatfmt(response->data, "HTTP/1.1 500 Internal server error\r\n"
        "Content-Type: text/html\r\n"
        "Content-Length: %L\r\n"
        "Connection: close\r\n"
        "\r\n"
        "%s", sdslen(body), body);
    FREE_SDS(body);
    push_response(response);
}

// Private functions

/**
 * Returns a phrase for lua errors
 * @param rc return code of the lua script
 * @return error string literal
 */
static const char *lua_err_to_str(int rc) {
    switch(rc) {
        case LUA_ERRSYNTAX:
            return "Syntax error during precompilation";
        case LUA_ERRMEM:
            return "Memory allocation error";
        case LUA_ERRFILE:
            return "Can not open or read script file";
        case LUA_ERRRUN:
            return "Runtime error";
        case LUA_ERRERR:
            return "Error while running the message handler";
            break;
        default:
            return "Unknown error";
    }
}
