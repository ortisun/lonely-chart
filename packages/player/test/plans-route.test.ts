import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import { planFile } from "../src/plans-route.ts";

// A repository with a plan, a document, a plan outside it, and links that lead out.
const outside = mkdtempSync(join(tmpdir(), "lonely-chart-outside-"));
writeFileSync(join(outside, "secret.plan.json"), "{}");
const repository = mkdtempSync(join(tmpdir(), "lonely-chart-repository-"));
mkdirSync(join(repository, "story"));
writeFileSync(join(repository, "story", "document.plan.json"), "{}");
writeFileSync(join(repository, "story", "document.lcl"), "lcl: 1.0\n");
symlinkSync(join(outside, "secret.plan.json"), join(repository, "link.plan.json"));
symlinkSync(outside, join(repository, "folder-link"));
mkdirSync(join(repository, "folder.plan.json"));

describe("the route of plans of the development server", () => {
  test("gives a plan of the repository", async () => {
    expect(await planFile(repository, "/story/document.plan.json")).toMatch(/story[/\\]document\.plan\.json$/);
    expect(await planFile(repository, "/story/document.plan.json?t=1")).toBeDefined();
  });

  test.each([
    ["a path that climbs out", "/../../etc/passwd"],
    ["a climb written with %2f", "/..%2f..%2f..%2fetc%2fpasswd"],
    ["a climb to a plan outside", `/../${outside.split(/[/\\]/).at(-1)}/secret.plan.json`],
    ["a file that is not a plan", "/story/document.lcl"],
    ["a link to a plan outside", "/link.plan.json"],
    ["a plan through a folder link", "/folder-link/secret.plan.json"],
    ["a folder named like a plan", "/folder.plan.json"],
    ["a file that does not exist", "/story/missing.plan.json"],
    ["a path that is not valid percent-encoding", "/%E0%A4%A.plan.json"],
  ])("refuses %s", async (_, wanted) => {
    expect(await planFile(repository, wanted)).toBeUndefined();
  });
});
