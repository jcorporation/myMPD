"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the partition category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testPartition() {
    const failures = [];

    const partitions = await runApiTest(failures, 'MYMPD_API_PARTITION_LIST', {
        "offset": 0,
        "limit": 50
    }, 'List partitions');
    for (let i = 0, j = partitions.obj.result.returnedEntities; i < j; i++) {
        if (partitions.obj.result.data[i].name === 'default') {
            continue;
        }
        await runApiTest(failures, 'MYMPD_API_PARTITION_RM', { name: partitions.obj.result.data[i].name },
            'Remove partition ' + (i + 1) + ' of ' + j);
    }

    await runApiTest(failures, 'MYMPD_API_PARTITION_NEW', {
        "name": "apitest"
    }, 'Create partition');

    await runApiTest(failures, 'MYMPD_API_PARTITION_SAVE', {
        "highlightColor": "#28a745",
        "mpdStreamPort": 8000,
        "streamUri": "http://custom/stream/uri"
    }, 'Create partition');

    const outputs = await runApiTest(failures, 'MYMPD_API_PLAYER_OUTPUT_LIST', {
        "offset": 0,
        "limit": 50
    }, 'List outputs');

    await runApiTest(failures, 'MYMPD_API_PARTITION_OUTPUT_MOVE', {
        outputs: [
            outputs.obj.result.data[0].name
        ]
    }, 'Move output into partition');

    await runApiTest(failures, 'MYMPD_API_PARTITION_RM', { name: "apitest" }, 'Remove partition apitest');

    await runApiTest(failures, 'MYMPD_API_PARTITION_LIST', {
        "offset": 0,
        "limit": 50
    }, 'Only one partition remaining', function(obj) {
        return obj.result.returnedEntities === 1;
    });

    return testResult(failures);
}

apiTests.push(testPartition);
