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

    let partitions = await runApiTest(failures, 'MYMPD_API_PARTITION_LIST', {
        "offset": 0,
        "limit": 50
    }, 'List partitions');
    for (let i = 0, j = partitions.obj.result.returnedEntities; i < j; i++) {
        if (partitions.obj.result.data[i].name === 'default') {
            continue;
        }
        await runApiTest(failures, 'MYMPD_API_PARTITION_RM', { name: partitions.obj.result.data[i].name },
            'Remove partition ' + partitions.obj.result.data[i].name);
    }

    for (let i = 0; i < 10; i++) {
        await runApiTest(failures, 'MYMPD_API_PARTITION_NEW', {
            "name": "apitest-" + i
        }, 'Create partition');
    }

    for (let i = 0; i < 10; i++) {
        testConfig.partition = "apitest-" + i;
        await runApiTest(failures, 'MYMPD_API_PARTITION_SAVE', {
            "highlightColor": "#28a74" + i,
            "mpdStreamPort": 8000,
            "streamUri": "http://custom/stream/uri"
        }, 'Save partition settings');
    }

    testConfig.partition = 'default';

    const outputsBefore = await runApiTest(failures, 'MYMPD_API_PLAYER_OUTPUT_LIST', {
        "offset": 0,
        "limit": 50
    }, 'List outputs');

    for (let i = 0; i < 10; i++) {
        testConfig.partition = "apitest-" + i;
        await runApiTest(failures, 'MYMPD_API_PARTITION_OUTPUT_MOVE', {
            outputs: [
                "null-" + i
            ]
        }, "Move output null-" + i + " into partition apitest-"  + i);
    }

    testConfig.partition = 'default';

    const outputsAfter = await runApiTest(failures, 'MYMPD_API_PLAYER_OUTPUT_LIST', {
        "offset": 0,
        "limit": 50
    }, 'List outputs');

    recordAssertion(failures, outputsBefore.obj.result.returnedEntities === outputsAfter.obj.result.returnedEntities, '10 Outputs moved into partitions');

    partitions = await runApiTest(failures, 'MYMPD_API_PARTITION_LIST', {
        "offset": 0,
        "limit": 50
    }, 'List partitions');
    for (let i = 0, j = partitions.obj.result.returnedEntities; i < j; i++) {
        if (partitions.obj.result.data[i].name === 'default') {
            continue;
        }
        await runApiTest(failures, 'MYMPD_API_PARTITION_RM', { name: partitions.obj.result.data[i].name },
            'Remove partition ' + partitions.obj.result.data[i].name);
    }

    await runApiTest(failures, 'MYMPD_API_PARTITION_LIST', {
        "offset": 0,
        "limit": 50
    }, 'Only one partition remaining', function(obj) {
        return obj.result.returnedEntities === 1;
    });

    await runApiTest(failures, 'MYMPD_API_PARTITION_CLEANUP', {}, 'Clear obsolete partition state');

    return testResult(failures);
}

apiTests.push(testPartition);
