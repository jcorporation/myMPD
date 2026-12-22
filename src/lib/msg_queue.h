/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

/*! \file
 * \brief Message queue implementation
 */

#ifndef MYMPD_QUEUE_H
#define MYMPD_QUEUE_H

#include <pthread.h>
#include <stdbool.h>
#include <time.h>

extern struct t_mympd_queue *webserver_queue;
extern struct t_mympd_queue *mympd_api_queue;
#ifdef MYMPD_ENABLE_LUA
    extern struct t_mympd_queue *script_queue;
    extern struct t_mympd_queue *script_worker_queue;
#endif

/**
 * A message in the queue
 */
struct t_mympd_msg {
    void *data;                //!< data t_work_request or t_work_response
    unsigned id;               //!< id of the message
    time_t timestamp;          //!< messages added timestamp
    struct t_mympd_msg *next;  //!< pointer to next message
};

/**
 * Queue types
 */
enum mympd_queue_types {
    QUEUE_TYPE_REQUEST,   //!< queue holds only t_work_request entries
    QUEUE_TYPE_RESPONSE,  //!< queue holds only t_work_response entries
};

/**
 * Struct for the thread save message queue
 */
struct t_mympd_queue {
    unsigned length;              //!< length of the queue
    bool stopped;                  //!< queue consumers should stop waiting
    struct t_mympd_msg *head;     //!< pointer to first message
    struct t_mympd_msg *tail;     //!< pointer to last message
    pthread_mutex_t mutex;        //!< the mutex
    pthread_cond_t wakeup;        //!< condition variable for the mutex
    const char *name;             //!< descriptive name
    enum mympd_queue_types type;  //!< the queue type (request or response)
    // to wakeup the mympd_api event loop
    int event_fd;                 //!< event fd
    // to wakeup the mongoose event loop
    unsigned long mg_conn_id;     //!< mongoose listener id
    void *mg_mgr;                 //!< mongoose mgr
};

struct t_mympd_queue *mympd_queue_create(const char *name, enum mympd_queue_types type,
        bool event);
void *mympd_queue_free(struct t_mympd_queue *queue);
void mympd_queue_stop(struct t_mympd_queue *queue);
bool mympd_queue_push(struct t_mympd_queue *queue, void *data, unsigned id);
void *mympd_queue_shift(struct t_mympd_queue *queue, int timeout_ms, unsigned id);
int mympd_queue_expire_age(struct t_mympd_queue *queue, time_t max_age_s);
bool mympd_mg_wakeup_send(const void *data);

#endif
