/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Variables API functions
 */

#ifndef MYMPD_SCRIPTS_VARS_H
#define MYMPD_SCRIPTS_VARS_H

#include "dist/sds/sds.h"
#include "src/lib/list/list.h"

#include <stdbool.h>

bool scripts_vars_delete(struct t_list *script_var_list, sds key);
bool scripts_vars_save(struct t_list *script_var_list, sds key, sds value);
bool scripts_vars_file_read(struct t_list *script_var_list, sds workdir);
bool scripts_vars_file_save(struct t_list *script_var_list, sds workdir);
sds scripts_vars_list(struct t_list *script_var_list, sds buffer, unsigned request_id, unsigned offset, unsigned limit);

#endif
