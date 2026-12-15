/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Lua script functions
 */

#include "compile_time.h"
#include "src/scripts/scripts_lua.h"

#include "src/config/config_def.h"
#include "src/lib/json/json_rpc.h"
#include "src/lib/log.h"
#include "src/lib/mem.h"
#include "src/lib/msg_queue.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/thread.h"
#include "src/lib/utility.h"
#include "src/scripts/interface.h"
#include "src/scripts/interface_caches.h"
#include "src/scripts/interface_http.h"
#ifdef MYMPD_ENABLE_MYGPIOD
    #include "src/scripts/interface_mygpio.h"
#endif
#include "src/scripts/interface_mympd_api.h"
#include "src/scripts/interface_util.h"
#include "src/scripts/scripts_worker.h"

#include <stdatomic.h>
#include <string.h>

#ifdef MYMPD_EMBEDDED_ASSETS
    //embedded files for release build
    #include "lualibs.c"
#endif

// Private definitions

static int create_lua_vm(struct t_script_thread_arg *script_arg);
static int script_load(struct t_script_thread_arg *script_arg, const char *script);
static int script_load_bytecode(struct t_script_thread_arg *script_arg, sds bytecode);
static bool script_worker_reserve(void);
static void script_start_error(enum script_start_events start_event, unsigned long conn_id,
        const char *partition, const char *message, sds *error);
static int save_bytecode(lua_State *lua_vm, struct t_script_list_data *data);
static void populate_lua_global_vars(struct t_scripts_state *scripts_state,
        struct t_script_thread_arg *script_arg, struct t_list *arguments);
static void register_lua_functions(lua_State *lua_vm);
static int mympd_luaopen(lua_State *lua_vm, const char *lualib);

// Public functions

/**
 * Executes the script in a new thread.
 * @param scripts_state Pointer to script_state
 * @param scriptname Script name to execute
 * @param arguments Script arguments
 * @param partition MPD Partition
 * @param start_event Event starting the script
 * @param request_id Jsonrpc ID
 * @param conn_id Mongoose request id
 * @param error Pointer to already allocated sds string for the error message
 * @return true on success, else false
 */
bool script_start(struct t_scripts_state *scripts_state, sds scriptname, struct t_list *arguments,
        const char *partition, enum script_start_events start_event,
        unsigned request_id, unsigned long conn_id, sds *error)
{
    if (script_worker_reserve() == false) {
        script_start_error(start_event, conn_id, partition,
                "Too many script worker threads already running.", error);
        return false;
    }

    // Load script from list
    struct t_list_node *script = list_get_node(&scripts_state->script_list, scriptname);
    if (script == NULL) {
        MYMPD_LOG_ERROR(partition, "Script not found: \"%s\"", scriptname);
        script_start_error(start_event, conn_id, partition, "Script not found.", error);
        atomic_fetch_sub(&script_worker_threads, 1);
        return false;
    }

    struct t_script_thread_arg *script_arg = malloc_assert(sizeof(struct t_script_thread_arg));
    script_arg->partition = sdsnew(partition);
    script_arg->start_event = start_event;
    script_arg->conn_id = start_event == SCRIPT_START_HTTP ? conn_id : 0;
    script_arg->request_id = request_id;
    script_arg->config = scripts_state->config;
    script_arg->lua_vm = NULL;
    script_arg->script_name = sdsdup(scriptname);
    int rc;

    #ifdef MYMPD_DEBUG
        MEASURE_INIT
        MEASURE_START
    #endif
    struct t_script_list_data *data = (struct t_script_list_data *)script->user_data;
    if (data->bytecode == NULL) {
        MYMPD_LOG_DEBUG(partition, "Compiling lua script");
        rc = script_load(script_arg, data->script);
        if (rc == 0) {
            if (save_bytecode(script_arg->lua_vm, data) == 0) {
                MYMPD_LOG_DEBUG(partition, "Lua byte code cached successfully");
            }
            else {
                MYMPD_LOG_ERROR(partition, "Error caching lua bytecode");
            }
        }
    }
    else {
        MYMPD_LOG_DEBUG(partition, "Loading cached lua bytecode");
        rc = script_load_bytecode(script_arg, data->bytecode);
    }
    #ifdef MYMPD_DEBUG
        MEASURE_END
        MEASURE_PRINT(partition, "SCRIPT_START")
    #endif

    if (rc != 0 || script_arg->lua_vm == NULL) {
        sds result = script_arg->lua_vm == NULL
            ? sdscat(sdsempty(), rc == LUA_ERRMEM ? "Memory allocation error creating Lua instance." : "Error creating Lua instance.")
            : script_get_result(script_arg->lua_vm, rc);
        MYMPD_LOG_ERROR(script_arg->partition, "Error loading script %s: %s", script_arg->script_name, result);
        script_start_error(start_event, conn_id, partition, result, error);
        FREE_SDS(result);
        free_t_script_thread_arg(script_arg);
        atomic_fetch_sub(&script_worker_threads, 1);
        return false;
    }

    populate_lua_global_vars(scripts_state, script_arg, arguments);

    //execute script
    pthread_t scripts_worker_thread;
    pthread_attr_t attr;
    const char *thread_error = "Can not create script worker thread";
    int thread_rc = pthread_attr_init(&attr);
    if (thread_rc == 0) {
        thread_rc = pthread_attr_setdetachstate(&attr, PTHREAD_CREATE_DETACHED);
        if (thread_rc == 0) {
            thread_rc = pthread_create(&scripts_worker_thread, &attr, script_run, script_arg);
        }
        else {
            thread_error = "Can not set script worker thread to detached";
        }
        if (pthread_attr_destroy(&attr) != 0) {
            MYMPD_LOG_ERROR(NULL, "Can not destroy script thread attributes");
        }
    }
    else {
        thread_error = "Can not initialize script worker thread attributes";
    }
    if (thread_rc != 0) {
        MYMPD_LOG_ERROR(NULL, "%s", thread_error);
        script_start_error(start_event, conn_id, partition, thread_error, error);
        free_t_script_thread_arg(script_arg);
        atomic_fetch_sub(&script_worker_threads, 1);
        return false;
    }
    mympd_queue_expire_age(script_worker_queue, 120);
    return true;
}

