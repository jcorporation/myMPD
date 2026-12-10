/* global URL */

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { inferObservedSchema, mergeSuccessfulResponses } from './apitest-openrpc.mjs';

test('infers observed nested response types without examples or required fields', () => {
    const schema = inferObservedSchema([
        { enabled: true, count: 3, tags: ['rock'] },
        { enabled: false, count: 4.5 }
    ]);

    assert.equal(schema.type, 'object');
    assert.equal(schema.properties.enabled.type, 'boolean');
    assert.equal(schema.properties.count.type, 'number');
    assert.equal(schema.properties.tags.type, 'array');
    assert.equal(schema.properties.tags.items.type, 'string');
    assert.equal(Object.hasOwn(schema, 'required'), false);
    assert.equal(Object.hasOwn(schema.properties.enabled, 'examples'), false);
});

test('merges successful result observations into method schemas and preserves descriptions', () => {
    const document = {
        methods: [{
            name: 'MYMPD_API_TEST',
            result: {
                schema: {
                    allOf: [
                        { $ref: '#/components/schemas/MyMPDResult' },
                        {
                            type: 'object',
                            properties: {
                                method: { const: 'MYMPD_API_TEST' },
                                data: {
                                    type: 'array',
                                    items: { $ref: '#/components/schemas/TestEntry' }
                                }
                            }
                        }
                    ]
                }
            }
        }],
        components: {
            schemas: {
                MyMPDResult: { type: 'object', properties: { method: { type: 'string' } } },
                TestEntry: {
                    type: 'object',
                    additionalProperties: true,
                    properties: { uri: { type: 'string', description: 'Song URI.' } }
                }
            }
        }
    };
    const requests = [
        {
            state: 'ok',
            request: { method: 'MYMPD_API_TEST' },
            response: JSON.stringify({
                jsonrpc: '2.0',
                id: 1,
                result: {
                    method: 'MYMPD_API_TEST',
                    facility: 'database',
                    totalEntities: 1,
                    data: [{ uri: 'song.flac', duration: 12.5 }]
                }
            })
        },
        {
            state: 'error',
            request: { method: 'MYMPD_API_TEST' },
            response: JSON.stringify({
                jsonrpc: '2.0',
                id: 2,
                result: { method: 'MYMPD_API_TEST', totalEntities: 'wrong' }
            })
        }
    ];

    const stats = mergeSuccessfulResponses(document, requests);
    const resultProperties = document.methods[0].result.schema.allOf[1].properties;
    const entry = document.components.schemas.TestEntry;

    assert.equal(stats.samples, 1);
    assert.deepEqual(stats.methods, ['MYMPD_API_TEST']);
    assert.equal(resultProperties.totalEntities.type, 'integer');
    assert.equal(resultProperties.totalEntities.description.includes('Observed'), true);
    assert.equal(entry.properties.uri.description, 'Song URI.');
    assert.equal(entry.properties.duration.type, 'number');
    assert.equal(Object.hasOwn(entry, 'required'), false);
    assert.equal(Object.hasOwn(resultProperties.data.items, 'required'), false);
    assert.equal(Object.hasOwn(resultProperties, 'facility'), false);
});

test('finds the result branch for every method in the current OpenRPC document', async () => {
    const schemaPath = new URL('../../../contrib/openrpc/openrpc.json', import.meta.url);
    const document = JSON.parse(await readFile(schemaPath, 'utf8'));
    const requests = document.methods.map((method, index) => ({
        state: 'ok',
        request: { method: method.name },
        response: JSON.stringify({
            jsonrpc: '2.0',
            id: index,
            result: { method: method.name, _testObservationProbe: true }
        })
    }));

    const stats = mergeSuccessfulResponses(document, requests);
    assert.equal(stats.methods.length, document.methods.length);
});
