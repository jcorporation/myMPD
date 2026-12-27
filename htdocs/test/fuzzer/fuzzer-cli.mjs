#!/usr/bin/env node
/* global AbortController, AbortSignal, URL, clearTimeout, console, process, setTimeout */
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../..');
const fuzzerDir = scriptDir;

/** Prints usage and environment configuration. */
function printUsage() {
    console.log(`Usage:
  node htdocs/test/fuzzer/fuzzer-cli.mjs --list
  MYMPD_FUZZER_URL=https://host/api/default node htdocs/test/fuzzer/fuzzer-cli.mjs [--requests <count> | --all] [--delay <ms>] [--seed <uint32>] [--json]
  MYMPD_FUZZER_URL=https://host/api/default node htdocs/test/fuzzer/fuzzer-cli.mjs --replay <file>

Options:
  --list                 List API methods that can be fuzzed.
  --requests <count>     Maximum requests to send (default: 100, hard cap: 100000).
  --all                  Run a full-length pass over all eligible API methods.
  --delay <ms>           Delay between requests (default: 100).
  --seed <uint32>        Reproducible random seed (default: generated and reported).
  --method <name>        Fuzz only this method; may be repeated.
  --record-failures <file> Save malformed/transport failures as JSONL (new file only).
  --replay <file>        Replay requests from a JSONL failure record.
  --json                 Print the summary as JSON.
  --help                 Show this help.

Environment:
  MYMPD_FUZZER_URL       Full URL to a disposable instance's /api/default endpoint.
  MYMPD_FUZZER_SESSION   Optional existing myMPD session token.

Fuzzing may modify server state; use only a disposable instance. All API methods are
included except MYMPD_API_CONNECTION_SAVE. Request limits are capped at 100000. Failure
records can contain server responses; protect the files.
`);
}

/**
 * Parses command-line flags.
 * @param {string[]} args Command-line arguments.
 * @returns {object} Parsed options.
 */
function parseArgs(args) {
    const options = {
        help: false, list: false, json: false, all: false,
        maxRequests: 100, delayMs: 100, seed: null, methodNames: [], recordFailures: null, replay: null
    };
    for (let i = 0; i < args.length; i++) {
        switch (args[i]) {
            case '--help':
            case '-h':
                options.help = true;
                break;
            case '--list':
                options.list = true;
                break;
            case '--json':
                options.json = true;
                break;
            case '--all':
                options.all = true;
                break;

            case '--method':
            case '--seed':
            case '--record-failures':
            case '--replay': {
                const option = args[i];
                i++;
                if (args[i] === undefined || args[i].startsWith('--')) {
                    throw new Error(option + ' requires a value');
                }
                if (option === '--method') {
                    options.methodNames.push(args[i]);
                }
                else if (option === '--seed') {
                    const value = Number(args[i]);
                    if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) {
                        throw new Error('--seed requires an unsigned 32-bit integer');
                    }
                    options.seed = value;
                }
                else if (option === '--record-failures') {
                    options.recordFailures = args[i];
                }
                else {
                    options.replay = args[i];
                }
                break;
            }
            case '--requests':
            case '--delay': {
                const option = args[i];
                i++;
                if (args[i] === undefined || args[i].startsWith('--')) {
                    throw new Error(option + ' requires a non-negative integer');
                }
                const value = Number(args[i]);
                if (!Number.isSafeInteger(value) || value < 0 || (option === '--requests' && (value === 0 || value > 100000))) {
                    throw new Error(option + ' requires a valid ' + (option === '--requests' ? 'positive integer up to 100000' : 'non-negative integer'));
                }
                if (option === '--requests') {
                    options.maxRequests = value;
                }
                else {
                    options.delayMs = value;
                }
                break;
            }
            default:
                throw new Error('Unknown option: ' + args[i]);
        }
    }
    if (options.all && args.includes('--requests')) {
        throw new Error('--all and --requests cannot be used together');
    }
    if (options.methodNames.length !== new Set(options.methodNames).size) {
        throw new Error('--method must not be repeated with the same method name');
    }
    if (options.replay !== null && (options.all || args.includes('--requests') || options.methodNames.length > 0 || options.seed !== null)) {
        throw new Error('--replay cannot be combined with --all, --requests, --method, or --seed');
    }
    if (options.all) {
        options.maxRequests = null;
    }
    return options;
}

