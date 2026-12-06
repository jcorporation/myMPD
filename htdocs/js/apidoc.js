"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
// https://github.com/jcorporation/mympd

/** @module apidoc_js */

/** @type {object|null} */
let openRPCschema = null;
/** @type {Promise<object>|null} */
let openRPCschemaPromise = null;

/**
 * Loads the OpenRPC document for standalone API tooling pages.
 * @returns {Promise<object>} OpenRPC document.
 */
function loadOpenRPCschema() {
    if (openRPCschema !== null) {
        return Promise.resolve(openRPCschema);
    }
    if (openRPCschemaPromise === null) {
        openRPCschemaPromise = fetch('../../assets/openrpc.json').then(function(response) {
            if (response.ok === false) {
                throw new Error('Unable to load the OpenRPC document: ' + response.status);
            }
            return response.json();
        }).then(function(document) {
            openRPCschema = document;
            return document;
        });
    }
    return openRPCschemaPromise;
}

/**
 * Returns the OpenRPC method definition for a method name.
 * @param {string} method API method name.
 * @returns {object|null} Method definition, or null when not found.
 */
function getOpenRPCMethod(method) {
    return openRPCschema.methods.find((definition) => definition.name === method) || null;
}

/**
 * Gets the first documented example for a JSON Schema, with a simple type fallback.
 * @param {object} schema JSON Schema.
 * @returns {*} Example value.
 */
function getOpenRPCSchemaExample(schema) {
    if (Array.isArray(schema.examples) && schema.examples.length > 0) {
        return schema.examples[0];
    }
    if (Object.prototype.hasOwnProperty.call(schema, 'default')) {
        return schema.default;
    }
    if (schema.type === 'object') {
        const value = {};
        for (const name of Object.keys(schema.properties || {})) {
            value[name] = getOpenRPCSchemaExample(schema.properties[name]);
        }
        return value;
    }
    if (schema.type === 'array') {
        return [];
    }
    if (schema.type === 'boolean') {
        return false;
    }
    if (schema.type === 'integer' || schema.type === 'number') {
        return 0;
    }
    return '';
}

/**
 * Builds request parameters from a method's OpenRPC parameter descriptors.
 * @param {Array<object>} params OpenRPC method parameters.
 * @returns {Object<string, *>} Parameters populated with documented examples.
 */
function apiParamsToObject(params) {
    const args = {};
    for (const parameter of params) {
        args[parameter.name] = getOpenRPCSchemaExample(parameter.schema);
    }
    return args;
}

/**
 * Escapes text before it is inserted into generated HTML.
 * @param {*} value Value to escape.
 * @returns {string} Escaped text.
 */
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, function(character) {
        switch (character) {
            case '&': return '&amp;';
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '"': return '&quot;';
            default: return '&#39;';
        }
    });
}
