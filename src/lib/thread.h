/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Posix thread helpers
 */

#ifndef MYMPD_THREAD_H
#define MYMPD_THREAD_H

#include <stdatomic.h>
#include <stdbool.h>

extern _Atomic int mympd_worker_threads;
#ifdef MYMPD_ENABLE_LUA
    extern _Atomic int script_worker_threads;
#endif

bool worker_thread_reserve(_Atomic int *worker_threads, int max_threads);
void worker_thread_release(_Atomic int *worker_threads);
void set_threadname(const char *threadname);

#endif
