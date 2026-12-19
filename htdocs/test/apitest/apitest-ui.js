"use strict";
/* global document, apiTests, runApiTests */
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@jcgames.de>
 https://github.com/jcorporation/mympd
*/

let counter = 0;
let testsRunning = false;


/**
 * Toggles request and response details for a test result row.
 * @param {HTMLElement} target Element within the clicked row.
 * @returns {void}
 */
function showDetails(target) {
    const row = target.closest('tr');
    row.querySelector('.myMPDrequest').classList.toggle('d-none');
    row.querySelector('.myMPDresponse').classList.toggle('myMPDresponseHide');
}

/**
 * Updates the visible request, check, and caught-error counters.
 * @param {object} stats Current shared runner counters.
 * @returns {void}
 */
function updateTestCount(stats) {
    const checks = stats.checksPassed + stats.checksFailed;
    const summary = document.getElementById('testCount');
    summary.replaceChildren();
    const counters = [
        ['Requests: ' + stats.requests, 'text-bg-secondary'],
        ['Valid: ' + stats.requestOk, 'text-bg-success'],
        ['Invalid: ' + stats.requestInvalid, 'text-bg-warning'],
        ['Errors: ' + stats.requestErrors, 'text-bg-danger'],
        ['Checks: ' + checks, 'text-bg-secondary'],
        ['Passed: ' + stats.checksPassed, 'text-bg-success'],
        ['Failed: ' + stats.checksFailed, 'text-bg-danger'],
    ];
    for (const [label, color] of counters) {
        const badge = document.createElement('span');
        badge.classList.add("badge", "me-1", color);
        badge.textContent = label;
        summary.appendChild(badge);
    }
}

/**
 * Adds one API request result row.
 * @param {object} result Request result event from the shared runner.
 * @returns {void}
 */
function renderRequestResult(result) {
    counter++;
    const row = document.createElement('tr');
    const countCell = document.createElement('td');
    countCell.className = 'myMPDcounter';
    countCell.textContent = String(counter);
    countCell.addEventListener('click', (event) => showDetails(event.currentTarget));

    const testCell = document.createElement('td');
    testCell.textContent = result.test + ' / ' + result.description;
    const method = document.createElement('small');
    method.className = 'd-block';
    method.textContent = result.request.method;
    const requestDetails = document.createElement('div');
    requestDetails.className = 'myMPDrequest d-none';
    requestDetails.textContent = JSON.stringify(result.request);
    testCell.append(method, requestDetails);

    const durationCell = document.createElement('td');
    durationCell.className = 'text-end';
    durationCell.textContent = result.duration + ' ms';

    const responseCell = document.createElement('td');
    const responseDetails = document.createElement('div');
    responseDetails.className = 'myMPDresponse myMPDresponseHide';
    responseDetails.textContent = result.response;
    responseCell.appendChild(responseDetails);

    row.append(countCell, testCell, durationCell, responseCell);
    let color = result.state === 'ok' ? 'green' : result.state === 'invalid' ? 'yellow' : 'red';
    if (result.check === true) {
        color = 'green';
    }
    else if (result.check === false) {
        color = 'red';
    }
    durationCell.style.backgroundColor = color;
    document.querySelector('tbody').appendChild(row);
    document.getElementById('testProgress').textContent =
        'Completed ' + JSON.stringify(result.request);
}

/**
 * Adds a category heading to the visible report.
 * @param {string} testName Category name.
 * @returns {void}
 */
function renderCategoryStart(testName) {
    const row = document.createElement('tr');
    row.classList.add("myMPDtestCategoryStart");
    row.dataset.testName = testName;
    const cell = document.createElement('td');
    cell.className = 'myMPDtestCategoryStart';
    cell.colSpan = 4;
    const heading = document.createElement('h4');
    heading.textContent = testName;
    cell.appendChild(heading);
    row.appendChild(cell);
    document.querySelector('tbody').appendChild(row);
}

/**
 * Adds the final pass/fail result for a category.
 * @param {{name: string, rc: boolean, msg: string}} category Category result.
 * @returns {void}
 */
function renderCategoryComplete(category) {
    const color = category.rc ? 'green' : 'red';
    for (const heading of document.querySelectorAll('tr.myMPDtestCategoryStart')) {
        if (heading.dataset.testName === category.name) {
            heading.style.backgroundColor = color;
            break;
        }
    }
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.className = 'myMPDtestCategory';
    cell.colSpan = 4;
    cell.textContent = category.name + ': ' + category.msg;
    row.appendChild(cell);
    row.style.backgroundColor = color;
    document.querySelector('tbody').appendChild(row);
}

/**
 * Enables or disables API test selection controls.
 * @param {boolean} enabled Whether controls should be enabled.
 * @returns {void}
 */
function setTestSelectionEnabled(enabled) {
    document.querySelectorAll('#testCategories input[type="checkbox"]').forEach((input) => {
        input.disabled = !enabled;
    });
    document.getElementById('runSelectedTests').disabled = !enabled;
    document.getElementById('selectAllTests').disabled = !enabled;
    document.getElementById('clearTestSelection').disabled = !enabled;
}

/**
 * Populates the category selector and wires its controls.
 * @returns {void}
 */
function initializeTestSelection() {
    const container = document.getElementById('testCategories');
    for (let i = 0; i < apiTests.length; i++) {
        const checkbox = document.createElement('input');
        checkbox.className = 'check';
        checkbox.type = 'checkbox';
        checkbox.value = i;

        const name = document.createElement('span');
        name.className = 'm-0';
        name.textContent = apiTests[i].name;

        const label = document.createElement('label');
        label.className = 'd-flex align-items-center gap-2';
        label.append(checkbox, name);

        const col = document.createElement('div');
        col.className = 'col-6 sm:col-4 md:col-3 lg:col-2';
        col.appendChild(label);
        container.appendChild(col);
    }

    document.getElementById('selectAllTests').addEventListener('click', () => {
        container.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
            checkbox.checked = true;
        });
    });
    document.getElementById('clearTestSelection').addEventListener('click', () => {
        container.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
            checkbox.checked = false;
        });
    });
    document.getElementById('runSelectedTests').addEventListener('click', main);
}

/**
 * Runs the selected API test categories and renders the shared runner results.
 * @returns {Promise<void>}
 */
async function main() {
    if (testsRunning) {
        return;
    }
    const selectedTests = Array.from(document.querySelectorAll('#testCategories input[type="checkbox"]'))
        .filter((checkbox) => checkbox.checked)
        .map((checkbox) => apiTests[Number(checkbox.value)]);
    if (selectedTests.length === 0) {
        document.getElementById('testRunStatus').textContent = 'Select at least one test category.';
        return;
    }

    testsRunning = true;
    setTestSelectionEnabled(false);
    document.querySelector('tbody').innerHTML = '';
    counter = 0;
    document.getElementById('testRunStatus').textContent = 'Running selected test categories...';

    const reporter = {
        onRequestStart: (request) => {
            document.getElementById('testProgress').textContent = 'Running ' + JSON.stringify(request);
        },
        onRequest: renderRequestResult,
        onStats: updateTestCount,
        onCategoryStart: renderCategoryStart,
        onCategoryComplete: renderCategoryComplete,
        onComplete: (summary) => {
            document.getElementById('testRunStatus').textContent = summary.success
                ? 'Finished: all selected test categories passed.'
                : 'Finished: one or more test categories failed.';
        }
    };
    try {
        await runApiTests(selectedTests, reporter);
    }
    finally {
        document.getElementById('testProgress').textContent = '';
        setTestSelectionEnabled(true);
        testsRunning = false;
    }
}

initializeTestSelection();
