/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Lua interface for utility functions
 */

#ifndef MYMPD_API_SCRIPTS_INTERFACE_UTIL_H
#define MYMPD_API_SCRIPTS_INTERFACE_UTIL_H

#include <lauxlib.h>
#include <lua.h>
#include <lualib.h>

int lua_util_notify(lua_State *lua_vm);
int lua_util_log(lua_State *lua_vm);
int lua_util_hash(lua_State *lua_vm);
int lua_util_urlencode(lua_State *lua_vm);
int lua_util_urldecode(lua_State *lua_vm);
int lua_util_sleep(lua_State *lua_vm);

#endif
