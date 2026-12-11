"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

/**
 * Smoke tests API methods in the webradio category with their documented examples.
 * @returns {Promise<ApiTestCategoryResult>} Test outcome and failure details.
 */
async function testWebradioFavorite() {
    const failures = [];

    let favorites = await runApiTest(failures, 'MYMPD_API_WEBRADIO_FAVORITE_SEARCH', {
        "offset": 0,
        "limit": 1000,
        "expression": "",
        "sort": "Name",
        "sortdesc": false
    }, 'List webradio favorites');

    for (const favorite of favorites.obj.result.data) {
        if (favorite.Name === 'api-test-webradio-favorite') {
            await runApiTest(failures, 'MYMPD_API_WEBRADIO_FAVORITE_RM', {
                "names": ["api-test-webradio-favorite"]
            }, 'Delete webradio favorite');
            break;
        }
    }

    await runApiTest(failures, 'MYMPD_API_WEBRADIO_FAVORITE_SAVE', {
        "name": "api-test-webradio-favorite",
        "streamUri": "https://api-test-webradio-favorite/play.mp3",
        "oldName": "",
        "genres": [
          "Pop",
          "Rock"
        ],
        "image": "http://www.swr.de/streampic.jpg",
        "homepage": "http://swr1.de",
        "country": "Germany",
        "languages": [
          "German"
        ],
        "region": "Bayern",
        "description": "Short description",
        "codec": "MP3",
        "bitrate": 128
    }, 'Save webradio favorite');

    await runApiTest(failures, 'MYMPD_API_WEBRADIO_FAVORITE_GET_BY_NAME', {
        "name": "api-test-webradio-favorite"
    }, 'Get webradio favorite by name');

    await runApiTest(failures, 'MYMPD_API_WEBRADIO_FAVORITE_GET_BY_URI', {
        "uri": "https://api-test-webradio-favorite/play.mp3"
    }, 'Get webradio favorite by name');

    favorites = await runApiTest(failures, 'MYMPD_API_WEBRADIO_FAVORITE_SEARCH', {
        "offset": 0,
        "limit": 50,
        "expression": "",
        "sort": "Name",
        "sortdesc": false
    }, 'List webradio favorites');

    for (const favorite of favorites.obj.result.data) {
        if (favorite.Name === 'api-test-webradio-favorite') {
            await runApiTest(failures, 'MYMPD_API_WEBRADIO_FAVORITE_RM', {
                "names": ["api-test-webradio-favorite"]
            }, 'Delete webradio favorite');
            break;
        }
    }

    return testResult(failures);
}

apiTests.push(testWebradioFavorite);
