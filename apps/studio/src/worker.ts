// The compiler in a worker (design 10, decision 4): the WebAssembly module of `crates/lcl-wasm`
// keeps the open document, so a transaction never blocks the page. A message names a method of
// the session and its arguments; the answer carries the same identifier.
import { type Compiler, createCompiler } from "@lonely-chart/compiler";

import { type Request, answerRequest } from "./protocol.ts";

const scope = self as unknown as { location: { href: string }; postMessage: (message: unknown) => void; onmessage: ((event: MessageEvent<Request>) => void) | null };

const ready: Promise<Compiler> = fetch(new URL("lcl_wasm.wasm", scope.location.href))
  .then((response) => {
    if (!response.ok) throw new Error(`The module of the compiler could not be loaded: lonely-chart serve answered ${response.status}.`);
    return response.arrayBuffer();
  })
  .then((bytes) => createCompiler(bytes));

scope.onmessage = (event) => {
  void answerRequest(ready, event.data).then((answer) => scope.postMessage(answer));
};
