import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, test } from "vitest";

import { ADOBE_NOTICE } from "../../renderer-svg/src/core-fonts.ts";
import { assetNotices, bundledPackages, compilerNotices, noticesComment, readNotice } from "../src/notices.ts";

const repository = resolve(import.meta.dirname, "../../..");

describe("the notices of what a built page bundles", () => {
  test("finds the package of each bundled module, scoped or not, inside the store of pnpm", () => {
    const ids = [
      "/r/node_modules/.pnpm/d3-color@3.1.1/node_modules/d3-color/src/color.js",
      "/r/node_modules/.pnpm/d3-color@3.1.1/node_modules/d3-color/src/math.js",
      "/r/node_modules/.pnpm/@mathjax+src@4.1.3/node_modules/@mathjax/src/mjs/core/Tree.js",
      "/r/packages/visual-runtime/src/index.ts",
      "\0virtual:golden-stories",
    ];
    expect(bundledPackages(ids)).toEqual([
      "/r/node_modules/.pnpm/@mathjax+src@4.1.3/node_modules/@mathjax/src",
      "/r/node_modules/.pnpm/d3-color@3.1.1/node_modules/d3-color",
    ]);
  });

  test("reads the name, version, license and license text of a package", () => {
    const notice = readNotice(resolve(repository, "node_modules/.pnpm/d3-color@3.1.1/node_modules/d3-color"));
    expect(notice).toMatchObject({ name: "d3-color", version: "3.1.1", license: "ISC" });
    expect(notice.text).toContain("Copyright");
  });

  test("refuses a package that gives no license file, so that nothing ships without its notice", () => {
    expect(() => readNotice(resolve(repository, "packages/player/test"))).toThrow("has no license file");
  });

  test("gives a recorded package without a license file the text of the package it names", () => {
    const store = resolve(repository, "node_modules/.pnpm");
    const font = resolve(store, "@mathjax+mathjax-newcm-font@4.1.3/node_modules/@mathjax/mathjax-newcm-font");
    const mathjax = resolve(store, "@mathjax+src@4.1.3/node_modules/@mathjax/src");
    const notice = readNotice(font, [font, mathjax]);
    expect(notice).toMatchObject({ name: "@mathjax/mathjax-newcm-font", license: "Apache-2.0" });
    expect(notice.text).toContain("carries no license file");
    expect(notice.text).toContain("Apache License");
    expect(() => readNotice(font, [font])).toThrow("has no license file");
  });

  test("writes one notice for each package, the product first, as the body of an HTML comment", () => {
    const product = { name: "lonely-chart", version: "", license: "MIT", text: "MIT License, Copyright P" };
    const comment = noticesComment(product, [
      { name: "z-lib", version: "1.0.0", license: "MIT", text: "Copyright Z" },
      { name: "a-lib", version: "2.0.0", license: "ISC", text: "Copyright A" },
    ]);
    expect(comment.startsWith("lonely-chart (MIT)\n\nMIT License, Copyright P")).toBe(true);
    expect(comment.indexOf("a-lib 2.0.0 (ISC)")).toBeLessThan(comment.indexOf("z-lib 1.0.0 (MIT)"));
    expect(comment).toContain("Copyright A");
    expect(noticesComment(product, [])).toBe("lonely-chart (MIT)\n\nMIT License, Copyright P");
    expect(() => noticesComment(product, [{ name: "x", version: "1", license: "MIT", text: "a --> b" }])).toThrow("would end the comment");
  });

  test("are in the offline file that build --html writes, for the product and for every bundled package", () => {
    const template = readFileSync(resolve(repository, "apps/cli/assets/offline-player.html"), "utf8");
    expect(template).toContain("lonely-chart (MIT)\n\nMIT License");
    expect(template).toContain("d3-color 3.1.1 (ISC)");
    expect(template).toContain("Copyright 2010-2026 Mike Bostock");
    // The widths of Helvetica that center the labels of a PDF, with Adobe's paragraph unmodified.
    expect(template).toContain("Adobe Core 14 AFM font metrics (Adobe AFM notice)");
    expect(template).toContain(ADOBE_NOTICE);
  });

  test("carry the license of every asset set that asks for its text, in the offline file and the studio", () => {
    const notices = assetNotices(repository);
    expect(notices.map((notice) => `${notice.name} ${notice.version} (${notice.license})`)).toEqual([
      "lonely-chart/aws 0.1.0 (LicenseRef-Trademark)",
      "lonely-chart/azure 0.1.0 (LicenseRef-Trademark)",
      "lonely-chart/brands 0.1.0 (LicenseRef-Trademark)",
      "lonely-chart/gcp 0.1.0 (LicenseRef-Trademark)",
      "lonely-chart/icons 0.1.0 (MIT)",
      "lonely-chart/logos 0.1.0 (LicenseRef-Trademark)",
      "lonely-chart/messaging 0.1.0 (Apache-2.0)",
    ]);
    expect(notices.find((notice) => notice.name === "lonely-chart/icons")?.text).toMatch(/^MIT License\n\nCopyright \(c\) 2020-2026 Paweł Kuna/);
    for (const file of ["apps/cli/assets/offline-player.html", "apps/cli/assets/studio/worker.js"]) {
      const text = readFileSync(resolve(repository, file), "utf8");
      for (const notice of notices) expect(text, file).toContain(`${notice.name} ${notice.version} (${notice.license})\n\n${notice.text}`);
    }
  });

  test("gives the notice of each crate linked into the compiler's module, not of the macros that build it", () => {
    const notices = compilerNotices(repository);
    const names = notices.map((notice) => notice.name);
    expect(names).toContain("serde_json");
    expect(names).toContain("schemars");
    // A procedural macro runs while the module is built and is not inside it; the workspace's own crates carry the product's notice.
    expect(names).not.toContain("serde_derive");
    expect(names).not.toContain("lcl");
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    // A crate offered under MIT or Apache-2.0 gives the text of MIT, the license it is used under.
    expect(notices.find((notice) => notice.name === "serde_json")?.text).toMatch(/^Permission is hereby granted|MIT/);
    const template = readFileSync(resolve(repository, "apps/cli/assets/offline-player.html"), "utf8");
    for (const notice of notices) expect(template).toContain(`\n\n${notice.name} ${notice.version} (${notice.license})\n`);
  });
});
