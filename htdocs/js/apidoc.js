"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
// https://github.com/jcorporation/mympd

/** @module apidoc_js */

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
 * Resolves a local JSON Pointer to an OpenRPC component schema.
 * @param {string} ref Local JSON Pointer.
 * @returns {object|null} Resolved schema, or null if the pointer is unsupported.
 */
function resolveOpenRPCSchemaRef(ref) {
    const prefix = '#/components/schemas/';
    if (typeof ref !== 'string' || ref.startsWith(prefix) === false) {
        return null;
    }
    const name = ref.slice(prefix.length).replace(/~1/g, '/').replace(/~0/g, '~');
    return openRPCschema.components?.schemas?.[name] || null;
}
