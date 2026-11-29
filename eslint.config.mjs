import js from "@eslint/js";
import globals from "globals";

export default [
    { ignores: ["node_modules/**"] },
    js.configs.recommended,
    {
        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            globals: {
                ...globals.browser,
                ...globals.webextensions,
            },
        },
        rules: {
            eqeqeq: "error",
            "no-unused-vars": ["error", { args: "none" }],
        },
    },
];
