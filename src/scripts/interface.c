/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Lua interface helpers
 */

#include "src/scripts/interface.h"

#include "src/mympd_api/lua_mympd_state.h"
#include "src/mympd_client/tags.h"

/** Metatable tag used to validate the private config pointer wrapper. */
#define LUA_CONFIG_METATABLE "mympd.config"
/** Registry key keeps the config pointer inaccessible as a Lua global. */
#define LUA_CONFIG_REGISTRY_KEY "mympd.config_pointer"

/**
 * Gets the config struct from the Lua registry userdata
 * @param lua_vm lua instance
 * @return pointer to mympd config struct
 */
struct t_config *get_lua_config(lua_State *lua_vm) {
    lua_getfield(lua_vm, LUA_REGISTRYINDEX, LUA_CONFIG_REGISTRY_KEY);
    struct t_config **config_userdata = (struct t_config **)luaL_testudata(lua_vm, -1, LUA_CONFIG_METATABLE);
    struct t_config *config = config_userdata != NULL ? *config_userdata : NULL;
    lua_pop(lua_vm, 1);
    return config;
}

/**
 * Stores a non-owning config pointer in the Lua registry
 * @param lua_vm lua instance
 * @param config pointer to mympd config struct
 */
void set_lua_config(lua_State *lua_vm, struct t_config *config) {
    struct t_config **config_userdata = (struct t_config **)lua_newuserdata(lua_vm, sizeof(*config_userdata));
    *config_userdata = config;
    luaL_newmetatable(lua_vm, LUA_CONFIG_METATABLE);
    lua_setmetatable(lua_vm, -2);
    lua_setfield(lua_vm, LUA_REGISTRYINDEX, LUA_CONFIG_REGISTRY_KEY);
}

/**
 * Populates the lua table from the lua_mympd_state struct
 * @param lua_vm lua instance
 * @param lua_mympd_state 
 */
void populate_lua_table(lua_State *lua_vm, struct t_list *lua_mympd_state) {
    struct t_list_node *current = lua_mympd_state->head;
    while (current != NULL) {
        struct t_lua_mympd_state_value *value = (struct t_lua_mympd_state_value *)current->user_data;
        switch (current->value_i) {
            case LUA_TYPE_STRING:
                populate_lua_table_field_p(lua_vm, current->key, value->p);
                break;
            case LUA_TYPE_INTEGER:
                populate_lua_table_field_i(lua_vm, current->key, value->i);
                break;
            case LUA_TYPE_NUMBER:
                populate_lua_table_field_f(lua_vm, current->key, value->f);
                break;
            case LUA_TYPE_BOOLEAN:
                populate_lua_table_field_b(lua_vm, current->key, value->b);
                break;
            case LUA_TYPE_MPD_SONG:
                populate_lua_table_field_mpd_song(lua_vm, current->key, current->user_data);
                break;
        }
        current = current->next;
    }
}

/**
 * Creates a lua sub table from a mpd song
 * @param lua_vm lua instance
 * @param key the key
 * @param song MPD song
 */
void populate_lua_table_field_mpd_song(lua_State *lua_vm, const char *key, const struct mpd_song *song) {
    lua_pushstring(lua_vm, key);
    lua_newtable(lua_vm);
    populate_lua_table_field_p(lua_vm, "uri", mpd_song_get_uri(song));
    populate_lua_table_field_i(lua_vm, "Duration", mpd_song_get_duration(song));
    for (int tag = 0; tag < MPD_TAG_COUNT; tag++) {
        unsigned i = 0;
        const char *value = mpd_song_get_tag(song, tag, i);
        if (value != NULL) {
            if (is_multivalue_tag(tag) == true) {
                lua_pushstring(lua_vm, mpd_tag_name(tag));
                lua_newtable(lua_vm);
                while (value != NULL) {
                    lua_pushnumber(lua_vm, i + 1);
                    lua_pushstring(lua_vm, value);
                    lua_settable(lua_vm, -3);
                    i++;
                    value = mpd_song_get_tag(song, tag, i);
                }
                lua_settable(lua_vm, -3);
            }
            else {
                populate_lua_table_field_p(lua_vm, mpd_tag_name(tag), value);
            }
        }
    }
    lua_settable(lua_vm, -3);
}

/**
 * Helper functions to push a lua table
 * @param lua_vm lua instance
 * @param key the key
 * @param value string value
 */
void populate_lua_table_field_p(lua_State *lua_vm, const char *key, const char *value) {
    lua_pushstring(lua_vm, key);
    lua_pushstring(lua_vm, value);
    lua_settable(lua_vm, -3);
}

/**
 * Helper functions to push a lua table
 * @param lua_vm lua instance
 * @param key the key
 * @param value int64_t value (lua integer)
 */
void populate_lua_table_field_i(lua_State *lua_vm, const char *key, int64_t value) {
    lua_pushstring(lua_vm, key);
    lua_pushinteger(lua_vm, (long long)value);
    lua_settable(lua_vm, -3);
}

/**
 * Helper functions to push a lua table
 * @param lua_vm lua instance
 * @param key the key
 * @param value double value (lua number)
 */
void populate_lua_table_field_f(lua_State *lua_vm, const char *key, double value) {
    lua_pushstring(lua_vm, key);
    lua_pushnumber(lua_vm, value);
    lua_settable(lua_vm, -3);
}

/**
 * Helper functions to push a lua table
 * @param lua_vm lua instance
 * @param key the key
 * @param value bool value
 */
void populate_lua_table_field_b(lua_State *lua_vm, const char *key, bool value) {
    lua_pushstring(lua_vm, key);
    lua_pushboolean(lua_vm, value);
    lua_settable(lua_vm, -3);
}
