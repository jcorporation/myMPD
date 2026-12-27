"use strict";
// SPDX-License-Identifier: GPL-3.0-or-later
// myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
// https://github.com/jcorporation/mympd

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '../../..');
const context = vm.createContext({
    openRPCschema: {
        components: {
            contentDescriptors: {
                song: { name: 'song', schema: { type: 'object' } },
                'path/with~escape': { name: 'path', schema: { type: 'string' } },
                invalid: { name: 'invalid' }
            }
        }
    }
});
const source = fs.readFileSync(path.join(projectRoot, 'htdocs/js/api/apidoc.js'), 'utf8');
vm.runInContext(source, context, { filename: 'apidoc.js' });
const resolveDescriptor = vm.runInContext('resolveOpenRPCParameterDescriptor', context);

test('resolves inline OpenRPC descriptors and content descriptor references', () => {
    const inline = { name: 'inline', schema: { type: 'string' } };
    assert.equal(resolveDescriptor(inline), inline);
    assert.deepEqual(
        { ...resolveDescriptor({ $ref: '#/components/contentDescriptors/song' }) },
        { name: 'song', schema: { type: 'object' } }
    );
});

test('decodes escaped JSON Pointer names in content descriptor references', () => {
    assert.deepEqual(
        { ...resolveDescriptor({ $ref: '#/components/contentDescriptors/path~1with~0escape' }) },
        { name: 'path', schema: { type: 'string' } }
    );
});

test('rejects unsupported, unresolved, and invalid descriptor references', () => {
    assert.throws(
        () => resolveDescriptor({ $ref: '#/components/schemas/song' }),
        /Unsupported OpenRPC parameter reference/
    );
    assert.throws(
        () => resolveDescriptor({ $ref: '#/components/contentDescriptors/missing' }),
        /Unresolved OpenRPC content descriptor/
    );
    assert.throws(
        () => resolveDescriptor({ $ref: '#/components/contentDescriptors/invalid' }),
        /Invalid OpenRPC parameter descriptor/
    );
});