/**
 * Loads saved JSONL requests for deterministic replay.
 * @param {string} filename Record file path.
 * @returns {Promise<Array<object>>} JSON-RPC requests.
 */
async function loadReplayRequests(filename) {
    const contents = await readFile(filename, 'utf8');
    const lines = contents.split(/\r?\n/).filter((line) => line.trim() !== '');
    if (lines.length === 0 || lines.length > 100000) {
        throw new Error('Replay file must contain between 1 and 100000 requests.');
    }
    return lines.map((line, index) => {
        let entry;
        try {
            entry = JSON.parse(line);
        }
        catch(error) {
            throw new Error('Invalid JSON on replay line ' + (index + 1) + ': ' + error.message, { cause: error });
        }
        const request = entry && typeof entry === 'object' && entry.request ? entry.request : entry;
        if (request === null || typeof request !== 'object' || request.jsonrpc !== '2.0' ||
            (typeof request.id !== 'string' && typeof request.id !== 'number') ||
            typeof request.method !== 'string' ||
            (request.params !== undefined && (request.params === null || typeof request.params !== 'object')))
        {
            throw new Error('Invalid JSON-RPC request on replay line ' + (index + 1));
        }
        if (request.method === 'MYMPD_API_CONNECTION_SAVE') {
            throw new Error('MYMPD_API_CONNECTION_SAVE is explicitly excluded from fuzzer replay.');
        }
        return request;
    });
}

/**
 * Creates CLI progress reporting for a fuzzer run.
 * @param {number} total Total requests planned.
 * @param {Array<object>} failures Failure records to populate.
 * @returns {object} Shared runner reporter callbacks.
 */
function createProgressReporter(total, failures) {
    const isTTY = process.stderr.isTTY;
    const barWidth = 24;
    let completed = 0;
    let lastPrintedRequest = 0;
    let lastResult = null;
    let stats = { validResponses: 0, jsonRpcErrors: 0, invalidResponses: 0, requestErrors: 0 };

    /**
     * Renders current request progress to stderr.
     * @param {number} index Current request index.
     * @param {string} method API method name.
     * @param {string} state Request state.
     * @returns {void}
     */
    function render(index, method, state) {
        const percent = Math.floor((completed / total) * 100);
        const filled = Math.floor((completed / total) * barWidth);
        const bar = '='.repeat(filled) + ' '.repeat(barWidth - filled);
        const status = 'valid ' + stats.validResponses + ', RPC errors ' + stats.jsonRpcErrors +
            ', invalid ' + stats.invalidResponses + ', transport errors ' + stats.requestErrors;
        if (isTTY) {
            const progress = 'Fuzzing [' + bar + '] ' + String(percent).padStart(3) + '% ' +
                completed + '/' + total + ' ' + state + ': ' + method + ' (' + status + ')';
            process.stderr.write('\r\u001b[K' + progress.slice(0, 160));
            return;
        }
        const shouldPrint = state === 'running'
            ? index === 1 || index % 10 === 0
            : index === 1 || index % 10 === 0 || index === total;
        if (shouldPrint) {
            process.stderr.write('Fuzz progress: ' + completed + '/' + total + ' (' + percent + '%), ' +
                state + ': ' + method + ' (' + status + ')\n');
            lastPrintedRequest = index;
        }
    }

    return {
        onRequestStart: (request, index) => {
            render(index, request.method, 'running');
        },
        onRequest: (result) => {
            completed = result.index;
            lastResult = result;
            if (result.state === 'invalid' || result.state === 'error') {
                failures.push({
                    version: 1,
                    request: result.request,
                    result: {
                        state: result.state,
                        response: result.response.slice(0, 16384),
                        duration: result.duration
                    }
                });
            }
        },
        onStats: (currentStats) => {
            stats = currentStats;
            if (lastResult !== null) {
                render(lastResult.index, lastResult.request.method, lastResult.state);
            }
        },
        onComplete: (summary) => {
            if (isTTY) {
                process.stderr.write('\n');
            }
            else if (summary.stats.requests > 0 && lastPrintedRequest !== summary.stats.requests) {
                const outcome = summary.stopped ? 'stopped' : 'complete';
                process.stderr.write('Fuzz progress: ' + summary.stats.requests + '/' + total + ' (' +
                    Math.floor((summary.stats.requests / total) * 100) + '%), ' + outcome + '\n');
            }
        }
    };
}

