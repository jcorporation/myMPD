/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

const observedDescription = 'Observed in successful API test responses; semantic description is provisional.';

/**
 * Deduplicates schema types and collapses integer into number when both are observed.
 * @param {string[]} types Observed JSON Schema types.
 * @returns {string[]} Normalized types.
 */
function normalizeTypes(types) {
    const uniqueTypes = Array.from(new Set(types));
    if (uniqueTypes.includes('number')) {
        return uniqueTypes.filter((type) => type !== 'integer');
    }
    return uniqueTypes;
}

/**
 * Returns the JSON Schema primitive type for one JSON value.
 * @param {unknown} value JSON response value.
 * @returns {string} JSON Schema type.
 */
function valueType(value) {
    if (value === null) {
        return 'null';
    }
    if (Array.isArray(value)) {
        return 'array';
    }
    if (typeof value === 'number') {
        return Number.isInteger(value) ? 'integer' : 'number';
    }
    if (typeof value === 'object') {
        return 'object';
    }
    return typeof value;
}

/**
 * Infers a non-restrictive JSON Schema from observed JSON values.
 * It intentionally does not infer required fields or retain sample values.
 * @param {unknown[]} values Values observed at one response path.
 * @returns {object} Inferred JSON Schema node.
 */
export function inferObservedSchema(values) {
    const types = normalizeTypes(values.map(valueType));
    if (types.length === 0) {
        return {};
    }

    const schema = { type: types.length === 1 ? types[0] : types };
    if (types.includes('object')) {
        const objects = values.filter((value) => value !== null && typeof value === 'object' && !Array.isArray(value));
        const keys = new Set(objects.flatMap((value) => Object.keys(value)));
        schema.properties = {};
        for (const key of keys) {
            const propertyValues = objects
                .filter((value) => Object.prototype.hasOwnProperty.call(value, key))
                .map((value) => value[key]);
            const propertySchema = inferObservedSchema(propertyValues);
            propertySchema.description = observedDescription;
            schema.properties[key] = propertySchema;
        }
    }
    if (types.includes('array')) {
        const items = values
            .filter(Array.isArray)
            .flat();
        schema.items = inferObservedSchema(items);
    }
    return schema;
}

/**
 * Merges observed types without discarding types already documented.
 * @param {string|string[]|undefined} existingType Documented type or types.
 * @param {string|string[]|undefined} observedType Type or types inferred from responses.
 * @param {{typeChanges: number}} stats Merge statistics to update.
 * @returns {string|string[]|undefined} Combined type or types.
 */
function mergeTypes(existingType, observedType, stats) {
    if (observedType === undefined) {
        return existingType;
    }
    if (existingType === undefined) {
        return observedType;
    }
    const oldTypes = Array.isArray(existingType) ? existingType : [existingType];
    const newTypes = Array.isArray(observedType) ? observedType : [observedType];
    const combined = normalizeTypes([...oldTypes, ...newTypes]);
    if (combined.length !== oldTypes.length || combined.some((type) => !oldTypes.includes(type))) {
        stats.typeChanges++;
    }
    return combined.length === 1 ? combined[0] : combined;
}

/**
 * Resolves a local OpenRPC component reference.
 * @param {string} reference JSON Pointer reference.
 * @param {Record<string, object>} schemas OpenRPC component schemas.
 * @returns {object|null} Referenced schema, if present.
 */
function componentForRef(reference, schemas) {
    const prefix = '#/components/schemas/';
    if (!reference.startsWith(prefix)) {
        return null;
    }
    const name = reference.slice(prefix.length).replace(/~1/g, '/').replace(/~0/g, '~');
    return schemas[name] || null;
}

/**
 * Merges one inferred schema node into an existing node or referenced component.
 * @param {object|undefined} existing Existing documented schema node.
 * @param {object} observed Inferred schema node.
 * @param {Record<string, object>} schemas OpenRPC component schemas.
 * @param {{addedProperties: number, typeChanges: number}} stats Merge statistics to update.
 * @param {Set<string>} [visitedRefs] References already followed during this merge.
 * @returns {object} Merged schema node.
 */
