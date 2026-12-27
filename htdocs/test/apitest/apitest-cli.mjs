#!/usr/bin/env node
/* global AbortSignal, URL, clearTimeout, console, process, setTimeout */
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

import { appendFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../..');
const apiTestDir = path.join(repoRoot, 'htdocs/test/apitest');

/** Prints command usage and environment configuration. */
function printUsage() {
    console.log(`Usage:
  node htdocs/test/apitest/apitest-cli.mjs --list
  MYMPD_API_TEST_URL=https://host/api/default node htdocs/test/apitest/apitest-cli.mjs [--category testName] [--json] [--record file]

Options:
  --list                 List available test categories without contacting a server.
  --category <name>      Run one category; may be specified more than once.
  --json                 Print the summary as JSON.
  --record <file>        Record each request and response as a JSONL entry.
                         The new file is created with owner-only permissions.
  --help                 Show this help.

Environment:
  MYMPD_API_TEST_URL       Full URL to the disposable instance's /api/default endpoint.
  MYMPD_API_TEST_PIN       Optional myMPD PIN; defaults to an empty PIN.
  MYMPD_API_TEST_MOUNT_URL Optional URL used by the mount category.
`);
}

/**
 * Parses CLI flags without reading or mutating API state.
 * @param {string[]} args Command-line arguments.
 * @returns {object} Parsed options.
 */
function parseArgs(args) {
    const options = { list: false, json: false, record: null, categories: [] };
    for (let i = 0; i < args.length; i++) {
        switch (args[i]) {
            case '--list':
                options.list = true;
                break;

            case '--json':
                options.json = true;
                break;
            case '--record':
                i++;
                if (args[i] === undefined || args[i].startsWith('--')) {
                    throw new Error('--record requires an output filename');
                }
                options.record = args[i];
                break;
            case '--category':
                i++;
                if (args[i] === undefined || args[i].startsWith('--')) {
                    throw new Error('--category requires a test function name');
                }
                options.categories.push(args[i]);
                break;
            case '--help':
            case '-h':
                options.help = true;
                break;
            default:
                throw new Error('Unknown option: ' + args[i]);
        }
    }
    return options;
}

/**
 * Evaluates a browser-classic script in the isolated test context.
 * @param {object} context VM context.
 * @param {string} filename Script path.
 * @returns {Promise<void>} Resolves when the script has been loaded.
 */
async function loadClassicScript(context, filename) {
    const source = await readFile(filename, 'utf8');
    vm.runInContext(source, context, { filename: path.relative(repoRoot, filename) });
}

/**
 * Loads the same test helpers and categories used by the browser page.
 * @returns {Promise<object>} Isolated API test context.
 */
async function createTestContext() {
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
        const timeout = AbortSignal.timeout(30000);
        return nativeFetch(input, { ...init, signal: init.signal || timeout });
    };

    const context = vm.createContext({
        console: console,
        fetch: testFetch,
        URL: URL,
        AbortSignal: AbortSignal,
        setTimeout: setTimeout,
        clearTimeout: clearTimeout
    });
    await loadClassicScript(context, path.join(apiTestDir, 'apitest-init.js'));
    await loadClassicScript(context, path.join(repoRoot, 'htdocs/test/openrpc.js'));
    await loadClassicScript(context, path.join(repoRoot, 'htdocs/js/api/apidoc.js'));
    await loadClassicScript(context, path.join(apiTestDir, 'apitest.js'));
    await loadClassicScript(context, path.join(apiTestDir, 'helpers/apiMethodsHelpers.js'));
    await loadClassicScript(context, path.join(apiTestDir, 'helpers/playlistsHelpers.js'));

    const testPage = await readFile(path.join(apiTestDir, 'index.html'), 'utf8');
    const testFiles = Array.from(testPage.matchAll(/<script src="(tests\/[^" ]+\.js)"><\/script>/g), (match) => match[1]);
    if (testFiles.length === 0) {
        throw new Error('No API test scripts found in apitest/index.html');
    }
    for (const filename of testFiles) {
        await loadClassicScript(context, path.join(apiTestDir, filename));
    }
    return context;
}

/**
 * Prints a concise command-line summary without dumping request payloads.
 * @param {object} summary Test run summary.
 * @returns {void}
 */
function printTextSummary(summary) {
    for (const category of summary.categories) {
        console.log((category.rc ? 'PASS ' : 'FAIL ') + category.name + ': ' + category.msg);
    }
    const stats = summary.stats;
    console.log('Requests: ' + stats.requests + ' (' + stats.requestOk + ' ok, ' +
        stats.requestInvalid + ' invalid, ' + stats.requestErrors + ' errors)');
    console.log('Checks: ' + (stats.checksPassed + stats.checksFailed) + ' (' +
        stats.checksPassed + ' passed, ' + stats.checksFailed + ' failed); caught errors: ' +
        stats.caughtErrors);
}

