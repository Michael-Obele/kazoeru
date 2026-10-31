// The `#lib` alias maps here (see `imports` in package.json), so this barrel is
// what a bare `import … from "#lib"` resolves to. Keep it to widely used helpers.
export { cn } from "./utils.js";