/**
 * Validates (compiles) a lua script
 * @param config Pointer to config
 * @param scriptname name of the script
 * @param script the script itself
 * @param error already allocated sds string to hold the error message
 * @return true on success, else false
 */
bool script_validate(struct t_config *config, sds scriptname, sds script, sds *error) {
    struct t_script_thread_arg script_arg = {0};
    script_arg.script_name = scriptname;
    script_arg.config = config;

    int rc = script_load(&script_arg, script);
    if (script_arg.lua_vm == NULL) {
        *error = sdscat(*error, rc == LUA_ERRMEM
            ? "Memory allocation error creating Lua instance."
            : "Error creating Lua instance.");
        return false;
    }
    sds result = script_get_result(script_arg.lua_vm, rc);
    lua_close(script_arg.lua_vm);
    if (rc == 0) {
        FREE_SDS(result);
        return true;
    }
    //compilation error
    MYMPD_LOG_ERROR(NULL, "Error validating script %s: %s", script_arg.script_name, result);
    *error = sdscatsds(*error, result);
    FREE_SDS(result);
    return false;
}

// Private functions

/**
 * Creates the lua instance and opens the standard and myMPD libraries
 * @param script_arg
 * @return 0 on success, else a Lua error status
 */
static int create_lua_vm(struct t_script_thread_arg *script_arg) {
    script_arg->lua_vm = luaL_newstate();
    if (script_arg->lua_vm == NULL) {
        MYMPD_LOG_ERROR(script_arg->partition, "Memory allocation error in luaL_newstate");
        return LUA_ERRMEM;
    }
    luaL_openlibs(script_arg->lua_vm);
    int rc = mympd_luaopen(script_arg->lua_vm, "json");
    if (rc == 0) {
        rc = mympd_luaopen(script_arg->lua_vm, "mympd");
    }
    if (rc != 0) {
        return rc;
    }
    register_lua_functions(script_arg->lua_vm);
    return 0;
}

/**
 * Loads the script from a string
 * @param script_arg pointer to t_script_thread_arg struct
 * @param script script to load
 * @return Lua status code, 0 on success
 */
static int script_load(struct t_script_thread_arg *script_arg, const char *script) {
    int rc = create_lua_vm(script_arg);
    return rc == 0
        ? luaL_loadstring(script_arg->lua_vm, script)
        : rc;
}

/**
 * Loads the cached bytecode
 * This should be faster than compiling the script on each execution.
 * @param script_arg pointer to t_script_thread_arg struct
 * @param bytecode compiled lua script
 * @return Lua status code, 0 on success
 */
static int script_load_bytecode(struct t_script_thread_arg *script_arg, sds bytecode) {
    int rc = create_lua_vm(script_arg);
    return rc == 0
        ? luaL_loadbuffer(script_arg->lua_vm, bytecode, sdslen(bytecode), script_arg->script_name)
        : rc;
}