/**
 * Redacts credential-bearing fields before writing an opt-in API recording.
 * @param {unknown} value Value to redact.
 * @returns {unknown} A recursively copied value with sensitive fields redacted.
 */
function redactSensitiveFields(value) {
    if (Array.isArray(value)) {
        return value.map(redactSensitiveFields);
    }
    if (value !== null && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [
            key,
            /pass|pin|session|token|secret|authorization/i.test(key)
                ? '[REDACTED]'
                : redactSensitiveFields(item)
        ]));
    }
    return value;
}

/** Validates the target configuration and executes selected API categories. */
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

    const context = await createTestContext();
    const availableTests = context.apiTests;
    if (options.list) {
        for (const test of availableTests) {
            console.log(test.name);
        }
        return;
    }

    const endpoint = process.env.MYMPD_API_TEST_URL;
    if (!endpoint) {
        console.error('Set MYMPD_API_TEST_URL to the /api/default endpoint of a disposable myMPD instance.');
        process.exitCode = 2;
        return;
    }
    let endpointUrl;
    try {
        endpointUrl = new URL(endpoint);
    }
    catch {
        console.error('MYMPD_API_TEST_URL must be an absolute HTTP(S) URL.');
        process.exitCode = 2;
        return;
    }
    if (!['http:', 'https:'].includes(endpointUrl.protocol) || endpointUrl.username !== '' ||
        endpointUrl.password !== '' || !endpointUrl.pathname.endsWith('/api/default'))
    {
        console.error('MYMPD_API_TEST_URL must be an HTTP(S) /api/default URL without embedded credentials.');
        process.exitCode = 2;
        return;
    }

    const selectedTests = options.categories.length === 0
        ? availableTests
        : options.categories.map((name) => availableTests.find((test) => test.name === name));
    const missingCategories = options.categories.filter((name, index) => selectedTests[index] === undefined);
    if (missingCategories.length > 0) {
        console.error('Unknown test category: ' + missingCategories.join(', '));
        process.exitCode = 2;
        return;
    }
    if (selectedTests.length === 0) {
        console.error('No API test categories were loaded.');
        process.exitCode = 2;
        return;
    }

    context.testConfig.apiURL = endpointUrl.toString();
    context.testConfig.pin = process.env.MYMPD_API_TEST_PIN || '';
    context.testConfig.mountURL = process.env.MYMPD_API_TEST_MOUNT_URL || '';
    console.error('Running mutating API tests against ' + endpointUrl.origin + '; ensure this is a disposable instance.');

    let recordPath = null;
    if (options.record !== null) {
        recordPath = path.resolve(process.cwd(), options.record);
        try {
            writeFileSync(recordPath, '', { encoding: 'utf8', flag: 'wx', mode: 0o600 });
        }
        catch(error) {
            console.error('Could not create API recording file ' + recordPath + ': ' + error.message);
            process.exitCode = 2;
            return;
        }
        console.error('Recording request/response JSONL to ' + recordPath + '; sensitive fields are redacted.');
    }

    let recordingError = null;
    const reporter = recordPath === null ? {} : {
        onRequest(result) {
            if (recordingError !== null) return;
            try {
                let response = result.response;
                if (typeof response === 'string') {
                    try {
                        response = JSON.parse(response);
                    }
                    catch {
                        // Keep non-JSON HTTP/error text as a string.
                    }
                }
                const entry = redactSensitiveFields({
                    timestamp: new Date().toISOString(),
                    test: result.test,
                    description: result.description,
                    state: result.state,
                    check: result.check,
                    durationMs: result.duration,
                    request: result.request,
                    response: response
                });
                appendFileSync(recordPath, JSON.stringify(entry) + '\n', { encoding: 'utf8' });
            }
            catch(error) {
                recordingError = error;
                console.error('API request recording failed: ' + error.message);
            }
        }
    };

    const summary = await vm.runInContext('runApiTests(selectedApiTests, reporter)', Object.assign(context, {
        selectedApiTests: selectedTests,
        reporter: reporter
    }));
    if (recordingError !== null) {
        process.exitCode = 1;
    }
    if (options.json) {
        console.log(JSON.stringify({
            success: summary.success,
            categories: summary.categories,
            stats: summary.stats
        }));
    }
    else {
        printTextSummary(summary);
    }
    if (!summary.success) {
        process.exitCode = 1;
    }
}

main().catch((error) => {
    console.error(error.stack || error.message || String(error));
    process.exitCode = 1;
});
