import { defineConfig } from "vite-plus";

// Generated shadcn-svelte primitives. The CLI writes these files, so format and
// lint must not touch them: `vp check --fix` would rewrite generated code, and
// the shadcn-svelte barrel files re-export types that only the Svelte language
// tooling resolves, which makes a plain tsc pass report them as missing.
const generated = ["apps/web/src/lib/components/ui/**"];

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    ignorePatterns: generated,
  },
  lint: {
    ignorePatterns: generated,
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
});
