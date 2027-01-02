/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Lua interface helpers
 */

#ifndef MYMPD_API_SCRIPTS_INTERFACE_H
#define MYMPD_API_SCRIPTS_INTERFACE_H

#include "src/lib/list/list.h"
#include "src/lib/mpdclient.h"  // IWYU pragma: keep

#include <lauxlib.h>
#include <lua.h>
#include <lualib.h>
#include <stdbool.h>

struct t_config *get_lua_config(lua_State *lua_vm);
void set_lua_config(lua_State *lua_vm, struct t_config *config);
void populate_lua_table(lua_State *lua_vm, struct t_list *lua_mympd_state);
void populate_lua_table_field_mpd_song(lua_State *lua_vm, const char *key, const struct mpd_song *song);
void populate_lua_table_field_p(lua_State *lua_vm, const char *key, const char *value);
void populate_lua_table_field_i(lua_State *lua_vm, const char *key, int64_t value);
void populate_lua_table_field_f(lua_State *lua_vm, const char *key, double value);
void populate_lua_table_field_b(lua_State *lua_vm, const char *key, bool value);

#endif
