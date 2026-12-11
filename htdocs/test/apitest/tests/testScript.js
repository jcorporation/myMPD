"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the script category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testScript() {
    const failures = [];

    let scripts = await runApiTest(failures, 'MYMPD_API_SCRIPT_LIST', {
        "offset": 0,
        "limit": 1000,
        "all": true
    }, 'List scripts');

    for (const script of scripts.obj.result.data) {
        if (script.name === 'api-test-script') {
            await runApiTest(failures, 'MYMPD_API_SCRIPT_RM', {
                "script": "api-test-script"
            }, 'Delete scripts');
            break;
        }
    }

    await runApiTest(failures, 'MYMPD_API_SCRIPT_SAVE', {
        "script": "api-test-script",
        "file": "",
        "oldscript": "",
        "order": 1,
        "version": 0,
        "content": "return \"test\"",
        "arguments": [
          "argname1",
          "argname2"
        ]
    }, 'Save script');

    await runApiTest(failures, 'MYMPD_API_SCRIPT_GET', {
        "script": "api-test-script"
    }, 'Get script');

    await runApiTest(failures, 'MYMPD_API_SCRIPT_VALIDATE', {
        "script": "api-test-script",
        "content": "return \"test\""
    }, 'Validate script');

    await runApiTest(failures, 'MYMPD_API_SCRIPT_RELOAD', {}, 'Reload all scripts');

    await runApiTest(failures, 'MYMPD_API_SCRIPT_EXECUTE', {
        "script": "api-test-script",
        "event": "user",
        "arguments": []
    }, 'Get script');

    const sig =
        "gYGJegRhKrGyn+N9X8FrY8QoMf5B7Mt0df6Db5Nh2JFLu5pPh0cqV/wtLL9PaHqv\n" +
        "IeQzNn9aX3j+1paBDpLZtABEuYVXqNopeqOA2Y9OwhVpGNe7zgDZrmnDoWj2o9AE\n" +
        "L70N9WI9QvoqptqoBAFq8/b5fyzJcApGkN74emJni4NHYtrz/kjj6riWZwtcAcJ2\n" +
        "lvjcY9R+8L60TOF5qJYovzoZA9PE/LAMPTeDkuYiXcn4amK6XXLirlR1wl0NsAuM\n" +
        "lcGGRij0X4DhX/qbOfhCiwCYPefEJu4n4FOSFnGFDt6PkOp7+8vvwhKsr2YSGQjX\n" +
        "Hm6iccRqi3plMgmIEk2KNgV1pUhXg6sJ8r1BdU07q5zkYWKus4Z9Xt+MI+Dkc5Nk\n" +
        "GrvhXqXfEEo7TX5vNEFVe2IDoIlnTiXlIDA7cSXe4Fkpcghgn/gfeyFstbYkj6T4\n" +
        "dTbbbpGhqSznTx+SJPAMWA+1UvqhH3IPHxITJyfq3ooYOWwX/4vv85hJ3dLP8aDx\n" +
        "ynNEXugPzks+ZrO6NXYWdQJ6kKV7D9J9KXSSl7yZWglp42eXWTQP0XMDqhDf+Dth\n" +
        "uFsTIvgM9SQrNwA0RSnreq7b1+RopRdxM4tylqit45kLV3ZNki1qTeJCjD5xKq8n\n" +
        "wiDpQsjjEvRzQT7qQWs1qgLGuR5GU+XKdH5B1VtocMw=\n"

    await runApiTest(failures, 'MYMPD_API_SCRIPT_VERIFY_SIG', {
        "script": "return \"test\"",
        "signature": sig
    }, 'Get script');

    await runApiTest(failures, 'MYMPD_API_SCRIPT_RM', {
        "script": "api-test-script"
    }, 'List scripts');

    return testResult(failures);
}

apiTests.push(testScript);
