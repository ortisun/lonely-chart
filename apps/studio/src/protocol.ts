// The messages between the page and the compiler's worker: a request names one method of the
// session, and the answer gives its result or the message of its error. Only the methods of
// the session cross, so a message cannot reach anything else of the module.
import type { Compiler } from "@lonely-chart/compiler";
import type { CompilerSession } from "@lonely-chart/editor";

/** The methods of the session the worker answers. */
export const METHODS = ["open", "apply", "locate", "pathAt", "describe", "assetSets"] as const;

/** A method of the session. */
export type Method = (typeof METHODS)[number];

/** A request to the worker. */
export interface Request {
  readonly id: number;
  readonly method: Method;
  readonly args: readonly unknown[];
}

/** The answer of the worker: a result, or the message of an error. */
export type Answer = { readonly id: number; readonly result: unknown } | { readonly id: number; readonly error: string };

/**
 * Answer one request with the compiler, once it is ready.
 *
 * @example
 * await answerRequest(ready, { id: 1, method: "open", args: ["lcl: 1.0\n…", [], {}] }); // { id: 1, result: { diagnostics, plan } }
 */
export async function answerRequest(ready: Promise<Compiler>, request: Request): Promise<Answer> {
  try {
    if (!METHODS.includes(request.method)) throw new Error(`The compiler has no method \`${String(request.method)}\`.`);
    const compiler = await ready;
    const call = compiler[request.method] as (...args: unknown[]) => unknown;
    return { id: request.id, result: call.apply(compiler, [...request.args]) };
  } catch (error) {
    return { id: request.id, error: error instanceof Error ? error.message : String(error) };
  }
}

/** What the session needs of a worker: to post a message and to hear answers. */
export interface Port {
  postMessage(message: Request): void;
  addEventListener(type: "message", listener: (event: MessageEvent<Answer>) => void): void;
}

/**
 * The session of the editor's core over a worker: each call posts a request and resolves with
 * its answer, in any order.
 *
 * @example
 * const session = workerSession(new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }));
 * const editor = createEditor(session);
 */
export function workerSession(port: Port): CompilerSession {
  let next = 0;
  const waiting = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
  port.addEventListener("message", (event) => {
    const answer = event.data;
    const pending = waiting.get(answer.id);
    if (!pending) return;
    waiting.delete(answer.id);
    if ("error" in answer) pending.reject(new Error(answer.error));
    else pending.resolve(answer.result);
  });
  const call = <T,>(method: Method, ...args: unknown[]): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      next += 1;
      waiting.set(next, { resolve: resolve as (value: unknown) => void, reject });
      port.postMessage({ id: next, method, args });
    });
  return {
    open: (source, files, texts) => call("open", source, files ?? [], texts ?? {}),
    apply: (transaction) => call("apply", transaction),
    locate: (path) => call("locate", path),
    pathAt: (index) => call("pathAt", index),
    describe: (path) => call("describe", path),
    assetSets: () => call("assetSets"),
  };
}
