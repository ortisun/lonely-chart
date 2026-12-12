// The compiler's worker, answered by the real module: the session the editor's core uses gives
// the same answers through messages as the compiler gives directly.
import { readFileSync } from "node:fs";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Answer, type Port, type Request, answerRequest, workerSession } from "../src/protocol.ts";

let ready: Promise<Compiler>;
let direct: Compiler;
beforeAll(async () => {
  const bytes = readFileSync(inject("compilerModule"));
  ready = createCompiler(bytes);
  direct = await createCompiler(bytes);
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
