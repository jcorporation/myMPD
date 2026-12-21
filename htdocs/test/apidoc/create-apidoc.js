"use strict";
/* global resolveOpenRPCParameterDescriptor, resolveOpenRPCSchemaRef, MympdBootstrap */
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
// https://github.com/jcorporation/mympd

/**
 * Escapes text before it is inserted into generated HTML.
 * @param {string} value Value to escape.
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

/**
 * Renders the OpenRPC method documentation list.
 * @returns {Promise<void>}
 */
async function init() {
    await loadOpenRPCschema();
    const methodList = document.getElementById('methodList');
    const methods = openRPCschema.methods.slice().sort((a, b) => a.name.localeCompare(b.name));
    for (const method of methods) {
        const methodItem = document.createElement('article');
        const methodId = method.name.replace(/[^a-zA-Z0-9_-]/g, '-');
        const requestTabId = 'apiRequest-' + methodId;
        const resultTabId = 'apiResult-' + methodId;
        const requestPaneId = requestTabId + 'Pane';
        const resultPaneId = resultTabId + 'Pane';
        methodItem.setAttribute('id', method.name);
        methodItem.classList.add("list-group-item", "d-none");
        methodItem.innerHTML = '<div class="d-flex flex-wrap justify-content-between align-items-start">' +
            '<div><h4 class="h5 mb-1">' + escapeHTML(method.name) + '</h4>' +
            '<p class="mb-2">' + escapeHTML(method.description || '') + '</p></div>' +
            '<small>Protected: ' + (method['x-protected'] === true ? 'yes' : 'no') + '</small></div>' +
            '<ul class="nav nav-tabs" role="tablist">' +
                '<li class="nav-item" role="presentation"><a id="' + requestTabId + '" class="nav-link active" href="#' + requestPaneId +
                    '" role="tab" aria-controls="' + requestPaneId + '" aria-selected="true" data-bs-toggle="tab">Request</a></li>' +
                '<li class="nav-item" role="presentation"><a id="' + resultTabId + '" class="nav-link" href="#' + resultPaneId +
                    '" role="tab" aria-controls="' + resultPaneId + '" aria-selected="false" data-bs-toggle="tab">Result</a></li>' +
            '</ul>' +
            '<div class="tab-content">' +
                '<div id="' + requestPaneId + '" class="tab-pane fade show active" role="tabpanel" aria-labelledby="' + requestTabId + '">' +
                    paramsToString(method.params) +
                '</div>' +
                '<div id="' + resultPaneId + '" class="tab-pane fade" role="tabpanel" aria-labelledby="' + resultTabId + '">' +
                    resultSchemaToString(method.result.schema) +
                '</div>' +
            '</div>';
        methodList.appendChild(methodItem);
        for (const tab of methodItem.querySelectorAll('[data-bs-toggle="tab"]')) {
            MympdBootstrap.Tab.getOrCreateInstance(tab);
        }
    }

    const select = document.getElementById('selectMethod');
    select.innerHTML = '<option value="">Select method</option>' + methods.map((method) =>
        '<option value="' + escapeHTML(method.name) + '">' + escapeHTML(method.name) + '</option>'
    ).join('');
    select.addEventListener('change', function(event) {
        const method = event.target.options[this.selectedIndex].value;
        for (const methodItem of methodList.children) {
            methodItem.classList.toggle('d-none', method !== '' && methodItem.getAttribute('id') !== method);
        }
    }, false);
}

/**
 * Renders the OpenRPC parameter descriptors as a table.
 * @param {Array<object>} params OpenRPC method parameters.
 * @returns {string} Parameter table HTML.
 */
function paramsToString(params) {
    let html = '<div class="table-responsive"><table class="apiMethodParams table table-striped"><thead><tr><th>Field</th><th>Type</th><th>Description</th></tr></thead><tbody>';
    let i = 0;
    for (const parameter of params) {
        i++;
        const descriptor = resolveOpenRPCParameterDescriptor(parameter);
        const schema = descriptor.schema;
        const example = getOpenRPCSchemaExample(schema);
        const exampleText = typeof example === 'string' ? example : JSON.stringify(example);
        const description = descriptor.description || schemaDescription(schema);
        html += '<tr><th>' + escapeHTML(descriptor.name) + (descriptor.required === true ? ' <small>(required)</small>' : '') + '</th>' +
            '<td>' + escapeHTML(schemaTypeLabel(schema)) + schemaConstraints(schema) + '</td>' +
            '<td>' + escapeHTML(description) + '<br/><small>Example: ' + escapeHTML(exampleText) + '</small></td></tr>';
    }
    html += '</tbody></table></div>';
    if (i === 0) {
        html = '<p class="text-muted p-3">No parameters.</p>';
    }
    return html;
}

/**
 * Renders a method's composed result schema, including common fields and referenced types.
 * @param {object} schema OpenRPC result JSON Schema.
 * @returns {string} Result schema table HTML.
 */