/**
 * Callback function for lua_dump to save the lua script bytecode
 * @param lua_vm lua state
 * @param p chunk to write
 * @param sz chunk size
 * @param ud user data
 * @return 0 on success
 */
static int dump_cb(lua_State *lua_vm, const void* p, size_t sz, void* ud) {
    (void)lua_vm;
    // Lua 5.5 signals the end of a dump with a NULL, zero-length block.
    if (p == NULL) {
        return 0;
    }
    struct t_script_list_data *data = (struct t_script_list_data *)ud;
    data->bytecode = sdscatlen(data->bytecode, p, sz);
    return 0;
}

/**
 * Saves the lua bytecode
 * @param lua_vm lua state
 * @param data pointer to script_list data
 * @return 0 on success
 */
static int save_bytecode(lua_State *lua_vm, struct t_script_list_data *data) {
    FREE_SDS(data->bytecode);
    data->bytecode = sdsempty();
    return lua_dump(lua_vm, dump_cb, data, false);
}

/**
 * Populate the global vars for script execution
 * @param scripts_state pointer to scripts_state
 * @param script_arg pointer to t_script_thread_arg struct
 * @param arguments list of arguments
 */
static void populate_lua_global_vars(struct t_scripts_state *scripts_state,
        struct t_script_thread_arg *script_arg, struct t_list *arguments)
{
    // Set myMPD config as a global
    lua_pushlightuserdata(script_arg->lua_vm, script_arg->config);
    lua_setglobal(script_arg->lua_vm, "mympd_config");
    // Set global mympd_env lua table
    lua_newtable(script_arg->lua_vm);
    populate_lua_table_field_p(script_arg->lua_vm, "partition", script_arg->partition);
    populate_lua_table_field_i(script_arg->lua_vm, "requestid", script_arg->request_id);
    populate_lua_table_field_p(script_arg->lua_vm, "scriptevent", script_start_event_name(script_arg->start_event));
    populate_lua_table_field_p(script_arg->lua_vm, "scriptname", script_arg->script_name);
    sds cachedir = sdscatfmt(sdsempty(), "%s/%s", script_arg->config->cachedir,  DIR_CACHE_COVER);
    populate_lua_table_field_p(script_arg->lua_vm, "cachedir_cover", cachedir);
    sdsclear(cachedir);
    cachedir = sdscatfmt(cachedir, "%s/%s", script_arg->config->cachedir,  DIR_CACHE_LYRICS);
    populate_lua_table_field_p(script_arg->lua_vm, "cachedir_lyrics", cachedir);
    sdsclear(cachedir);
    cachedir = sdscatfmt(cachedir, "%s/%s", script_arg->config->cachedir,  DIR_CACHE_MISC);
    populate_lua_table_field_p(script_arg->lua_vm, "cachedir_misc", cachedir);
    sdsclear(cachedir);
    cachedir = sdscatfmt(cachedir, "%s/%s", script_arg->config->cachedir,  DIR_CACHE_THUMBS);
    populate_lua_table_field_p(script_arg->lua_vm, "cachedir_thumbs", cachedir);
    FREE_SDS(cachedir);
    populate_lua_table_field_p(script_arg->lua_vm, "workdir", script_arg->config->workdir);
    // User defined variables
    lua_pushstring(script_arg->lua_vm, "var");
    lua_newtable(script_arg->lua_vm);
    struct t_list_node *current = scripts_state->var_list.head;
    while (current != NULL) {
        populate_lua_table_field_p(script_arg->lua_vm, current->key, current->value_p);
        current = current->next;
    }
    lua_settable(script_arg->lua_vm, -3);
    // Set the global variable
    lua_setglobal(script_arg->lua_vm, "mympd_env");

    // Set global arguments lua table
    lua_newtable(script_arg->lua_vm);
    if (arguments->length > 0) {
        current = arguments->head;
        while (current != NULL) {
            populate_lua_table_field_p(script_arg->lua_vm, current->key, current->value_p);
            current = current->next;
        }
    }
    lua_setglobal(script_arg->lua_vm, "mympd_arguments");
}

/**
 * Reserves a slot for a script being initialized or executed.
 * @return true if a slot was reserved, else false
 */
static bool script_worker_reserve(void) {
    int active = atomic_fetch_add(&script_worker_threads, 1);
    if (active <= MAX_SCRIPT_WORKER_THREADS) {
        return true;
    }
    atomic_fetch_sub(&script_worker_threads, 1);
    return false;
}

