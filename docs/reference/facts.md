---
title: "The facts"
type: reference
area: reference
date: 2026-12-13
summary: "Every key of the facts that lonely-chart discover --facts writes, what each analyzer reads, and what never enters a fact."
---

# The facts

`lonely-chart discover --facts <file>` writes what the analyzers read in a repository, in
one vocabulary that no language shapes: a call site, an entry point, a guard, a transition.
The tracer, the recipes and the patterns of slides of
[design 29](../architecture/designs/29-presentations-of-the-flows.md) read facts alone, so a
new language is one new analyzer. This page gives every key of the file, what each analyzer
reads, and what never enters a fact. The form is version 1, and its JSON Schema is the
definition `Facts` of `packages/contracts/discovery.schema.json`, generated from the Rust
types of `crates/lcl-discover/src/facts.rs`
([design 29, Contract 2](../architecture/designs/29-presentations-of-the-flows.md#contract-2-the-facts)).
The facts are not a file of a story: they are for an agent and for tests.

## An example

The sample repository of lonely-chart, at the commit it was added at:

```bash
lonely-chart discover examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd --facts payment-platform.facts.json
```

```text
Read 14 of 15 files and 620 of 620 lines of source; not read: 1 with no analyzer.
Read 11 files of `payment-platform` at 076d833. Wrote `payment-platform.lcl.xml`: 29 entities, 28 relations and 37 records of evidence, each `unverified` or `documented` until a person or a test checks it. 6 tests call no exported function and are left out.
Wrote 8 files of Mermaid the views draw to `generated/payment-platform`.
Wrote the inventory of every file to `payment-platform.inventory.json`.
Wrote the facts the analyzers read to `payment-platform.facts.json`.
```

The file holds 1 component, 11 modules, 65 symbols, 246 call sites, 6 entry points,
1 dispatch, 23 guards, 8 transitions, 1 catch, 19 tests and 1 page that documents the
component. Its keys, with one fact of each list:

```json
{
  "version": 1,
  "repository": "payment-platform",
  "revision": "076d833c88aebe2da6ed245dddd7b36daf2badcd",
  "components": [
    { "id": "component:.", "name": "payment-platform", "kind": "service", "from": "manifest",
      "folder": ".", "dependencies": [], "analyzer": "manifests",
      "place": { "path": "package.json", "line": 2, "end": 2 } }
  ],
  "calls": [
    { "id": "src/server.ts:56:39", "in": "src/server.ts#route", "callee": "save",
      "receiver": "store", "arguments": [ { "kind": "name", "value": "payment" } ],
      "kind": "member", "target": { "kind": "symbol", "name": "src/store.ts#PaymentStore.save" },
      "blocks": [3], "order": 2120, "analyzer": "typescript",
      "place": { "path": "src/server.ts", "line": 56, "end": 56 } }
  ],
  "dispatches": [
    { "id": "src/server.ts:74:3", "in": "src/server.ts#change", "on": "action",
      "cases": [ { "value": "authorize", "block": 9, "line": 75 },
                 { "value": "capture", "block": 10, "line": 77 },
                 { "value": "refund", "block": 11, "line": 79 } ], "...": "..." }
  ],
  "transitions": [
    { "id": "src/payments.ts:64:32", "in": "src/payments.ts#capturePayment",
      "owner": "Payment", "field": "status", "from": "authorized", "to": "captured",
      "when": null, "blocks": [], "...": "..." }
  ]
}
```

`"...": "..."` stands for keys left out here; the file has every key of every fact.

## The keys

| Key | Type | What it holds |
|---|---|---|
| `version` | number | The version of the form, `1` |
| `repository` | string | The identifier of the repository, as the document names it |
| `revision` | string | The full hash of the commit the files are at |
| `components` | array of [components](#a-component) | The parts of the project a manifest names |
| `modules` | array of [modules](#a-module) | The files of code read |
| `symbols` | array of [symbols](#a-symbol) | The functions, methods, classes and functions with no name |
| `calls` | array of [calls](#a-call) | Every place where code calls code |
| `entries` | array of [entry points](#an-entry-point) | Where something enters the system |
| `dispatches` | array of [dispatches](#a-dispatch) | Each `switch` on a value with literal cases |
| `guards` | array of [guards](#a-guard) | Each condition that ends a path early |
| `transitions` | array of [transitions](#a-transition) | Each field of a record set to a literal |
| `catches` | array of [catches](#a-catch) | Each function that turns errors into answers |
| `stores`, `outsides` | array of [reaches](#a-store-and-a-system-outside) | The calls that keep data, and those that reach a system outside |
| `tests` | array of [tests](#a-test) | Each test with a literal name |
| `documented` | array of [pages](#a-page-that-documents-a-component) | Each heading of a document that names a component |
| `embedded` | array of [strings of code](#code-written-in-a-string) | The code of another language written inside a string, which no analyzer reads |
| `types` | array of [types of record](#a-type-of-record) | Each interface, and each alias of an object type, with its fields |

Every fact carries `analyzer`, the analyzer that gave it, and `place`: the `path` from the
repository's folder with `/`, and the first and last `line` it rests on, which becomes a
record of evidence when a document cites the fact
([decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)).
Every list is sorted by place, so the facts of one revision are the same, byte for byte.

### An identifier

A symbol is named `<path>#<name>`: `src/payments.ts#capturePayment`, a method
`src/store.ts#PaymentStore.save`, a function with no name
`src/server.ts#anonymous@34:23` by its line and column. A second symbol of one name in a file
gains `@<line>`. A call, a dispatch, a guard and a transition are named
`<path>:<line>:<column>`; a call by the place of the name it calls, so each call of a chain,
`store.find(id).money`, has an identifier of its own. `in` is the symbol whose body holds the fact; `<path>#` with no
name is the top of the file.

### A component

| Key | Type | What it holds |
|---|---|---|
| `id` | string | `component:<folder>` |
| `name` | string | The name its manifest gives, such as `payment-platform` or `@lonely-chart/studio` |
| `kind` | string | `service` when the manifest says it runs (a `bin`, a script `start`, a `[[bin]]` of Cargo), `library` otherwise; `page`, `store` and `outside` are given by an author |
| `from` | string | `manifest`; `folder`, `library` and `override` are for the analyzers to come |
| `folder` | string | The folder of the manifest; `.` for the repository's folder |
| `dependencies` | array of strings | The packages the manifest lists as `dependencies` |

### A module

| Key | Type | What it holds |
|---|---|---|
| `path` | string | The path of the file |
| `component` | string or null | The component whose folder holds it most closely |
| `language` | string | `typescript` |
| `test` | boolean | Whether the sweep gave it the kind `test` |

### A symbol

| Key | Type | What it holds |
|---|---|---|
| `id`, `name` | string | Its [identifier](#an-identifier), and its name; a method is `<Class>.<method>` |
| `module` | string | The path of its file |
| `kind` | string | `function`, `method`, `class` or `anonymous` |
| `exported` | boolean | Whether its file exports it; a method is exported with its class |
| `parameters` | array of `{name, type}` | Its parameters in order, each `type` the name of a type when the code writes one |
| `returns` | string or null | The type it returns, when it is a name; a `Promise<T>` gives `T` |
| `within` | string or null | The symbol that holds it: the class of a method, the function of a function inside it |

### A call

| Key | Type | What it holds |
|---|---|---|
| `callee` | string | The name called, or the property of a member |
| `receiver` | string or null | What a member is called on, when it is a name or a chain of names: `store`, `this.#payments` |
| `arguments` | array | Each argument: `text` (a literal that is a [token](#what-never-enters-a-fact)), `number`, `name` (a name or a chain), `function` (a function written in place, by its symbol), `pattern` (a string of literal parts and values, each value `*`: `/payments/*/capture`), or `other` |
| `kind` | string | `direct`, `member`, `constructor`, or `callback`: a function passed as a value, which the one that receives it calls, given as a call of its own with `~<n>` after the place in its `id` |
| `target` | object | What it reaches: `{"kind": "symbol", "name": <id>}`, `{"kind": "library", "name": ...}` such as `node:http.createServer`, `JSON.parse` or `value.push` for a method of a value of the language, or `{"kind": "unresolved"}` |
| `blocks` | array of numbers | The blocks that hold it, from the body of its symbol in: the `then` and the `else` of an `if`, each case of a `switch`. Two calls share a branch when one's blocks start with the other's |
| `order` | number | The order it runs in among the calls of its file: the offset of the end of its expression, so a call inside the arguments of another comes first, as `nextId` in `createPayment(store.nextId())`. A function passed as a value has the order of the call it is passed to |

### An entry point

| Key | Type | What it holds |
|---|---|---|
| `kind` | string | `http`; `command`, `message`, `job` and `event` are for the analyzers to come |
| `method`, `path` | string or null | The method and the path as a template: `POST`, `/payments/{id}/capture`. Both null for a server that receives every request, such as `createServer` of `node:http` |
| `name` | string or null | The `operationId` of an operation of `OpenAPI` |
| `handler` | string or null | The symbol that handles it |
| `declared_by` | string | `code`, or `description` for an operation of an interface description |

### A dispatch

| Key | Type | What it holds |
|---|---|---|
| `on` | string or null | The value switched on, when it is a name or a chain |
| `cases` | array of `{value, block, line}` | Each case with a literal value, and the block its calls name |

### A guard

| Key | Type | What it holds |
|---|---|---|
| `reads` | array of strings | The names and chains the condition reads |
| `compares` | object or null | `{left, operator, right}` when the condition compares a name with a literal or a name: `payment.status !== status` |
| `outcome` | object | `{"kind": "error", "error", "code", "status"}` when the path ends in an error, thrown or returned by a function called with a status of 400 or more; `{"kind": "branch"}` when it ends early with a value |
| `block` | number | The block the condition opens |
| `blocks` | array of numbers | The blocks that hold the condition |

### A transition

| Key | Type | What it holds |
|---|---|---|
| `owner` | string or null | The type of the record: the type the function returns |
| `field` | string | The field |
| `from` | string or null | The value the field must hold before, when a guard of the same function fixes it, directly or through a function called with the literal (`requireStatus(payment, "authorized", ...)`) |
| `to` | string | The value it takes |
| `when` | number or null | The line of the condition it takes the value under, an `if`, a case or a conditional expression |
| `blocks` | array of numbers | The blocks that hold it |

A transition is a field set to a literal in an object that a function returns or that copies
another with a spread (`{ ...payment, status: "captured" }`), outside the files of tests. An
object passed as options is not one.

### A catch

| Key | Type | What it holds |
|---|---|---|
| `cases` | array of `{error, answers, line}` | Each class of error the function tests with `instanceof`, and the statuses of HTTP it answers with; `error` null for its last `return`, which answers every other error |

### A store and a system outside

| Key | Type | What it holds |
|---|---|---|
| `call` | string | The call |
| `target` | string | The library and what it names: `pg.Pool.query` |
| `from` | string | `library`: the analyzer's table of known packages named it |

A call is a store when it reaches a package that keeps data (`pg`, `mysql2`, `mongodb`,
`redis`, `@prisma/client`, `node:fs`, and others), and a system outside when it reaches one
that leaves the process (`axios`, `stripe`, `kafkajs`, `node:https`, `fetch` with an
absolute address). The sample's `PaymentStore`, a class over a `Map`, is code, not a store,
until an author names it one. The calls of files of tests are neither.

### A test

| Key | Type | What it holds |
|---|---|---|
| `quoted` | array of strings | The names of its groups, then its own, as written |
| `covers` | array of strings | The symbols of other files it calls, through the functions of its own file |
| `requests` | array of `{method, path}` | The requests it makes with a literal method and path, each value of the path `*`: `POST /payments/*/capture` |

### A page that documents a component

| Key | Type | What it holds |
|---|---|---|
| `component` | string | The component |
| `place` | object | The heading |

A heading names a component when its words, with a leading `the`, `a` or `an` left out, are
the words of the component's name: `# The payment platform` names `payment-platform`.

### Code written in a string

| Key | Type | What it holds |
|---|---|---|
| `language` | string | `javascript` for a string that holds a `<script>` element, `sql` for one that starts with `SELECT`, `INSERT`, `UPDATE` or `DELETE` |
| `in` | string | The symbol whose body holds the string, or `<path>#` for the top of a file |
| `place` | object | The string |

No analyzer reads code written in a string, so it is a gap of the coverage: the checkout
page of the sample, `src/page.ts`, sends a script whose calls no flow can follow. The text
of the string is never kept.

### A type of record

| Key | Type | What it holds |
|---|---|---|
| `id` | string | `<path>#<name>` |
| `name` | string | Its name, as `Payment` |
| `fields` | array | Its fields in the order they are declared, each with `name`, `type`, the name of the type it names when it names one by a name, as `Currency`, or `null`, and `optional`, `true` for a field written with `?` |
| `place` | object | The declaration |

The sample declares three: `Money`, `Payment` and `Answer`. `Money`, in `src/money.ts` at
lines 13 to 16, has the fields `amount`, a number, so its `type` is `null`, and `currency`,
whose `type` is `Currency`. The recipe `record` draws the type the flows change, and the
records its fields name ([discovery](../architecture/discovery.md#recipes)).

## The analyzers

Each file is read by the first analyzer that claims it, and the inventory names it in `read`
([the inventory](inventory.md)).

| Analyzer | Reads | Facts it gives |
|---|---|---|
| `typescript` | `.ts`, `.mts`, `.cts` with Tree-sitter, not `.d.ts` and not `.tsx` | modules, symbols, calls, entry points, dispatches, guards, transitions, catches, stores, systems outside, tests |
| `openapi` | `openapi.json` and `swagger.json` | an entry point for each operation |
| `manifests` | `package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod` | components and their dependencies |
| `markdown` | `.md` | the headings that name a component |

The analyzer of TypeScript reads each file in two phases. `read` walks its tree with an
explicit stack, never by recursion, so a file nested deeply cannot overflow the stack.
`link` resolves each name through the file's own declarations and its relative imports, and
a member through the type of its receiver. A name is typed by its annotation, by the class
`new` makes it with, or by the type the function it is the result of returns
(`const app = createApp(library)` is a `Router`); `this` by its class; and each part of a
chain by the type of its field in the class or the interface that declares it
(`request.query` is a `URLSearchParams`, `this.#books` a `Map`). A type is found in the file
that names it or through a relative import; a method of a class of the repository is the
target, and a method of a class of a package or of the language, such as `Map.get`, a
`library` target. A method of an interface, or one a class inherits, stays `unresolved`. A name of a package gives a
`library` target, as does a global of the language such as `JSON` or `fetch`. A method of a
value of unknown type is `library` when no class of the repository has a method of that
name, and `unresolved` otherwise.

## What never enters a fact

Comments are never read. A literal of the code enters a fact only when it is a token: at
most 64 characters, letters, digits and `_ . / : { } - @`, with no space, and nothing the
scan for secrets finds. So a message of an error, a sentence in a string, and the canary of
the sample are left out. The one text people wrote that a fact keeps is the name of a test,
in `quoted`, cleaned of the characters that hide or reorder text and cut to 200 characters,
which a tool of an agent returns only when asked
([design 29, Decision 7](../architecture/designs/29-presentations-of-the-flows.md#decision-7-the-mcp-server-is-a-command-with-a-fixed-root-and-acceptance-stays-with-the-person)).

## Limits

The analyzers read at most 50,000,000 nodes of syntax trees in all; past that, the files
left are `budget` in the inventory. A file whose parse takes longer than 2 seconds refuses the
run, so whether a file is read never depends on the machine.

## How it is checked

`cargo test -p lcl-discover --test discover` compares the facts of the sample with
`crates/lcl-discover/tests/payment-platform/facts.json`, written again with
`LCL_WRITE_DISCOVERY=1`, and checks the flows they give: `store.save` reaches
`PaymentStore.save`, the dispatch of `change` has its three cases, each transition of
`Payment.status` has the state it leaves, the catch answers each error by its class, and no
sentence of the planted instruction or the canary reaches the file. A second test reads
routes a framework registers, manifests and a document on a small repository, and a third
reads the 40 routes of the second sample, `examples/repositories/lending-library`, registered
on its own router, each with its handler, and no call of its code `unresolved`.
`cargo test -p lcl-discover --test presentation` checks the flows the tracer follows
through these facts ([the flows](flows.md#how-it-is-checked)), and the script of the checkout
page as the one piece of code written in a string. `cargo test -p lcl-discover --test schema`
fails when the schema differs from the types.

## History

| Date | What changed |
|---|---|
| 2026-12-15 | `types`: each interface and each alias of an object type, with its fields, for the recipe `record`. |
| 2026-12-13 | A call is identified by the place of the name it calls, so a chain of calls gives one identifier each, and carries the `order` it runs in; code written in a string is a fact, `embedded`. |
| 2026-12-13 | A receiver is typed by the function that returns it and by the fields of a class or an interface, and a route registered on a router of the repository is an entry point. |
| 2026-12-13 | First written, with the analyzers of design 29, Build step 3. |
