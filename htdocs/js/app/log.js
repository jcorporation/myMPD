"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

/** @module log_js */

/**
 * Central logging function.
 * It logs to the browser console and to the log buffer.
 * @param {number} severity Syslog severity number
 * @param {unknown} message Message to log
 * @param {unknown} [error] Optional error object or additional detail
 * @returns {void}
 */
function logLog(severity, message, error) {
    const logMessage = message instanceof Error
        ? message.message
        : String(message);
    const errorMessage = error === undefined
        ? ''
        : ': ' + (error instanceof Error ? error.message : String(error));
    const fullMessage = logMessage + errorMessage;
    if (settings.loglevel >= severity) {
        switch(severity) {
            case 0:
            case 1:
            case 2:
            case 3:
                console.error(severityNames[severity] + ': ' + fullMessage);
                break;
            case 4:
                console.warn(severityNames[severity] + ': ' + fullMessage);
                break;
            case 5:
            case 6:
                console.log(severityNames[severity] + ': ' + fullMessage);
                break;
            case 7:
                console.debug(severityNames[severity] + ': ' + fullMessage);
                break;
            // no default
        }
        logs.push({
            "timestamp": getTimestamp(),
            "severity": severity,
            "message": fullMessage
        });
        if (logs.length > logsMax) {
            logs.shift();
        }
    }
}

/**
 * Logs a message by severity name
 * @param {string} severityName Syslog severity name
 * @param {unknown} message Message to log
 * @param {unknown} [error] Optional error object or additional detail
 * @returns {void}
 */
function logSeverity(severityName, message, error) {
    switch (severityName) {
        case 'emerg':  logEmerg(message, error); break;
        case 'alert':  logAlert(message, error); break;
        case 'crit':   logCrit(message, error); break;
        case 'error':  logError(message, error); break;
        case 'warn':   logWarn(message, error); break;
        case 'notice': logNotice(message, error); break;
        case 'info':   logInfo(message, error); break;
        case 'debug':  logDebug(message, error); break;
        // no default
    }
}

/**
 * Logs an emergency message
 * @param {unknown} message message to log
 * @param {unknown} [error] Optional error object or additional detail
 * @returns {void}
 */
function logEmerg(message, error) {
    logLog(0, message, error);
}

/**
 * Logs an alert message
 * @param {unknown} message message to log
 * @param {unknown} [error] Optional error object or additional detail
 * @returns {void}
 */
function logAlert(message, error) {
    logLog(1, message, error);
}

/**
 * Logs a critical message
 * @param {unknown} message message to log
 * @param {unknown} [error] Optional error object or additional detail
 * @returns {void}
 */
function logCrit(message, error) {
    logLog(2, message, error);
}

/**
 * Logs an error message
 * @param {unknown} message message to log
 * @param {unknown} [error] Optional error object or additional detail
 * @returns {void}
 */
function logError(message, error) {
    logLog(3, message, error);
}

/**
 * Logs a warn message
 * @param {unknown} message message to log
 * @param {unknown} [error] Optional error object or additional detail
 * @returns {void}
 */
function logWarn(message, error) {
    logLog(4, message, error);
}

/**
 * Logs a notice message
 * @param {unknown} message message to log
 * @param {unknown} [error] Optional error object or additional detail
 * @returns {void}
 */
function logNotice(message, error) {
    logLog(5, message, error);
}

/**
 * Logs an info message
 * @param {unknown} message message to log
 * @param {unknown} [error] Optional error object or additional detail
 * @returns {void}
 */
function logInfo(message, error) {
    logLog(6, message, error);
}

/**
 * Logs a debug message
 * @param {unknown} message message to log
 * @param {unknown} [error] Optional error object or additional detail
 * @returns {void}
 */
function logDebug(message, error) {
    logLog(7, message, error);
}
