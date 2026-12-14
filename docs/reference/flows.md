---
title: "The flows"
type: reference
area: reference
date: 2026-12-13
summary: "Every key of the flows that lonely-chart discover --flows writes: each flow from its entry point, its steps, its answers and its gaps, and how the tracer finds them."
---

# The flows

`lonely-chart discover --flows <file>` writes the flows the tracer followed through the
facts of a repository: the path each request takes from where it enters, the steps along
the calls the code writes, the statuses it may answer with, and the gaps where the walk
stopped. This page gives every key of the file and the rules of the walk. The form is
version 1, and its JSON Schema is the definition `Flows` of
`packages/contracts/discovery.schema.json`, generated from the Rust types of
`crates/lcl-discover/src/flows.rs`
([design 29, Decision 3](../architecture/designs/29-presentations-of-the-flows.md#decision-3-a-flow-is-traced-from-an-entry-point-the-code-declares)).
[Discovery](../architecture/discovery.md) explains how the tracer works.

## An example

```bash
lonely-chart discover examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd --flows payment-platform.flows.json
```

The file holds six flows: `flow-every-request`, then `flow-create-payment`,
`flow-get-payment`, `flow-authorize`, `flow-capture` and `flow-refund`. The flow of
capture, with one of its five steps:

```json
{
  "id": "flow-capture",
  "name": "capture",
  "kind": "operation",
  "method": "POST",
  "path": "/payments/{id}/capture",
  "operation": "capturePayment",
  "matched": "matched",
  "entries": ["src/server.ts:34:10~server", "openapi.json#POST /payments/{id}/capture"],
  "start": "src/server.ts#anonymous@41:13",
  "steps": [
    {
      "call": "src/server.ts:78:14",
      "kind": "call",
      "from": "src/server.ts#change",
      "to": "src/payments.ts#capturePayment",
      "from_module": "src/server.ts",
      "to_module": "src/payments.ts",
      "depth": 3,
      "guards": [
        {
          "guard": "src/payments.ts:82:3",
          "compares": { "left": "payment.status", "operator": "!==",
                        "right": { "kind": "text", "value": "authorized" } },
          "outcome": { "kind": "error", "error": "PaymentError",
                       "code": "invalid_transition", "status": null },
          "place": { "path": "src/payments.ts", "line": 82, "end": 87 }
        }
      ],
      "transitions": ["src/payments.ts:64:32"],
      "answers": [409, 422],
      "place": { "path": "src/server.ts", "line": 78, "end": 78 }
    }
  ],
  "answers": [404, 409, 422],
  "gaps": []
}
```

The guard is the one of `requireStatus`, which `capturePayment` calls with `"authorized"`:
the step reads the literal where the parameter `status` was. A `PaymentError` is answered
409 or 422 by the catch `answerError`, so the step answers both.

## The keys

| Key | Type | What it holds |
|---|---|---|
| `version` | number | The version of the form, `1` |
| `flows` | array of [flows](#a-flow) | `every-request` first, then the flows of the routes in the order the code registers them, then the operations of the description in the order it lists them |
| `unmatched` | array of [operations](#an-unmatched-operation) | The operations of the description that no entry point of the code matched |

### A flow

| Key | Type | What it holds |
|---|---|---|
| `id` | string | `flow-<name>`, made from its entry point so that regeneration keeps it; a second flow of one name gains `-2` |
| `name` | string | The case of the dispatch that leads to it (`capture`), the `operationId` of its operation (`createPayment`), or the function that handles its route (`giveBack`) |
| `kind` | string | `every-request`, or `operation` |
| `method`, `path` | string or null | Its request: `POST`, `/payments/{id}/capture` |
| `operation` | string or null | The `operationId` of the operation of the description it matches |
| `matched` | string | How its entry point is known: [the matches](#matches) |
| `entries` | array of strings | The entry points it comes from: the route or the server, and the operation |
| `start` | string | The symbol its first step leaves from |
| `steps` | array of [steps](#a-step) | Its steps, in the order of the walk |
| `answers` | array of numbers | The statuses it may answer with, in the order met |
| `gaps` | array of [gaps](#a-gap) | Where its walk could not go on |

### A step

| Key | Type | What it holds |
|---|---|---|
| `call` | string | The call, by its identifier in [the facts](facts.md#a-call) |
| `kind` | string | `call`; `store` or `outside` for a call a table of known libraries names; `routes` for the call by which a router of the repository hands a request to the handler of its route |
| `from`, `to` | string | The symbol that calls and the symbol called; for a store, what the analyzer named, as `pg.Pool.query` |
| `from_module`, `to_module` | string, string or null | Their modules, which the drawings take as participants |
| `depth` | number | How many calls deep, from 1 |
| `guards` | array | The guards of the symbol called and of what folds into it, each with `guard`, `compares` (a parameter replaced by the literal the call passed), `outcome` and `place` |
| `transitions` | array of strings | The transitions it makes, by identifier |
| `answers` | array of numbers | The statuses its guards and its catch answer with |
| `place` | object | Where the call rests |

### A gap

| Key | Type | What it holds |
|---|---|---|
| `kind` | string | `unresolved`: a call the analyzer could not resolve, such as one through a value of unknown type. `bound`: 6 calls deep or 40 steps reached. `cycle`: a call back into a symbol already on the walk. `outside-coverage`: a call into a file no analyzer read, by a relative import |
| `call`, `callee` | string | The call, and the name it calls |
| `place` | object | Where the call rests |

### An unmatched operation

| Key | Type | What it holds |
|---|---|---|
| `entry` | string | The operation, by its entry point |
| `method`, `path`, `name` | string or null | Its method, path and `operationId` |
| `place` | object | Where the description declares it |

## Matches

| Match | The entry point is known by |
|---|---|
| `code` | The code declares it: a route registered with its method and path, or a server. A description that names the same method and path agrees, and gives the flow its `operationId` |
| `matched` | An operation of the description, traced from the server with its method and path, which the code's comparisons and dispatches decide: a branch of the code that the method and the path take |
| `inferred` | An operation joined to a function by its name alone, when no branch of the code is decided by its method and path |

## How the tracer walks

*   **Entry points.** A route a framework registers is a flow from its handler. A server
    with no routes is walked once per operation of the description, with its method and its
    path.
*   **Dispatchers.** A function that compares the method (`method !== "POST"`) or the number
    of parts of the path (`parts.length === 1`) with a literal, holds a `switch` with
    literal cases, or hands a request to the handler of a route, decides a request. With a
    method and a path, the tracer enters only the branches they take: a case is taken when
    its value is a literal part of the path or the method. A flow of an operation starts at
    the call into its first dispatcher and ends when that dispatcher returns.
*   **`every-request`.** The walk from a server with no request: the steps before the first
    decision of each dispatcher, the answers of the comparisons that refuse a request, and
    the catch that answers the errors.
*   **Order.** The calls of a function in the order they run: a call inside the arguments of
    another first, a function passed as a value after the call it is passed to.
*   **What folds.** A function written in place, a helper of the same module that decides
    nothing and handles no entry point, and a check that refuses and returns no record, as
    `requireStatus`, fold into the step that calls them, with their guards. A function that
    calls nothing, checks nothing and changes no record, as `ok(body)`, is no step. A
    function that returns the type of one of its parameters, as
    `chargeFine(member: Member): Member`, changes a record and is a step.
*   **Answers.** A guard that ends in an error answers with its status, or, for an error
    of a class, with what the catches answer that class with; a call with a status from 400
    to 599 among its arguments, as `error(404, ...)`, is an answer and not a step.
*   **What is left out.** A call to the language's own library or to a package, but a store
    or a system outside; a call that makes a value of a class.
*   **Bounds.** 6 calls deep and 40 steps a flow.

## How it is checked

`cargo test -p lcl-discover --test presentation` states the expected flows of the payment
platform: `every-request` with its four steps and its answers 413, 400, 405, 404, 422, 409
and 500; capture through `route`, `change` and `capturePayment` to `PaymentStore.save`;
create with `nextId` before `createPayment`; reading a payment as a branch of `route` with
no function of its own; the guard reading `"authorized"`; and the branch of authorize to
`failed` or `authorized`. It checks the 41 flows of the lending library with no gap, each
kind of gap on a small repository, and compares the flows of the payment platform with
`crates/lcl-discover/tests/payment-platform/flows.json`, written again with
`LCL_WRITE_DISCOVERY=1`.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | First written, with the tracer of design 29, Build step 5. |
