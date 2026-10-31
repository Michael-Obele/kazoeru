import tailwindcss from "@tailwindcss/vite";
import adapter from "@sveltejs/adapter-netlify";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig({
  plugins: lazyPlugins(() => [
    tailwindcss(),
    sveltekit({
      // Remote functions back every mutation; see src/lib/remote.
      experimental: { remoteFunctions: true },
      compilerOptions: {
        experimental: { async: true },
        // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
      },
      // SvelteKit 3 takes vite-plugin-svelte options at the top level, no `vitePlugin` key.
      inspector: {
        toggleKeyCombo: "alt-x",
        showToggleButton: "active",
        toggleButtonPos: "bottom-left",
      },
      adapter: adapter(),
    }),
  ]),
});