function resultSchemaToString(schema) {
    const properties = {};
    const required = new Set();
    const visitedRefs = new Set();
    collectResultSchema(schema, properties, required, visitedRefs);

    const names = Object.keys(properties);
    if (names.length === 0) {
        return '<span>' + escapeHTML(schemaTypeLabel(schema)) + '</span>';
    }

    let html = '<div class="table-responsive"><table class="apiMethodParams table table-striped"><thead><tr><th>Field</th><th>Type</th><th>Description</th></tr></thead><tbody>';
    for (const name of names) {
        const property = properties[name];
        html += '<tr><th>' + escapeHTML(name) + (required.has(name) ? ' <small>(required)</small>' : '') + '</th>' +
            '<td>' + escapeHTML(schemaTypeLabel(property)) + schemaConstraints(property) + '</td>' +
            '<td>' + escapeHTML(schemaDescription(property)) + '</td></tr>';
    }
    return html + '</tbody></table></div>';
}

/**
 * Collects properties and required fields from schema compositions and component references.
 * @param {object} schema JSON Schema node.
 * @param {{[key: string]: object}} properties Collected properties.
 * @param {Set<string>} required Collected required property names.
 * @param {Set<string>} visitedRefs References already expanded.
 * @returns {void}
 */
function collectResultSchema(schema, properties, required, visitedRefs) {
    if (schema.$ref) {
        const componentName = componentNameFromRef(schema.$ref);
        const component = openRPCschema.components.schemas[componentName];
        if (component && !visitedRefs.has(componentName)) {
            visitedRefs.add(componentName);
            collectResultSchema(component, properties, required, visitedRefs);
        }
    }
    for (const composition of ['allOf', 'anyOf', 'oneOf']) {
        if (Array.isArray(schema[composition])) {
            for (const branch of schema[composition]) {
                collectResultSchema(branch, properties, required, visitedRefs);
            }
        }
    }
    if (Array.isArray(schema.required)) {
        for (const name of schema.required) {
            required.add(name);
        }
    }
    if (schema.properties) {
        for (const name of Object.keys(schema.properties)) {
            properties[name] = Object.assign({}, properties[name] || {}, schema.properties[name]);
        }
    }
}

/**
 * Gets a readable component name from a local OpenRPC schema reference.
 * @param {string} reference JSON Schema reference.
 * @returns {string} Component name.
 */
function componentNameFromRef(reference) {
    const prefix = '#/components/schemas/';
    return reference.startsWith(prefix)
        ? reference.slice(prefix.length).replace(/~1/g, '/').replace(/~0/g, '~')
        : reference;
}

/**
 * Formats a JSON Schema type, including array item types and component names.
 * @param {object} schema JSON Schema node.
 * @returns {string} Readable type label.
 */
function schemaTypeLabel(schema) {
    if (Object.prototype.hasOwnProperty.call(schema, 'const')) {
        return 'const ' + JSON.stringify(schema.const);
    }
    if (schema.type === 'array') {
        return 'array of ' + schemaTypeLabel(schema.items || {});
    }
    if (schema.$ref) {
        const referencedSchema = resolveOpenRPCSchemaRef(schema.$ref);
        return referencedSchema !== null && referencedSchema.type !== 'object'
            ? schemaTypeLabel(referencedSchema)
            : componentNameFromRef(schema.$ref);
    }
    if (Array.isArray(schema.type)) {
        return schema.type.join(' | ');
    }
    if (schema.type) {
        return schema.type;
    }
    if (Array.isArray(schema.oneOf)) {
        return schema.oneOf.map(schemaTypeLabel).join(' or ');
    }
    if (Array.isArray(schema.anyOf)) {
        return schema.anyOf.map(schemaTypeLabel).join(' or ');
    }
    return 'any';
}

/**
 * Gets descriptions from a schema and its directly referenced component/item type.
 * @param {object} schema JSON Schema node.
 * @returns {string} Combined description.
 */
function schemaDescription(schema) {
    const descriptions = [];
    if (schema.description) {
        descriptions.push(schema.description);
    }
    const reference = schema.$ref || (schema.items && schema.items.$ref);
    if (reference) {
        const component = openRPCschema.components.schemas[componentNameFromRef(reference)];
        if (component && component.description) {
            descriptions.push(component.description);
        }
    }
    return Array.from(new Set(descriptions)).join(' ');
}

/**
 * Formats JSON Schema constraints as a short inline note.
 * @param {object} schema JSON Schema node.
 * @returns {string} Escaped constraints markup.
 */
function schemaConstraints(schema) {
    const referencedSchema = typeof schema.$ref === 'string'
        ? resolveOpenRPCSchemaRef(schema.$ref)
        : null;
    const constraintsSchema = referencedSchema === null
        ? schema
        : Object.assign({}, referencedSchema, schema);
    const constraints = [];
    if (Array.isArray(constraintsSchema.enum)) {
        constraints.push('enum: ' + constraintsSchema.enum.map((value) => JSON.stringify(value)).join(', '));
    }
    if (constraintsSchema.minimum !== undefined) {
        constraints.push('min: ' + constraintsSchema.minimum);
    }
    if (constraintsSchema.maximum !== undefined) {
        constraints.push('max: ' + constraintsSchema.maximum);
    }
    if (constraintsSchema.minLength !== undefined) {
        constraints.push('min length: ' + constraintsSchema.minLength);
    }
    if (constraintsSchema.maxLength !== undefined) {
        constraints.push('max length: ' + constraintsSchema.maxLength);
    }
    if (constraintsSchema.additionalProperties === true) {
        constraints.push('additional properties allowed');
    }
    return constraints.length > 0
        ? '<br/><small>' + escapeHTML(constraints.join('; ')) + '</small>'
        : '';
}

init().catch(function(error) {
    console.error('Unable to load the OpenRPC document:', error);
});
