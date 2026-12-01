/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief HTTP lua script handler
 */

#ifndef MYMPD_WEB_SERVER_SCRIPTS_H
#define MYMPD_WEB_SERVER_SCRIPTS_H

#include "dist/mongoose/mongoose.h"
#include "src/lib/config/config_def.h"

#include <stdbool.h>

bool script_execute_http(struct mg_connection *nc, struct mg_http_message *hm, struct t_config *config);
bool script_execute_bgimage(struct mg_connection *nc, struct mg_http_message *hm);

#endif
