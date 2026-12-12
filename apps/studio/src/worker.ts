// The compiler in a worker (design 10, decision 4): the WebAssembly module of `crates/lcl-wasm`
// keeps the open document, so a transaction never blocks the page. A message names a method of
// the session and its arguments; the answer carries the same identifier.
//
// The module carries no drawing of an asset set: the worker fetches each set's bundle from
// `lonely-chart serve`, at `sets/<folder>.json` beside the module, the first time a document
// imports it or the drawer lists the sets, and keeps it for the session (decision record 42).
import { type Compiler, createCompiler, setFile } from "@lonely-chart/compiler";

import { type Request, answerRequest } from "./protocol.ts";

const scope = self as unknown as { location: { href: string }; postMessage: (message: unknown) => void; onmessage: ((event: MessageEvent<Request>) => void) | null };

/** The bundles fetched, by the name of their set. */
const bundles = new Map<string, string>();

/** Fetch the bundles not fetched yet, together; a set that does not arrive stays missing. */
async function fetchSets(names: readonly string[]): Promise<void> {
  await Promise.all(
    names
      .filter((name) => !bundles.has(name))
      .map(async (name) => {
        try {
          const response = await fetch(new URL(`sets/${setFile(name)}`, scope.location.href));
          if (response.ok) bundles.set(name, await response.text());
        } catch {
          // The document that imports the set says it did not arrive (LCL-R063).
        }
      }),
  );
}

const ready: Promise<Compiler> = fetch(new URL("lcl_wasm.wasm", scope.location.href))
  .then((response) => {
    if (!response.ok) throw new Error(`The module of the compiler could not be loaded: lonely-chart serve answered ${response.status}.`);
    return response.arrayBuffer();
  })
  .then((bytes) => createCompiler(bytes, { sets: (name) => bundles.get(name) }));

scope.onmessage = (event) => {
  void answerRequest(ready, event.data, fetchSets).then((answer) => scope.postMessage(answer));
};
