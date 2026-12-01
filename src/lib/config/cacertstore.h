/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief CA cert store handling
 */

#ifndef MYMPD_CACERTSTORE_H
#define MYMPD_CACERTSTORE_H

#include "src/lib/config/config_def.h"

#include <stdbool.h>

bool mympd_read_ca_certificates(struct t_config *config);

#endif
