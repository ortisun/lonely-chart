// The compiler's worker, answered by the real module: the session the editor's core uses gives
// the same answers through messages as the compiler gives directly.
import { readFileSync } from "node:fs";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Answer, type Port, type Request, answerRequest, workerSession } from "../src/protocol.ts";

let ready: Promise<Compiler>;
let direct: Compiler;
beforeAll(async () => {
  const bytes = readFileSync(inject("compilerModule"));
  ready = createCompiler(bytes, { sets: folderSets() });
  direct = await createCompiler(bytes, { sets: folderSets() });
});

/** A worker in the same thread: each request is answered later, the last first. */
function fakeWorker(): Port & { readonly requests: Request[] } {
  const listeners: Array<(event: MessageEvent<Answer>) => void> = [];
  const requests: Request[] = [];
  return {
    requests,
    postMessage(request) {
      requests.push(request);
      const delay = 10 - (requests.length % 5) * 2;
      setTimeout(() => {
        void answerRequest(ready, request).then((answer) => {
          for (const listener of listeners) listener({ data: answer } as MessageEvent<Answer>);
        });
      }, delay);
    },
    addEventListener(_type, listener) {
      listeners.push(listener);
    },
  };
}

const SOURCE = "lcl: 1.0\ndocument:\n  id: shop\n  title: A shop\nmodel:\n  entities:\n    - id: web\n      title: Web\n";

describe("the session over the worker", () => {
  test("opens, locates, finds a path and describes a part as the compiler does", async () => {
    const worker = fakeWorker();
    const session = workerSession(worker);
    const opened = await session.open(SOURCE, []);
    expect(opened).toEqual(direct.open(SOURCE, []));
    const [located, path] = await Promise.all([session.locate("model/entities/web"), session.pathAt(SOURCE.indexOf("Web"))]);
    expect(located).toEqual(direct.locate("model/entities/web"));
    expect(path).toEqual(direct.pathAt(SOURCE.indexOf("Web")));
    expect(await session.describe("model/entities/web")).toEqual(direct.describe("model/entities/web"));
    expect(worker.requests.map((request) => request.method)).toEqual(["open", "locate", "pathAt", "describe"]);
  });

  test("names a method the compiler does not have, and reaches nothing else", async () => {
    const answer = await answerRequest(ready, { id: 7, method: "source" as never, args: [] });
    expect(answer).toEqual({ id: 7, error: "The compiler has no method `source`." });
  });

  test("gives the message of a module that could not be loaded", async () => {
    const failed = Promise.reject(new Error("The module of the compiler could not be loaded: lonely-chart serve answered 404."));
    failed.catch(() => undefined);
    expect(await answerRequest(failed, { id: 1, method: "open", args: [SOURCE, []] })).toEqual({
      id: 1,
      error: "The module of the compiler could not be loaded: lonely-chart serve answered 404.",
    });
  });
});

describe("the worker's sets", () => {
  const PLACED = "lcl: 1.0\ndocument:\n  id: shop\n  title: A shop\nimports:\n  - {assets: lonely-chart/shapes, version: 0.1.0}\n";

  /** The result of an answer, which a test expects to have one. */
  const resultOf = (answer: Answer): unknown => {
    if (!("result" in answer)) throw new Error(answer.error);
    return answer.result;
  };

  /** A compiler whose sets are what `fetchSets` brought, as the worker's are. */
  async function workerOf(): Promise<{ ready: Promise<Compiler>; fetchSets: (names: readonly string[]) => Promise<void>; fetched: string[][] }> {
    const fetched: string[][] = [];
    const bundles = new Map<string, string>();
    const all = folderSets();
    const fetchSets = async (names: readonly string[]) => {
      fetched.push([...names]);
      for (const name of names) bundles.set(name, all(name) as string);
    };
    const ready = createCompiler(readFileSync(inject("compilerModule")), { sets: (name) => bundles.get(name) });
    return { ready, fetchSets, fetched };
  }

  test("fetches the sets a document imports before it opens it, and every set before the drawer", async () => {
    const { ready, fetchSets, fetched } = await workerOf();
    const opened = await answerRequest(ready, { id: 1, method: "open", args: [PLACED, [], {}] }, fetchSets);
    expect((resultOf(opened) as { diagnostics: unknown[] }).diagnostics).toEqual([]);
    expect(fetched).toEqual([["lonely-chart/shapes"]]);
    const sets = await answerRequest(ready, { id: 2, method: "assetSets", args: [] }, fetchSets);
    expect(fetched[1]).toHaveLength(10);
    expect((resultOf(sets) as { sets: Array<{ loaded: boolean }> }).sets.every((set) => set.loaded)).toBe(true);
  });

  test("fetches a set a transaction imports and answers with the document compiled again", async () => {
    const { ready, fetchSets, fetched } = await workerOf();
    await answerRequest(ready, { id: 1, method: "open", args: [PLACED, [], {}] }, fetchSets);
    const transaction = { operations: [{ op: "set", path: "imports", value: { source: "[{assets: lonely-chart/messaging, version: 0.1.0}]" } }] };
    const answer = await answerRequest(ready, { id: 2, method: "apply", args: [transaction] }, fetchSets);
    const applied = (resultOf(answer) as { applied: { diagnostics: unknown[]; splices: unknown[] } }).applied;
    expect(fetched.at(-1)).toEqual(["lonely-chart/messaging"]);
    expect(applied.diagnostics).toEqual([]);
    expect(applied.splices.length).toBeGreaterThan(0);
  });

  test("leaves the answer as it is when the set does not arrive", async () => {
    const ready = createCompiler(readFileSync(inject("compilerModule")));
    const answer = await answerRequest(ready, { id: 1, method: "open", args: [PLACED, [], {}] }, async () => {});
    expect((resultOf(answer) as { diagnostics: Array<{ code: string }> }).diagnostics.map((each) => each.code)).toEqual(["LCL-R063"]);
  });
});