/**
 * Routes an error to the caller or notifies the client for asynchronous events.
 * @param start_event Event starting the script
 * @param conn_id Mongoose connection id
 * @param partition MPD partition
 * @param message Error message
 * @param error Error output for synchronous API requests
 */
static void script_start_error(enum script_start_events start_event, unsigned long conn_id,
        const char *partition, const char *message, sds *error)
{
    if (start_event == SCRIPT_START_HTTP) {
        send_script_raw_error(conn_id, partition, message);
    }
    else if (start_event == SCRIPT_START_TIMER || start_event == SCRIPT_START_TRIGGER) {
        send_jsonrpc_notify(JSONRPC_FACILITY_SCRIPT, JSONRPC_SEVERITY_ERROR, partition, message);
    }
    else {
        *error = sdscat(*error, message);
    }
}

/**
 * Loads a lua library from filesystem or embedded in release
 * @param lua_vm lua instance
 * @param lualib lua library to load
 * @return Lua status code, 0 on success
 */
static int mympd_luaopen(lua_State *lua_vm, const char *lualib) {
    MYMPD_LOG_DEBUG(NULL, "Loading lua library %s", lualib);
    #ifdef MYMPD_EMBEDDED_ASSETS
        int rc;
        if (strcmp(lualib, "json") == 0) {
            rc = luaL_loadbuffer(lua_vm, (const char *)json_lua_data, json_lua_size, lualib);
        }
        else if (strcmp(lualib, "mympd") == 0) {
            rc = luaL_loadbuffer(lua_vm, (const char *)mympd_lua_data, mympd_lua_size, lualib);
        }
        else {
            lua_pushfstring(lua_vm, "Unknown Lua library: %s", lualib);
            return LUA_ERRRUN;
        }
        if (rc == 0) {
            rc = lua_pcall(lua_vm, 0, 1, 0);
        }
    #else
        sds filename = sdscatfmt(sdsempty(), "%s/%s.lua", MYMPD_LUALIBS_PATH, lualib);
        int rc = luaL_dofile(lua_vm, filename);
        FREE_SDS(filename);
    #endif
    int nr_return = lua_gettop(lua_vm);
    MYMPD_LOG_DEBUG(NULL, "Lua library returns %d values", nr_return);
    if (rc != 0) {
        const char *error = lua_tostring(lua_vm, -1);
        MYMPD_LOG_ERROR(NULL, "Error loading library \"%s\": \"%s\"", lualib,
            error != NULL ? error : "Unknown Lua error");
        return rc;
    }
    lua_settop(lua_vm, 0);
    return 0;
}

/**
 * Registers myMPD specific lua functions
 * @param lua_vm lua instance
 */
static void register_lua_functions(lua_State *lua_vm) {
    lua_register(lua_vm, "mympd_api", lua_mympd_api);
    lua_register(lua_vm, "mympd_http_client", lua_http_client);
    lua_register(lua_vm, "mympd_http_download", lua_http_download);
    lua_register(lua_vm, "mympd_http_serve_file", lua_http_serve_file);
    lua_register(lua_vm, "mympd_http_serve_file_from_cache", lua_http_serve_http_cache_file);
    lua_register(lua_vm, "mympd_util_hash", lua_util_hash);
    lua_register(lua_vm, "mympd_util_urlencode", lua_util_urlencode);
    lua_register(lua_vm, "mympd_util_urldecode", lua_util_urldecode);
    lua_register(lua_vm, "mympd_util_log", lua_util_log);
    lua_register(lua_vm, "mympd_util_notify", lua_util_notify);
    lua_register(lua_vm, "mympd_util_sleep", lua_util_sleep);
    lua_register(lua_vm, "mympd_caches_images_write", lua_caches_images_write);
    lua_register(lua_vm, "mympd_caches_lyrics_write", lua_caches_lyrics_write);
    lua_register(lua_vm, "mympd_caches_update_mtime", lua_caches_update_mtime);
    lua_register(lua_vm, "mympd_caches_tmp_file", lua_caches_tmp_file);
    #ifdef MYMPD_ENABLE_MYGPIOD
        lua_register(lua_vm, "mygpio_gpio_blink", lua_mygpio_gpio_blink);
        lua_register(lua_vm, "mygpio_gpio_get", lua_mygpio_gpio_get);
        lua_register(lua_vm, "mygpio_gpio_set", lua_mygpio_gpio_set);
        lua_register(lua_vm, "mygpio_gpio_toggle", lua_mygpio_gpio_toggle);
    #endif
}
