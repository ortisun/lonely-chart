// React stays in the studio (decision record 16): the runtime, the renderer, the player and
// the compiler's package neither depend on React nor import it or the design system, and the
// offline player carries none of it. The showroom alone reads the design system and the
// studio, as markup rendered when it is built and as their style sheets.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { describe, expect, test } from "vitest";

const packages = resolve(import.meta.dirname, "../..");
const KEPT = ["visual-runtime", "renderer-svg", "player", "compiler"];
const STUDIO = /^(react|react-dom|react-aria-components|lucide-react|@lonely-chart\/design-system|@lonely-chart\/editor|@lonely-chart\/studio)(\/|$)/;

/** The source files of a package, every `.ts` and `.tsx` under `src/`. */
function sources(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** The modules a file imports, from its `import` and `export ... from` lines. */
function imports(file: string): string[] {
  const text = readFileSync(file, "utf8");
  return [...text.matchAll(/^\s*(?:import|export)\b[^;]*?from\s+"([^"]+)"|^\s*import\s+"([^"]+)"/gm)].map((match) => (match[1] ?? match[2]) as string);
}

describe("the boundary of the studio", () => {
  test.each(KEPT)("%s depends on no package of the studio", (name) => {
    const manifest = JSON.parse(readFileSync(join(packages, name, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    expect(Object.keys(manifest.dependencies ?? {}).filter((dependency) => STUDIO.test(dependency))).toEqual([]);
  });

  test.each(KEPT)("%s imports no package of the studio, apart from what builds the showroom", (name) => {
    const allowed = (file: string) => {
      const path = relative(join(packages, name), file);
      return name === "player" && (path === "src/showroom-main.ts" || path === "src/studio-controls.ts" || path === "src/showroom/studio.ts" || path === "src/env.d.ts");
    };
    const found = sources(join(packages, name, "src"))
      .filter((file) => !allowed(file))
      .flatMap((file) => imports(file).filter((module) => STUDIO.test(module)).map((module) => `${relative(packages, file)}: ${module}`));
    expect(found).toEqual([]);
  });

  test("the showroom takes from the design system and the studio only their markup, their style sheets and the code view", () => {
    const main = imports(join(packages, "player/src/showroom-main.ts")).filter((module) => STUDIO.test(module));
    expect(main).toEqual(["@lonely-chart/studio/code", "@lonely-chart/studio/picture", "@lonely-chart/design-system/styles.css", "@lonely-chart/studio/shell.css", "@lonely-chart/studio/code.css", "@lonely-chart/studio/home.css"]);
    // The code view is CodeMirror and the studio's plain TypeScript: no React reaches the page.
    const code = imports(join(packages, "../apps/studio/src/code.ts"));
    expect(code.filter((module) => /^react|\.tsx$/.test(module))).toEqual([]);
    expect(imports(join(packages, "../apps/studio/src/picture.ts")).filter((module) => /^react|\.tsx$/.test(module))).toEqual([]);
    const tiles = imports(join(packages, "player/src/showroom/studio.ts"));
    expect(readFileSync(join(packages, "player/src/showroom/studio.ts"), "utf8")).toContain('import type { RenderedSpecimen }');
    expect(tiles.filter((module) => STUDIO.test(module))).toEqual(["@lonely-chart/design-system/specimens"]);
  });
});
