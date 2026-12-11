"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

let i = 0;
let j = 0;
let t = 0;
const blns_len = blns.length;
let cmds;

const subdir = window.location.pathname.replace('/test/fuzzer/index.html', '').replace(/\/$/, '');

/**
 * Builds API requests from the loaded OpenRPC methods.
 * @returns {Array<{jsonrpc: string, id: number, method: string, params: object}>} Requests to fuzz.
 */
function defineCmds() {
    const newCmds = [];
    for (const definition of openRPCschema.methods) {
        if (definition.name === 'MYMPD_API_CONNECTION_SAVE') {
            continue;
        }
        newCmds.push({
            "jsonrpc": "2.0",
            "id": 0,
            "method": definition.name,
            "params": fuzzApiParamsToObject(definition.params)
        });
    }
    return newCmds;
}

/**
 * Generates a random value based on a JSON Schema type.
 * @param {string} type JSON Schema type name.
 * @returns {unknown} A random value matching or differing from the requested type.
 */
function getRandomByType(type) {
    if (getRandomBool() === true) {
        //return value with the schema's type
        if (type === 'boolean') { return getRandomBool(); }
        if (type === 'integer' || type === 'number') { return getRandomInt(); }
        if (type === 'array') { return []; }
        if (type === 'object') { return {}; }
        return blns[getRandomUint(blns_len)];
    }
    //return value with a random type
    const randomType = getRandomUint(4);
    if (randomType === 0) { return getRandomBool(); }
    if (randomType === 1) { return getRandomInt(); }
    if (randomType === 2) { return getRandomUint(); }
    return blns[getRandomUint(blns_len)];
}

/**
 * Builds a parameter object using examples or random values.
 * @param {Array<{name: string, schema: object}>} params OpenRPC parameters.
 * @returns {{[key: string]: unknown}} Generated parameters.
 */
function fuzzApiParamsToObject(params) {
    const args = {};
    for (const parameter of params) {
        args[parameter.name] = getRandomBool() === true
            ? getOpenRPCSchemaExample(parameter.schema)
            : getRandomByType(parameter.schema.type);
    }
    return args;
}

/**
 * Adds one API request and its response to the visible test results.
 * @param {object} cmd API request object.
 * @param {string} response Response text to display.
 * @returns {void}
 */
function setTest(cmd, response) {
    var tr = document.createElement('tr');
    tr.innerHTML = '<td>' + (i + 1) + '</td><td>' + e(JSON.stringify(cmd)) + '</td><td>' + e(response) + '</td>';
    const tbody = document.getElementsByTagName('tbody')[0];
    tbody.appendChild(tr);
    t++;
    document.getElementById('testCount').textContent = t + '/' + i + '/' + j;
    if (t > 10) {
        tbody.deleteRow(0);
    }
}

/**
 * Generates a random non-negative integer below the given maximum.
 * @param {number|null} [max] Exclusive upper bound; defaults to a large range.
 * @returns {number} Random integer.
 */
function getRandomUint(max = null) {
    if (max === null) {
        max = 9999999999;
    }
    return Math.floor(Math.random() * Math.floor(max));
}

/**
 * Generates a random integer that may be negative.
 * @returns {number} Random integer.
 */
function getRandomInt() {
    let int = Math.floor(Math.random() * Math.floor(9999999999));
    if (getRandomUint(3) === 0) {
        int = 0 - int;
    }
    return int;
}

/**
 * Generates a random boolean.
 * @returns {boolean} Random boolean.
 */
function getRandomBool() {
    return Math.random() >= 0.5;
}

/**
 * Sends a fuzz request and schedules the next request.
 * @param {number} id Index of the request to send.
 * @returns {Promise<void>} Resolves after the request is processed.
 */
async function sendAPI(id) {
    if (id === 0) {
        await loadOpenRPCschema();
        cmds = defineCmds();
    }
    const request = cmds[id];
    document.getElementsByTagName('h5')[0].textContent = request.method;
    let sleep = 0;
    const uri = subdir + '/api/default';
    const response = await fetch(uri, {
        method: 'POST',
        mode: 'same-origin',
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'follow',
        headers: {
            'Content-Type': 'application/json',
            'X-myMPD-Session': ''
        },
        body: JSON.stringify(request)
    });

    if (response.ok === false) {
        const text = await response.text();
        setTest(request, 'error', text);
    }
    else {
        try {
            const obj = await response.json();
            if (obj.error &&
                obj.error.message === 'MPD disconnected')
            {
                sleep = 1000;
                document.getElementsByTagName('h5')[0].textContent = 'Sleeping...';
            }
            setTest(request, JSON.stringify(obj));
        }
        catch(error) {
            setTest(request, 'JSON parse error: ' + error);
            console.error('Request: ' + JSON.stringify(request));
            console.error(error);
            return;
        }
    }

    //next
    i++;
    if (i < cmds.length) {
        if (getRandomBool() === true) {
            //delete random params
            for (const key in cmds[i].params) {
                if (getRandomBool() === true) {
                    delete cmds[i].params[key];
                }
            }
        }
        setTimeout(function() { sendAPI(i); }, sleep);
    }
    else if (j < blns_len) {
        j++;
        i = 0;
        setTimeout(function() { sendAPI(i); }, sleep);
    }
    else {
        document.getElementsByTagName('h5')[0].textContent = 'Finished';
        return;
    }
}

/**
 * Escapes HTML-sensitive characters in text displayed by the fuzzer.
 * @param {string} x Text to escape.
 * @returns {string} Escaped text.
 */
function e(x) {
    if (isNaN(x)) {
        return x.replace(/([<>"'])/g, function(m0, m1) {
            if (m1 === '<') return '&lt;';
            else if (m1 === '>') return '&gt;';
            else if (m1 === '"') return '&quot;';
            else if (m1 === '\'') return '&apos;';
        }).replace(/\\u(003C|003E|0022|0027)/gi, function(m0, m1) {
            if (m1 === '003C') return '&lt;';
            else if (m1 === '003E') return '&gt;';
            else if (m1 === '0022') return '&quot;';
            else if (m1 === '0027') return '&apos;';
        });
    }
    return x;
}

sendAPI(0);