/**
 * Loads one browser-compatible script into the shared runner context.
 * @param {object} context VM context.
 * @param {string} filename Script path.
 * @returns {Promise<void>} Resolves after script evaluation.
 */
async function loadClassicScript(context, filename) {
    const source = await readFile(filename, 'utf8');
    vm.runInContext(source, context, { filename: path.relative(repoRoot, filename) });
}

/**
 * Creates the same shared fuzzer context used by the browser page.
 * @returns {Promise<object>} Configured runner context.
 */
async function createFuzzerContext() {
    const schemaPath = path.join(repoRoot, 'contrib/openrpc/openrpc.json');
    const schema = JSON.parse(await readFile(schemaPath, 'utf8'));
    const nativeFetch = globalThis.fetch;
    const testFetch = async (input, init = {}) => {
        if (input === '../../assets/openrpc.json') {
            return {
                ok: true,
                status: 200,
                json: async () => schema
            };
        }
        return nativeFetch(input, {
            ...init,
            signal: init.signal || AbortSignal.timeout(30000)
        });
    };
    const context = vm.createContext({
        AbortController: AbortController,
        AbortSignal: AbortSignal,
        URL: URL,
        clearTimeout: clearTimeout,
        console: console,
        fetch: testFetch,
        setTimeout: setTimeout
    });
    await loadClassicScript(context, path.join(fuzzerDir, 'blns.js'));
    await loadClassicScript(context, path.join(repoRoot, 'htdocs/test/openrpc.js'));
    await loadClassicScript(context, path.join(repoRoot, 'htdocs/js/api/apidoc.js'));
    await loadClassicScript(context, path.join(fuzzerDir, 'fuzzer.js'));
    await vm.runInContext('loadOpenRPCschema()', context);
    return context;
}

