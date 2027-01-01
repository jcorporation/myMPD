/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Posix thread helpers
 */

#include "src/lib/thread.h"

_Atomic int mympd_worker_threads;  //!< Count of running worker threads
#ifdef MYMPD_ENABLE_LUA
    _Atomic int script_worker_threads;  //!< Count of running runscript threads
#endif

#ifdef __linux__

#include "src/lib/log.h"

#include <errno.h>
#include <string.h>
#include <sys/prctl.h>

/**
 * Sets the thread name for linux
 * @param threadname name of thread
 */
void set_threadname(const char *threadname) {
    if (prctl(PR_SET_NAME, threadname, 0, 0, 0) == -1) {
        char err_text[256];
        int rc = strerror_r(errno, err_text, sizeof(err_text));
        MYMPD_LOG_DEBUG(NULL, "Unable to set thread name \"%s\": %s", threadname, rc == 0 ? err_text : "Unknown error");
    }
}

#else

#include "src/lib/log.h"

#include <string.h>

/**
 * Ignore the thread name setting
 * @param threadname name of thread
 */
void set_threadname(const char *threadname) {
    (void) threadname;
    MYMPD_LOG_DEBUG(NULL, "Setting the thread name is not supported");
}

#endif

/**
 * Reserves a worker slot. Allows one worker above max_threads, matching the
 * existing soft-limit behavior.
 * @param worker_threads Pointer to the atomic worker counter
 * @param max_threads Configured worker threshold
 * @return true if the slot was reserved, else false
 */
bool worker_thread_reserve(_Atomic int *worker_threads, int max_threads) {
    int active = atomic_fetch_add(worker_threads, 1);
    if (active <= max_threads) {
        return true;
    }
    atomic_fetch_sub(worker_threads, 1);
    return false;
}

/**
 * Releases a previously reserved worker slot.
 * @param worker_threads Pointer to the atomic worker counter
 */
void worker_thread_release(_Atomic int *worker_threads) {
    atomic_fetch_sub(worker_threads, 1);
}

