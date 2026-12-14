import { describe, expect, inject, test } from "vitest";

import type { Evidence, Plan, Repository } from "@lonely-chart/contracts";
import { PlanIndex, detailsOf, evidenceOf, pathTo, sourceLink } from "../src/index.ts";

const REVISION = "076d833c88aebe2da6ed245dddd7b36daf2badcd";
const plan = JSON.parse(inject("plans")["evidence"] as string) as Plan;
const index = new PlanIndex(plan);
const repository = (url: string | null, root: string | null = null): Repository => ({ id: "shop", revision: REVISION, url, root });
const record = (fields: Partial<Evidence> = {}): Evidence => ({ id: "pay", kind: "source", claim: "source-backed", repository: "shop", path: "src/pay.ts", ...fields });

describe("what an entity rests on", () => {
  test("lists the records an entity cites, in its order, in words", () => {
    const story = index.story("a-payment-is-captured");
    const path = pathTo(story, "captured") as string[];
    const details = detailsOf(index, { story: story.id, path, timeMs: 0 }, "capture");
    expect(details.evidence.map((line) => [line.cited, line.what, line.path, line.repository, line.revision, line.note])).toEqual([
      ["Cited as source-backed", "capturePayment, lines 58 to 65", "src/payments.ts", "The payment platform", "076d833", null],
      ["Cited as documented", "POST /payments/{id}/capture", "openapi.json", "The payment platform", "076d833", null],
      ["Cited as unverified", "a captured payment cannot be captured again", "test/payments.test.ts", "The payment platform", "076d833", "Read in the file, not run."],
    ]);
    expect(details.evidence[0]?.link).toEqual({
      href: `https://github.com/ortisun/lonely-chart/blob/${REVISION}/examples/repositories/payment-platform/src/payments.ts#L58-L65`,
      host: "github.com",
    });
    expect(details.evidence[1]?.link?.href).toBe(`https://github.com/ortisun/lonely-chart/blob/${REVISION}/examples/repositories/payment-platform/openapi.json`);
  });

  test("says what a capture saw: the element on its page, what it sent, and what the picture shows", () => {
    const capture = (fields: Partial<Evidence>) => {
      const own = new PlanIndex({
        ...plan,
        repositories: [repository("https://github.com/acme/shop")],
        evidence: [record({ kind: "capture", claim: "observed", path: "src/page.ts", image: "generated/captures/root.png", route: "GET /", ...fields })],
      });
      return evidenceOf(own, ["pay"])[0];
    };
    const pay = capture({ selector: '[data-test="pay"]', region: [864, 859, 832, 81], requests: ["POST /payments", "POST /payments/{id}/capture"] });
    expect(pay?.cited).toBe("Cited as observed");
    expect(pay?.what).toBe('[data-test="pay"] on GET /, which sent POST /payments, then POST /payments/{id}/capture');
    expect(pay?.capture).toEqual({
      image: "generated/captures/root.png",
      route: "GET /",
      selector: '[data-test="pay"]',
      region: [864, 859, 832, 81],
      requests: ["POST /payments", "POST /payments/{id}/capture"],
      description: 'The page GET / as a browser saw it, with the element [data-test="pay"] outlined.',
    });
    // A capture points at a picture beside the story, not at a line on a host.
    expect(pay?.link).toBeNull();
    const page = capture({});
    expect(page?.what).toBe("The page GET /");
    expect(page?.capture?.region).toBeNull();
    expect(page?.capture?.description).toBe("The page GET / as a browser saw it.");
    expect(evidenceOf(index, plan.evidence.map((each) => each.id)).every((line) => line.capture === null)).toBe(true);
  });

  test("says a record is cited, never that it is verified", () => {
    const words = plan.evidence.flatMap((each) => evidenceOf(index, [each.id]).map((line) => line.cited));
    expect(words.every((word) => word.startsWith("Cited as "))).toBe(true);
    expect(words.join(" ")).not.toMatch(/verified(?<!unverified)/);
  });

  test("names a symbol alone, a line alone, the names of a test, and a document", () => {
    const words = (fields: Partial<Evidence>) => {
      const own = new PlanIndex({ ...plan, repositories: [repository(null)], evidence: [record(fields)] });
      return evidenceOf(own, ["pay"])[0];
    };
    expect(words({ symbol: "Store.save" })?.what).toBe("Store.save");
    expect(words({ lines: [7, 7] })?.what).toBe("line 7");
    expect(words({ kind: "test", claim: "unverified", test: ["payments", "capture", "twice"] })?.what).toBe("payments › capture › twice");
    expect(words({ kind: "document", claim: "documented", path: "README.md" })?.what).toBe("README.md");
    expect(words({ stale: "1a2b3c4d5e6f1a2b3c4d5e6f1a2b3c4d5e6f1a2b" })?.stale).toBe("Held last at 1a2b3c4");
    expect(words({})?.link).toBeNull();
  });

  test("leaves out an identifier the plan has no record for", () => {
    expect(evidenceOf(index, ["nothing", "capture-source"]).map((line) => line.id)).toEqual(["capture-source"]);
  });
});