function mergeObservedIntoSchema(existing, observed, schemas, stats, visitedRefs = new Set()) {
    if (existing === undefined) {
        stats.addedProperties++;
        return JSON.parse(JSON.stringify(observed));
    }

    if (existing.$ref) {
        const component = componentForRef(existing.$ref, schemas);
        if (component && !visitedRefs.has(existing.$ref)) {
            visitedRefs.add(existing.$ref);
            mergeObservedIntoSchema(component, observed, schemas, stats, visitedRefs);
        }
        return existing;
    }

    if (observed.type !== undefined) {
        existing.type = mergeTypes(existing.type, observed.type, stats);
    }
    if (!existing.description && observed.description) {
        existing.description = observed.description;
    }

    if (observed.properties) {
        if (!existing.properties) {
            existing.properties = {};
        }
        for (const [name, observedProperty] of Object.entries(observed.properties)) {
            existing.properties[name] = mergeObservedIntoSchema(
                existing.properties[name], observedProperty, schemas, stats, new Set(visitedRefs)
            );
        }
    }
    if (observed.items) {
        existing.items = mergeObservedIntoSchema(existing.items, observed.items, schemas, stats, new Set(visitedRefs));
    }
    return existing;
}

/**
 * Finds a method-specific schema branch inside OpenRPC composition keywords.
 * @param {object} schema Schema node to search.
 * @param {string} methodName JSON-RPC method name.
 * @returns {object|null} Matching schema branch, if present.
 */
function findMethodBranch(schema, methodName) {
    if (schema === null || typeof schema !== 'object') {
        return null;
    }
    if (schema.properties?.method?.const === methodName) {
        return schema;
    }
    for (const keyword of ['allOf', 'anyOf', 'oneOf']) {
        if (Array.isArray(schema[keyword])) {
            for (const branch of schema[keyword]) {
                const match = findMethodBranch(branch, methodName);
                if (match !== null) {
                    return match;
                }
            }
        }
    }
    return null;
}

/**
 * Merges successful API test responses into method-specific OpenRPC result schemas.
 * Existing descriptions and constraints are preserved; observed fields stay optional.
 * @param {object} document OpenRPC document to update in place.
 * @param {object[]} requests Request-result entries from the shared API test runner.
 * @returns {{samples: number, methods: string[], addedProperties: number, typeChanges: number}} Merge statistics.
 */
export function mergeSuccessfulResponses(document, requests) {
    const samplesByMethod = new Map();
    for (const entry of requests) {
        if (entry.state !== 'ok' || !entry.request?.method || typeof entry.response !== 'string') {
            continue;
        }
        let response;
        try {
            response = JSON.parse(entry.response);
        }
        catch {
            continue;
        }
        if (response?.result === null || typeof response?.result !== 'object' ||
            response.result.method !== entry.request.method)
        {
            continue;
        }
        const samples = samplesByMethod.get(entry.request.method) || [];
        samples.push(response.result);
        samplesByMethod.set(entry.request.method, samples);
    }

    const stats = { samples: 0, methods: [], addedProperties: 0, typeChanges: 0 };
    for (const method of document.methods) {
        const samples = samplesByMethod.get(method.name);
        if (!samples || !method.result?.schema) {
            continue;
        }
        const branch = findMethodBranch(method.result.schema, method.name);
        if (branch === null) {
            continue;
        }
        if (!branch.properties) {
            branch.properties = {};
        }
        const propertyNames = new Set(samples.flatMap((sample) => Object.keys(sample)));
        for (const name of propertyNames) {
            if (['method', 'facility', 'severity', 'message'].includes(name)) {
                continue;
            }
            const values = samples
                .filter((sample) => Object.prototype.hasOwnProperty.call(sample, name))
                .map((sample) => sample[name]);
            const observed = inferObservedSchema(values);
            observed.description = observed.description || observedDescription;
            branch.properties[name] = mergeObservedIntoSchema(
                branch.properties[name], observed, document.components?.schemas || {}, stats
            );
        }
        stats.samples += samples.length;
        stats.methods.push(method.name);
    }
    return stats;
}