/** Validates configuration and runs the shared fuzzer. */
async function main() {
    let options;
    try {
        options = parseArgs(process.argv.slice(2));
    }
    catch(error) {
        console.error(error.message);
        printUsage();
        process.exitCode = 2;
        return;
    }
    if (options.help) {
        printUsage();
        return;
    }

    const context = await createFuzzerContext();
    const allMethods = context.getFuzzerMethods();
    if (options.list) {
        for (const method of allMethods) {
            console.log(method.name);
        }
        return;
    }

    let replayRequests = null;
    if (options.replay !== null) {
        try {
            replayRequests = await loadReplayRequests(options.replay);
        }
        catch(error) {
            console.error(error.message);
            process.exitCode = 2;
            return;
        }
    }
    const replayMethodNames = replayRequests === null
        ? options.methodNames
        : [...new Set(replayRequests.map((request) => request.method))];
    const knownNames = new Set(allMethods.map((method) => method.name));
    for (const methodName of replayMethodNames) {
        if (!knownNames.has(methodName)) {
            console.error('Unknown or unsupported API method: ' + methodName);
            process.exitCode = 2;
            return;
        }
    }
    const methods = context.getFuzzerMethods({ methodNames: replayMethodNames });
    if (methods.length === 0) {
        console.error('No methods selected. Use --list to inspect available API methods.');
        process.exitCode = 2;
        return;
    }

    const endpoint = process.env.MYMPD_FUZZER_URL;
    if (!endpoint) {
        console.error('Set MYMPD_FUZZER_URL to the /api/default endpoint of a disposable myMPD instance.');
        process.exitCode = 2;
        return;
    }
    let endpointUrl;
    try {
        endpointUrl = new URL(endpoint);
    }
    catch {
        console.error('MYMPD_FUZZER_URL must be an absolute HTTP(S) URL.');
        process.exitCode = 2;
        return;
    }
    if (!['http:', 'https:'].includes(endpointUrl.protocol) || endpointUrl.username !== '' ||
        endpointUrl.password !== '' || !endpointUrl.pathname.endsWith('/api/default'))
    {
        console.error('MYMPD_FUZZER_URL must be an HTTP(S) /api/default URL without embedded credentials.');
        process.exitCode = 2;
        return;
    }

    context.fuzzerConfig.apiURL = endpointUrl.toString();
    context.fuzzerConfig.session = process.env.MYMPD_FUZZER_SESSION || '';
    const requestLimit = replayRequests !== null
        ? replayRequests.length
        : (options.maxRequests == null ? methods.length * context.blns.length : options.maxRequests);
    if (requestLimit > 100000) {
        console.error('This run would send more than 100000 requests; reduce the request count or select fewer methods.');
        process.exitCode = 2;
        return;
    }
    const seed = options.seed === null ? Math.floor(Math.random() * 0x100000000) : options.seed;
    const failures = [];
    console.error(replayRequests === null
        ? 'Fuzzing ' + endpointUrl.origin + ' with up to ' + requestLimit + ' requests using seed ' + seed + '.'
        : 'Replaying ' + requestLimit + ' saved request(s) against ' + endpointUrl.origin + '.');
    console.error('Fuzzing may modify server state. Use only a disposable instance.');
    if (options.all) {
        const pacingMinutes = Math.ceil(Math.max(0, requestLimit - 1) * options.delayMs / 60000);
        console.error('Configured inter-request delays add about ' + pacingMinutes + ' minute(s), plus response time.');
    }

    let interruptReceived = false;
    const handleInterrupt = () => {
        if (interruptReceived) {
            process.stderr.write('\nSecond interrupt; exiting immediately.\n');
            process.exit(130);
        }
        interruptReceived = true;
        process.stderr.write('\nInterrupt received; aborting the in-flight request. Press Ctrl+C again to force exit.\n');
        context.stopFuzzer();
    };
    process.on('SIGINT', handleInterrupt);
    let summary;
    try {
        summary = await vm.runInContext('runFuzzer(runOptions)', Object.assign(context, {
            runOptions: {
                maxRequests: options.maxRequests,
                delayMs: options.delayMs,
                seed: replayRequests === null ? seed : undefined,
                methodNames: replayMethodNames,
                requests: replayRequests === null ? undefined : replayRequests,
                reporter: createProgressReporter(requestLimit, failures)
            }
        }));
    }
    finally {
        process.off('SIGINT', handleInterrupt);
    }
    if (options.recordFailures !== null) {
        const records = failures.map((failure) => JSON.stringify({ ...failure, seed: summary.seed })).join('\n');
        await writeFile(options.recordFailures, records === '' ? '' : records + '\n', { flag: 'wx', mode: 0o600 });
        console.error('Saved ' + failures.length + ' failure record(s) to ' + options.recordFailures + '.');
    }
    if (options.json) {
        console.log(JSON.stringify(summary));
    }
    else {
        console.log('Requests: ' + summary.stats.requests + ' / ' + requestLimit);
        console.log('Responses: ' + summary.stats.validResponses + ' valid (' + summary.stats.jsonRpcErrors +
            ' JSON-RPC errors), ' + summary.stats.invalidResponses + ' invalid, ' +
            summary.stats.requestErrors + ' transport errors');
        console.log('Methods: ' + summary.methods + (summary.stopped ? ' (stopped)' : ''));
        if (summary.seed !== null) {
            console.log('Seed: ' + summary.seed);
        }
    }
    if (!summary.success) {
        process.exitCode = 1;
    }
    else if (interruptReceived) {
        process.exitCode = 130;
    }
}

main().catch((error) => {
    console.error(error.stack || error.message || String(error));
    process.exitCode = 1;
});
