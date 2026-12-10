#!/usr/bin/env node
/* global AbortSignal, URL, clearTimeout, console, process, setTimeout */
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { mergeSuccessfulResponses } from './apitest-openrpc.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../..');
const apiTestDir = path.join(repoRoot, 'htdocs/test/apitest');

/** Prints command usage and environment configuration. */
function printUsage() {
    console.log(`Usage:
  node htdocs/test/apitest/apitest-cli.mjs --list
  MYMPD_API_TEST_URL=https://host/api/default node htdocs/test/apitest/apitest-cli.mjs [--category testName] [--update-openrpc] [--json]

Options:
  --list                 List available test categories without contacting a server.
  --category <name>      Run one category; may be specified more than once.
  --update-openrpc       Merge observed successful result fields into contrib/openrpc/openrpc.json.
  --json                 Print the summary as JSON.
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
    const options = { list: false, updateOpenRPC: false, json: false, categories: [] };
    for (let i = 0; i < args.length; i++) {
        switch (args[i]) {
            case '--list':
                options.list = true;
                break;

            case '--update-openrpc':
                options.updateOpenRPC = true;
                break;
            case '--json':
                options.json = true;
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
    context.openRPCDocument = schema;
    context.openRPCSourceJSON = JSON.stringify(schema);
    await loadClassicScript(context, path.join(apiTestDir, 'apitest-init.js'));
    await loadClassicScript(context, path.join(repoRoot, 'htdocs/test/openrpc.js'));
    await loadClassicScript(context, path.join(repoRoot, 'htdocs/js/apidoc.js'));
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

    const summary = await vm.runInContext('runApiTests(selectedApiTests)', Object.assign(context, {
        selectedApiTests: selectedTests
    }));
    let openRPCUpdate = null;
    if (options.updateOpenRPC) {
        openRPCUpdate = mergeSuccessfulResponses(context.openRPCDocument, summary.requests);
        if (openRPCUpdate.samples === 0) {
            console.error('No successful JSON-RPC result responses were available; OpenRPC was not changed.');
            process.exitCode = 1;
        }
        else {
            const schemaPath = path.join(repoRoot, 'contrib/openrpc/openrpc.json');
            const currentSchema = JSON.parse(await readFile(schemaPath, 'utf8'));
            if (JSON.stringify(currentSchema) !== context.openRPCSourceJSON) {
                console.error('OpenRPC changed during the test run; refusing to overwrite it.');
                process.exitCode = 1;
            }
            else if (JSON.stringify(context.openRPCDocument) === context.openRPCSourceJSON) {
                console.error('Successful responses contained no new result schema information; OpenRPC was not changed.');
            }
            else {
                await writeFile(schemaPath, JSON.stringify(context.openRPCDocument, null, 2) + '\n');
                console.error('Updated OpenRPC result schemas from ' + openRPCUpdate.samples +
                    ' successful responses across ' + openRPCUpdate.methods.length + ' methods (' +
                    openRPCUpdate.addedProperties + ' properties added, ' + openRPCUpdate.typeChanges + ' type changes).');
            }
        }
    }
    if (options.json) {
        console.log(JSON.stringify({
            success: summary.success,
            categories: summary.categories,
            stats: summary.stats,
            openRPCUpdate: openRPCUpdate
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
