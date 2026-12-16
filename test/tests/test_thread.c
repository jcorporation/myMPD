/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

#include "dist/utest/utest.h"
#include "src/lib/thread.h"

UTEST(thread, test_worker_thread_reservation) {
    _Atomic int worker_threads = 0;

    ASSERT_TRUE(worker_thread_reserve(&worker_threads, 2));
    ASSERT_TRUE(worker_thread_reserve(&worker_threads, 2));
    ASSERT_TRUE(worker_thread_reserve(&worker_threads, 2));
    ASSERT_EQ(3, atomic_load(&worker_threads));
    ASSERT_FALSE(worker_thread_reserve(&worker_threads, 2));
    ASSERT_EQ(3, atomic_load(&worker_threads));

    worker_thread_release(&worker_threads);
    worker_thread_release(&worker_threads);
    worker_thread_release(&worker_threads);
    ASSERT_EQ(0, atomic_load(&worker_threads));
}
