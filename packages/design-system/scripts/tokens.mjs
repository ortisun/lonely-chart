// Write the tokens of both themes as CSS variables, `src/tokens.css`, which the controls of the
// studio read: every token of `libraries/themes/`, by its path, so `color.text.default` is
// `--lc-color-text-default`. The light theme is the default; the dark one applies when the
// system asks for it, and a class forces either. With `--check`, it writes nothing and fails
// when the file differs from what the tokens give.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { cssOfThemes } from "../src/tokens.ts";

const here = import.meta.dirname;
const themes = resolve(here, "../../../libraries/themes");
const target = resolve(here, "../src/tokens.css");
const read = (name) => JSON.parse(readFileSync(resolve(themes, name, "tokens.json"), "utf8"));
const css = cssOfThemes(read("light"), read("dark"));

if (process.argv.includes("--check")) {
  const current = readFileSync(target, "utf8");
  if (current !== css) {
    console.error("packages/design-system/src/tokens.css differs from the tokens of libraries/themes/. Run `pnpm tokens` and commit the result.");
    process.exit(1);
  }
} else {
  writeFileSync(target, css);
  console.log("Wrote packages/design-system/src/tokens.css.");
}