describe("a link to the place", () => {
  test("knows the form of GitHub, GitLab and Codeberg", () => {
    const lines = record({ lines: [3, 9] });
    expect(sourceLink(repository("https://github.com/acme/shop"), lines)?.href).toBe(`https://github.com/acme/shop/blob/${REVISION}/src/pay.ts#L3-L9`);
    expect(sourceLink(repository("https://gitlab.com/acme/tools/shop"), lines)?.href).toBe(`https://gitlab.com/acme/tools/shop/-/blob/${REVISION}/src/pay.ts#L3-9`);
    expect(sourceLink(repository("https://codeberg.org/acme/shop"), lines)?.href).toBe(`https://codeberg.org/acme/shop/src/commit/${REVISION}/src/pay.ts#L3-L9`);
    expect(sourceLink(repository("https://github.com/acme/shop.git/"), record({ lines: [4, 4] }))?.href).toBe(`https://github.com/acme/shop/blob/${REVISION}/src/pay.ts#L4`);
  });

  test("percent-encodes each part of the root and the path", () => {
    const link = sourceLink(repository("https://github.com/acme/shop", "apps/my shop"), record({ path: "src/a#b?c%d/<e>.ts" }));
    expect(link?.href).toBe(`https://github.com/acme/shop/blob/${REVISION}/apps/my%20shop/src/a%23b%3Fc%25d/%3Ce%3E.ts`);
  });

  test("takes the record's revision before the repository's", () => {
    const other = "2222222222222222222222222222222222222222";
    expect(sourceLink(repository("https://github.com/acme/shop"), record({ revision: other }))?.href).toContain(`/blob/${other}/`);
  });

  test("gives no link for a host it does not know, or an address that is not plain", () => {
    for (const url of [
      "http://github.com/acme/shop",
      "https://github.com.example.org/acme/shop",
      "https://example.org/acme/shop",
      "https://user:secret@github.com/acme/shop",
      "https://github.com:8443/acme/shop",
      "https://github.com/acme/shop?tab=code",
      "https://github.com/acme/shop#readme",
      "https://github.com/acme",
      "https://github.com/acme/shop/tree/main",
      "https://github.com/acme/%2e%2e",
      "https://github.com/ac%20me/shop",
      "javascript:alert(1)",
      "not an address",
    ]) {
      expect(sourceLink(repository(url), record()), url).toBeNull();
    }
    expect(sourceLink(repository(null), record())).toBeNull();
  });

  test("gives no link for a path with an empty part, `.` or `..`, or a revision that is not a full hash", () => {
    const github = repository("https://github.com/acme/shop");
    for (const path of ["../secret", "src/./pay.ts", "src//pay.ts", "/src/pay.ts"]) {
      expect(sourceLink(github, record({ path })), path).toBeNull();
    }
    expect(sourceLink(repository("https://github.com/acme/shop", "a/../b"), record())).toBeNull();
    expect(sourceLink({ ...github, revision: "main" }, record())).toBeNull();
  });
});
