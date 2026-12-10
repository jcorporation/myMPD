var apiTests = [];

/**
 * The testConfig object can be configured in apitest-config.js or by the CLI adapter.
 */
var testConfig = {
    apiURL: '',
    pin: '',
    mountURL: ''
};

Object.assign(globalThis, {
    apiTests: apiTests,
    testConfig: testConfig
});
