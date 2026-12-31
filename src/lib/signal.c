/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Signal handling
 */

#include "compile_time.h"
#include "src/lib/signal.h"

#include "src/lib/api/api.h"
#include "src/lib/api/request.h"
#include "src/lib/event.h"
#include "src/lib/log.h"
#include "src/lib/msg_queue.h"

#include <errno.h>
#include <signal.h>
#include <stdatomic.h>
#include <sys/eventfd.h>
#include <unistd.h>

// Global variables
_Atomic bool s_signal_received;  //!< Shutdown requested indicator

// Private definitions
static const char *signal_name(int signo);
static void signal_handler(int signo);
static void signal_shutdown_threads(void);

/** Pending signals represented as independent bits so eventfd wakeups can coalesce. */
enum pending_signals {
    PENDING_SIGHUP = 1U << 0,
    PENDING_SIGINT = 1U << 1,
    PENDING_SIGTERM = 1U << 2,
};

static _Atomic unsigned pending_signal_flags; //!< Pending signal flags for the main loop
static volatile sig_atomic_t signal_eventfd = -1; //!< Eventfd used only to wake the main loop

// Public functions

/**
 * Initializes the eventfd and installs a minimal signal handler for SIGTERM, SIGINT, and SIGHUP.
 * @return true on success, else false
 */
bool signal_eventfd_init(void) {
    // Create an eventfd for signal handling
    signal_eventfd = event_eventfd_create_simple();
    if (signal_eventfd == -1) {
        return false;
    }
    if (atomic_is_lock_free(&pending_signal_flags) == false) {
        MYMPD_LOG_ERROR(NULL, "Signal flags are not lock-free");
        signal_eventfd_close();
        return false;
    }
    atomic_store(&pending_signal_flags, 0);

    // Install signal handlers for SIGTERM, SIGINT, and SIGHUP
    struct sigaction sa = {0};
    sa.sa_handler = signal_handler;
    sigemptyset(&sa.sa_mask);
    sa.sa_flags = SA_RESTART; // Restart functions if interrupted by handler

    // Ignore SIGPIPE to prevent termination when writing to closed sockets
    struct sigaction sa_ignore = {0};
    sa_ignore.sa_handler = SIG_IGN;
    sigemptyset(&sa_ignore.sa_mask);
    sa_ignore.sa_flags = SA_RESTART; // Restart functions if interrupted by handler

    int failed_signal = 0;
    if (sigaction(SIGTERM, &sa, NULL) == -1) {
        failed_signal = SIGTERM;
    }
    else if (sigaction(SIGINT, &sa, NULL) == -1) {
        failed_signal = SIGINT;
    }
    else if (sigaction(SIGHUP, &sa, NULL) == -1) {
        failed_signal = SIGHUP;
    }
    else if (sigaction(SIGPIPE, &sa_ignore, NULL) == -1) {
        failed_signal = SIGPIPE;
    }
    if (failed_signal != 0) {
        int errnum = errno;
        MYMPD_LOG_ERROR(NULL, "sigaction for %s failed", signal_name(failed_signal));
        MYMPD_LOG_ERRNO(NULL, errnum);
        signal_eventfd_close();
        return false;
    }
    return true;
}

/**
 * Returns the signal eventfd.
 * @return the signal eventfd
 */
int signal_eventfd_get(void) {
    return signal_eventfd;
}

/**
 * Handles the signal_eventfd event.
 * @return false if the parent loop should exit, else true
 */
bool signal_eventfd_handler(void) {
    (void)event_eventfd_read_number(signal_eventfd);
    if (errno != 0) {
        signal_shutdown_threads();
        return false;
    }

    unsigned flags = atomic_exchange(&pending_signal_flags, 0);
    if ((flags & (PENDING_SIGTERM | PENDING_SIGINT)) != 0) {
        int signo = (flags & PENDING_SIGTERM) != 0 ? SIGTERM : SIGINT;
        MYMPD_LOG_NOTICE(NULL, "Signal %s received, exiting", signal_name(signo));
        signal_shutdown_threads();
        return false;
    }
    if ((flags & PENDING_SIGHUP) == 0) {
        return true;
    }

    MYMPD_LOG_NOTICE(NULL, "Signal SIGHUP received, saving states");
    struct t_work_request *request = create_request(REQUEST_TYPE_DISCARD, 0, 0,
        INTERNAL_API_STATE_SAVE, "", MPD_PARTITION_DEFAULT);
    if (mympd_queue_push(mympd_api_queue, request, 0) == false) {
        MYMPD_LOG_ERROR(NULL, "Failed to push request to mympd_api_queue");
        free_request(request);
    }
    #ifdef MYMPD_ENABLE_LUA
        request = create_request(REQUEST_TYPE_DISCARD, 0, 0, INTERNAL_API_STATE_SAVE, "", MPD_PARTITION_DEFAULT);
        if (mympd_queue_push(script_queue, request, 0) == false) {
            MYMPD_LOG_ERROR(NULL, "Failed to push request to script_queue");
            free_request(request);
        }
    #endif
    return true;
}

/**
 * Minimal signal handler that writes to the eventfd to wake up the main loop.
 * @param signo signal number
 */
static void signal_handler(int signo) {
    int saved_errno = errno;
    unsigned flag;
    switch (signo) {
        case SIGHUP:  flag = PENDING_SIGHUP; break;
        case SIGINT:  flag = PENDING_SIGINT; break;
        case SIGTERM: flag = PENDING_SIGTERM; break;
        default:
            errno = saved_errno;
            return;
    }
    atomic_fetch_or(&pending_signal_flags, flag);
    if (signal_eventfd > -1) {
        // The eventfd is only a wakeup; signal identity is kept in the flags.
        eventfd_t wakeup = 1;
        while (write(signal_eventfd, &wakeup, sizeof(wakeup)) == -1 && errno == EINTR) {
        }
    }
    errno = saved_errno;
}

/**
 * Closes the eventfd during initialization rollback, before worker threads start.
 */
void signal_eventfd_close(void) {
    int fd = signal_eventfd;
    signal_eventfd = -1;
    event_fd_close(fd);
    atomic_store(&pending_signal_flags, 0);
}

/**
 * Requests orderly shutdown from a thread outside the signal handler.
 */
void signal_eventfd_request_shutdown(void) {
    signal_shutdown_threads();
    if (signal_eventfd > -1) {
        event_eventfd_write(signal_eventfd);
    }
}

// Private functions

/**
 * Sets the shutdown flag and wakes every worker loop.
 */
static void signal_shutdown_threads(void) {
    s_signal_received = 1;
    mympd_queue_stop(mympd_api_queue);
    mympd_queue_stop(webserver_queue);
    #ifdef MYMPD_ENABLE_LUA
        mympd_queue_stop(script_queue);
        mympd_queue_stop(script_worker_queue);
    #endif
    if (mympd_api_queue->event_fd > -1) {
        event_eventfd_write(mympd_api_queue->event_fd);
    }
    if (webserver_queue->mg_mgr != NULL) {
        mympd_mg_wakeup_send("X");
    }
}

/**
 * Looks up the name of a signal number.
 * @param signo signal number
 * @return signal name as string literal
 */
static const char *signal_name(int signo) {
    switch(signo) {
        case SIGTERM: return "SIGTERM";
        case SIGINT:  return "SIGINT";
        case SIGHUP:  return "SIGHUP";
        case SIGPIPE: return "SIGPIPE";
        default:      return "UNKNOWN";
    }
}
