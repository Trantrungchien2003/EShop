import { existsSync, readdirSync } from "node:fs";

import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import checkFile from "eslint-plugin-check-file";
import { defineConfig, globalIgnores } from "eslint/config";

const features = existsSync("./features")
  ? readdirSync("./features", { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  : [];

// Layering from system-requirements.en.md: app -> features -> components -> lib.
const restrictedPaths = [
  { target: "./lib", from: ["./app", "./features", "./components"] },
  { target: "./components", from: ["./app", "./features"] },
  { target: "./features", from: "./app" },
  ...features.map((feature) => ({
    target: `./features/${feature}`,
    from: "./features",
    except: [`./${feature}`],
    message: "A feature must not import another feature.",
  })),
];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "check-file": checkFile },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        { "**/*.{ts,tsx}": "KEBAB_CASE" },
        { ignoreMiddleExtensions: true },
      ],
      "check-file/folder-naming-convention": [
        "error",
        {
          "app/**/": "NEXT_JS_APP_ROUTER_CASE",
          "{components,features,hooks,lib}/**/": "KEBAB_CASE",
        },
      ],
      "import/no-restricted-paths": ["error", { zones: restrictedPaths }],
      // The strict formats reject capitalized acronyms: userId, not userID.
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: ["variable", "function"],
          format: ["strictCamelCase", "StrictPascalCase"],
        },
        // Next.js finds route handlers by these names.
        {
          selector: "function",
          filter: { regex: "^(GET|POST|PUT|PATCH|DELETE)$", match: true },
          format: null,
        },
        {
          selector: "variable",
          modifiers: ["const", "global"],
          format: ["strictCamelCase", "StrictPascalCase", "UPPER_CASE"],
        },
        {
          selector: "parameter",
          format: ["strictCamelCase", "StrictPascalCase"],
          leadingUnderscore: "allow",
        },
        { selector: "typeLike", format: ["StrictPascalCase"] },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
