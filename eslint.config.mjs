import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/refs": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Capacitor mobile app (generated/minified files)
    "mobile/**",
    // Node build scripts — CommonJS, run outside the bundler, so the
    // browser/Next rules here flag `require` and friends as undefined.
    "scripts/**",
    // Agent skills scripts and external tooling
    ".agents/**",
    "skills/**",
    "api-tests/**",
    "day1/**",
    "supabase/**",
    "tests/**",
  ]),
]);

export default eslintConfig;
