import globals from "globals";
import pluginJs from "@eslint/js";
import pluginJsdoc from "eslint-plugin-jsdoc";

export default [
    pluginJs.configs.recommended,
    pluginJsdoc.configs['flat/recommended-typescript-flavor'],
    {
        rules: {
            "jsdoc/ts-ban-ts-comment": "off"
        }
    },
    {
        ignores: [
            "htdocs/js/bootstrap.js"
        ]
    },
    {
        files: [
            "htdocs/sw.js",
            "release/htdocs/js/mympd.js"
        ],
        plugins: {
            jsdoc: pluginJsdoc
        },
        linterOptions: {
            reportUnusedDisableDirectives: "off"
        },
        languageOptions: {
            sourceType: "script",
            globals: {
                ...globals.browser,
                "Atomics": "readonly",
                "SharedArrayBuffer": "readonly",
                "MympdBootstrap": true,
                "i18n": true,
                "MediaMetadata": true
            }
        },
        rules: {
            "block-scoped-var": "error",
            "camelcase": "error",
            "default-case": "error",
            "default-case-last": "error",
            "eqeqeq": [ "error", "always", {
                "null": "ignore"
            }],
            "semi": [ 2, "always"],
            "no-alert": "error",
            "no-caller": "error",
            "no-console": "off",
            "no-eq-null": "error",
            "no-eval": "error",
            "no-implied-eval": "error",
            "no-invalid-this": "error",
            "no-restricted-globals": "error",
            "no-restricted-properties": "error",
            "no-return-assign": "error",
            "no-self-compare": "error",
            "no-shadow": "error",
            "no-shadow-restricted-names": "error",
            "no-useless-concat": "error",
            "no-var": "error",
            "prefer-const": "error",
            "jsdoc/check-syntax": 1,
            "jsdoc/reject-function-type": 0,
            "jsdoc/reject-any-type": 0,
            "jsdoc/newline-after-description": "off",
            "jsdoc/no-blank-block-descriptions": 1,
            "jsdoc/no-defaults": 1,
            "jsdoc/no-undefined-types": [ "warn", {
                "definedTypes": [
                    "ChildNode",
                    "ParentNode"
                ]
            }],
            "jsdoc/require-returns": [ "error", {
                "forceRequireReturn": true
            }],
            "jsdoc/ts-ban-ts-comment": "off"
        }
    },
    {
        files: [
            "release/htdocs/sw.min.js",
            "release/htdocs/js/mympd.min.js",
            "release/htdocs/js/i18n.min.js"
        ],
        linterOptions: {
            reportUnusedDisableDirectives: "off"
        },
        languageOptions: {
            sourceType: "script",
            globals: {
                ...globals.browser,
                "Atomics": "readonly",
                "SharedArrayBuffer": "readonly",
                "MympdBootstrap": true,
                "i18n": true,
                "MediaMetadata": true,
                "openRPCschema": true,
                "ligatures": true
            },
        },
        rules: {
            "block-scoped-var": "error",
            "camelcase": "error",
            "default-case-last": "error",
            "eqeqeq": [ "error", "always", {
                "null": "ignore"
            }],
            "no-alert": "error",
            "no-caller": "error",
            "no-console": "off",
            "no-empty": "off",
            "no-eq-null": "error",
            "no-eval": "error",
            "no-fallthrough": "off",
            "no-implied-eval": "error",
            "no-invalid-this": "error",
            "no-redeclare": [ "error", {
                "builtinGlobals": false
            }],
            "no-restricted-globals": "error",
            "no-restricted-properties": "error",
            "no-return-assign": "error",
            "no-self-compare": "error",
            "no-shadow": "error",
            "no-shadow-restricted-names": "error",
            "no-unused-vars": "off",
            "no-useless-concat": "off",
            "no-var": "error",
            "prefer-const": "error",
            "jsdoc/require-jsdoc": "off",
            "jsdoc/reject-function-type": "off",
            "jsdoc/reject-any-type": "off"
        }
    },
    {
        files: [
            "htdocs/js/**/*.js"
        ],
        linterOptions: {
            reportUnusedDisableDirectives: "off"
        },
        languageOptions: {
            sourceType: "script",
            globals: {
                ...globals.browser,
                "i18n": "readonly",
                "LUAfunctions": "readonly",
                "MediaMetadata": "readonly",
                "openRPCschema": "writable",
                "ligatures": "readonly"
            }
        },
        rules: {
            // Cross-file globals are checked on the generated combined application bundle.
            "no-undef": "off",
            "no-unused-vars": [ "error", {
                vars: "local"
            }],
            "no-redeclare": [ "error", {
                builtinGlobals: false
            }],
            "jsdoc/reject-function-type": "off",
            "jsdoc/reject-any-type": "off",
            "jsdoc/ts-ban-ts-comment": "off"
        }
    },
    {
        files: [
            "release/htdocs/js/mympd.js",
            "release/htdocs/js/mympd.min.js"
        ],
        rules: {
            // The combined bundle contains vendored Bootstrap code ignored by source linting.
            "no-eq-null": "off"
        }
    },
    {
        files: [
            "htdocs/test/unit/**/*.test.js",
            "htdocs/test/unit/helpers/**/*.js"
        ],
        languageOptions: {
            sourceType: "commonjs",
            globals: {
                ...globals.node
            }
        }
    },
    {
        files: [
            "htdocs/test/**/*.js"
        ],
        languageOptions: {
            sourceType: "script",
            globals: {
                ...globals.browser,
                "apiTests": "writable",
                "blns": "readonly",
                "checkReturnedEntities": "readonly",
                "comparePlaylists": "readonly",
                "createPlaylist": "readonly",
                "deleteAllPlaylists": "readonly",
                "elCreateText": "readonly",
                "escapeHTML": "readonly",
                "fmtDate": "readonly",
                "getOpenRPCSchemaExample": "readonly",
                "getPlaylist": "readonly",
                "getTimestamp": "readonly",
                "i18n": "readonly",
                "loadOpenRPCschema": "readonly",
                "openRPCschema": "writable",
                "recordAssertion": "readonly",
                "results": "readonly",
                "runApiMethodTests": "readonly",
                "runApiTest": "readonly",
                "settings": "readonly",
                "testConfig": "writable",
                "testResult": "readonly"
            }
        },
        rules: {
            "no-redeclare": [ "error", {
                builtinGlobals: false
            }],
            "jsdoc/no-undefined-types": [ "warn", {
                definedTypes: [
                    "ApiRequestResult",
                    "ApiResponseCheck",
                    "ApiTestCategoryResult"
                ]
            }]
        }
    }
];
