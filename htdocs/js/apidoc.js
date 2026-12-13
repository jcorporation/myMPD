"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
// https://github.com/jcorporation/mympd

/** @module apidoc_js */

/**
 * Returns the OpenRPC method definition for a method name.
 * @param {string} method API method name.
 * @returns {object|null} Method definition, or null when not found.
 */
function getOpenRPCMethod(method) {
    return openRPCschema.methods.find((definition) => definition.name === method) || null;
}

/**
 * Resolves an OpenRPC parameter content-descriptor reference.
 * @param {object} parameter OpenRPC parameter descriptor or reference.
 * @returns {object} Resolved parameter descriptor.
 */
function resolveOpenRPCParameterDescriptor(parameter) {
    if (typeof parameter.$ref !== 'string') {
        return parameter;
    }
    const prefix = '#/components/contentDescriptors/';
    if (parameter.$ref.startsWith(prefix) === false) {
        throw new Error('Unsupported OpenRPC parameter reference: ' + parameter.$ref);
    }
    const name = parameter.$ref.slice(prefix.length).replace(/~1/g, '/').replace(/~0/g, '~');
    const descriptor = openRPCschema.components?.contentDescriptors?.[name];
    if (descriptor === undefined) {
        throw new Error('Unresolved OpenRPC content descriptor: ' + parameter.$ref);
    }
    if (typeof descriptor.name !== 'string' || descriptor.schema === undefined) {
        throw new Error('Invalid OpenRPC parameter descriptor: ' + JSON.stringify(descriptor));
    }
    return descriptor;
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
 * @returns {Record<string, unknown>} Parameters populated with documented examples.
 */
function apiParamsToObject(params) {
    /** @type {Record<string, unknown>} */
    const args = {};
    for (const parameter of params) {
        const descriptor = resolveOpenRPCParameterDescriptor(parameter);
        args[descriptor.name] = getOpenRPCSchemaExample(descriptor.schema);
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
