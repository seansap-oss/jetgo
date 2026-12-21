import globals from "globals";
import react from "eslint-plugin-react";
export default [
  {
    files: ["**/*.{js,jsx,mjs}"],
    languageOptions: {
      globals: globals.node,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { react },
    rules: {
      "no-undef": "error",
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "react/jsx-no-undef": "error",
    },
  },
  {
    files: ["web/src/**", "modules/**"],
    languageOptions: { globals: globals.browser },
  },
];
