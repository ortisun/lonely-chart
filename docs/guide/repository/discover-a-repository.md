---
title: "Discover a repository"
type: guide
area: repository
date: 2026-12-12
summary: "Run lonely-chart discover on a repository, read the inventory of every file, the facts its analyzers read and the document it writes, play it, and correct what it refuses."
---

# Discover a repository

`lonely-chart discover` sweeps every file of a repository, reads the ones it understands,
TypeScript, an OpenAPI description, the build manifests and the documents in Markdown today,
and writes a document of LCL that maps its
code: each exported function and class becomes a box, and each call between them
an arrow. Every box and every arrow cites the evidence it rests on: the lines of the source,
the operation of the interface description, the tests that call it. Beside the document it writes an inventory of every file, with the analyzer that read it
or the reason none did, and, when asked, the facts its analyzers read: every call site, entry
point, guard and transition, which the presentations of the flows are drawn from. From them,
six recipes draw the views of a presentation: a map of the modules, the record the flows
change, its states, and a sequence and a decision of each flow. This page
runs discovery on the sample payment platform, reads what it writes, plays it, and shows
what the command refuses and why.

## What it does

Discovery first **sweeps** the repository. In a working tree of Git it takes the files the
index tracks, which it reads from `.git/index` without running `git`; in a folder outside
Git, every file under the folder, counting and not entering the folders of tools such as
`node_modules`. Hidden folders, such as `.github/workflows`, are swept like any other. Each
file gets a kind from its path and its first 8,000 bytes: source of a language, test,
interface description, build manifest, infrastructure, configuration, migration, document,
asset, binary, pointer of Git LFS, generated, or unknown
([the inventory](../../reference/inventory.md#kinds)).

Then the **analyzers** read the files they claim: each file of TypeScript with Tree-sitter,
the interface description `openapi.json`, the manifests such as `package.json` and
`Cargo.toml`, and the documents in Markdown ([the analyzers](../../reference/facts.md#the-analyzers)).
Every other file stays in the inventory with the reason it was not read, so a reader of the
story knows what the story does not cover
([design 29](../../architecture/designs/29-presentations-of-the-flows.md#decision-1-a-sweep-of-the-revision-before-any-analyzer)). It writes:

*   **An entity for each exported function and class** outside the tests, named after it,
    such as `capture-payment` for `capturePayment`.
*   **A relation `calls`** from one entity to another when the first calls the second
    directly by name, or through a function of its own file that is not exported. A call
    through an object, such as `store.save(payment)`, is not followed: it needs the types.
*   **Records of evidence**: a `source` record for each entity, and one for each method of a
    class; an `interface` record for each operation of `openapi.json`, cited by the function
    whose name is the operation's `operationId`, or by an entity of its own; a `test` record
    for each test with a literal name, cited by every exported function it calls.
*   **A canvas view** laid out by the compiler, and **a story** that reveals the boxes in
    order, each arrow once both its ends are shown, at most seven new things a scene.

Nothing of the repository is run, and its comments are never read. Every record is
`unverified`, except the operations, which are `documented`: a parser read the code, and no
person or test has checked a claim yet ([decision record 32](../../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)).

```mermaid
flowchart LR
    repo["repository<br/>every file Git tracks"] --> sweep["sweep<br/>a kind for each file"]
    sweep --> inventory["&lt;repository&gt;.inventory.json<br/>read, or why not"]
    sweep --> reader["the analyzers<br/>names, lines, calls, tests"]
    reader --> facts["--facts &lt;file&gt;<br/>calls, entry points,<br/>guards, transitions"]
    facts --> tracer["the tracer"]
    tracer --> flows["--flows &lt;file&gt;<br/>steps, answers, gaps"]
    git[".git/HEAD"] --> revision["the revision"]
    reader --> model["entities, relations,<br/>records of evidence"]
    revision --> model
    model --> scan{"a secret<br/>in any text?"}
    scan -- "yes" --> refused["refused,<br/>nothing written"]
    scan -- "no" --> check["formatted and compiled:<br/>no problem allowed"]
    check --> file["&lt;repository&gt;.lcl.xml"]
```

Each box is a step of discovery or a file it writes; the diamond is the scan that can stop
it.

## Discover the sample

The sample repository is in the folder `examples/repositories/payment-platform/` of
lonely-chart. From an empty folder:

```bash
lonely-chart discover ../lonely-chart/examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd
```

```text
Read 14 of 15 files and 620 of 620 lines of source; not read: 1 with no analyzer.
Read 11 files of `payment-platform` at 076d833. Wrote `payment-platform.lcl.xml`: 29 entities, 28 relations and 37 records of evidence, each `unverified` or `documented` until a person or a test checks it. 6 tests call no exported function and are left out.
Wrote 8 files of Mermaid the views draw to `generated/payment-platform`.
Wrote the inventory of every file to `payment-platform.inventory.json`.
```

The status is 0. The first line is the coverage: the 11 files of TypeScript, `openapi.json`,
`package.json` and `README.md` were read; `tsconfig.json`, a file of configuration, has no
analyzer. Without `--revision`, discovery reads the commit from the files of Git,
`.git/HEAD` and the references, without running `git`: a repository's own settings can make
`git` run a command. The folder may be inside a repository, as here; the document then gives
the repository a `root`, the folder its paths start from.

The six tests left out are those of `test/http.test.ts`, which reach the server through a
helper of the test file that calls `fetch`, not an exported function.

The file is checked like any other document:

```bash
lonely-chart validate payment-platform.lcl.xml
```

```text
Checked 1 file: no problems.
```

## Read the inventory

`payment-platform.inventory.json` lists every file of the sample with its kind and what
happened to it. Its first entries:

```json
[
  { "path": "README.md", "kind": "document", "read": "markdown" },
  { "path": "openapi.json", "kind": "interface", "read": "openapi" },
  { "path": "package.json", "kind": "manifest", "read": "manifests" }
]
```

`"source": "index"` says the files are those the index of Git tracks. The coverage counts
what was read, by kind and by language:

```json
"files": { "read": 14, "total": 15 },
"source_lines": { "read": 620, "total": 620 },
"languages": [ { "language": "typescript", "files": { "read": 11, "total": 11 }, "lines": { "read": 620, "total": 620 } } ]
```

A file whose content on disk differs from what Git tracks carries `"modified": true`, and
discovery prints a note naming it: its lines are cited as they are on disk, and may not hold
at the revision. [The inventory](../../reference/inventory.md) gives every key and every
reason.

## Read the facts

`--facts <file>` writes, beside the rest, what the analyzers read, in one vocabulary for
every language. These facts are what the flows of a repository are traced from:

```bash
lonely-chart discover ../lonely-chart/examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd --out second.lcl.xml \
  --facts payment-platform.facts.json
```

The output ends with `Wrote the facts the analyzers read to `payment-platform.facts.json`.`
The file holds 65 symbols, 246 call sites, 6 entry points, 23 guards and 8 transitions of
the sample. Four of them tell the story of a payment:

*   **The entry point.** `createServer` of `node:http` receives every request, handled by the
    function written in place at line 34 of `src/server.ts`; `openapi.json` declares five
    operations, such as `POST /payments/{id}/capture`.
*   **A call through an object.** `store.save(payment)` in `route` reaches
    `PaymentStore.save`, because `store` was made with `new PaymentStore()`:

    ```json
    { "callee": "save", "receiver": "store", "kind": "member",
      "target": { "kind": "symbol", "name": "src/store.ts#PaymentStore.save" } }
    ```

*   **A dispatch.** `switch (action)` in `change` has the cases `authorize`, `capture` and
    `refund`, and each call names the case that holds it in `blocks`.
*   **The states.** Each function that sets `Payment.status` gives a transition, and the
    guard it calls first, `requireStatus(payment, "authorized", "capture")`, fixes the state
    it leaves:

    ```json
    { "in": "src/payments.ts#capturePayment", "owner": "Payment", "field": "status",
      "from": "authorized", "to": "captured" }
    ```

The planted instruction of the sample, a comment of `src/issuer.ts`, and its canary secret
are not in the file: comments are never read, and a literal of the code enters a fact only
when it has the form of a name, a code or a path. A test of the command line,
`apps/cli/tests/planted.rs`, discovers the sample with the instruction and without it and
finds every file written the same, byte for byte. [The facts](../../reference/facts.md) gives
every key, and what each analyzer reads.

## Follow the flows

`--flows <file>` writes the flows the tracer followed through the facts: for each way a
request enters, the steps along the calls the code writes, the statuses it may answer with,
and the gaps where the walk stopped. The same run as above, with one more option:

```bash
lonely-chart discover ../lonely-chart/examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd --out second.lcl.xml \
  --facts payment-platform.facts.json --flows payment-platform.flows.json
```

The output ends with `Wrote the flows the tracer followed to `payment-platform.flows.json`.`
The file holds six flows:

| Flow | Steps | How it is found |
|---|---|---|
| `flow-every-request` | 4 | The server: `readBody`, `route`, `answerError` and `send`, which every request passes, with the answers 413, 400, 405, 404, 422, 409 and 500 |
| `flow-create-payment` | 5 | `POST /payments` of `openapi.json`, which takes the branch of `route` where `parts.length === 1` and the method is `POST` |
| `flow-get-payment` | 2 | `GET /payments/{id}`, a branch of `route` with no function of its own: only `PaymentStore.find` |
| `flow-authorize` | 7 | The case `"authorize"` of the `switch` in `change`, down to `askIssuer` and `signRequest` |
| `flow-capture` | 5 | The case `"capture"` |
| `flow-refund` | 5 | The case `"refund"` |

The steps of capture read as a person tells them: `route` finds the payment with
`PaymentStore.find`, `change` picks `capturePayment`, and `PaymentStore.save` keeps it. The
check `requireStatus(payment, "authorized", "capture")` is no step of its own: it folds into
the step of `capturePayment`, whose guard reads `payment.status !== "authorized"`, the
literal the call passed. The flow answers 404 when the payment does not exist, and 409 or
422 when the capture is refused.

No flow of the sample has a gap. A call the analyzer could not resolve, a walk past 6 calls
deep or 40 steps, a call back into a function already on the walk, or a call into a file no
analyzer read ends a walk in a gap, drawn where it happens rather than completed by a guess.
The second sample, `examples/repositories/lending-library`, gives 41 flows: `every-request`,
whose router hands each request to the handler of its route, and one flow for each of its
40 routes. [The flows](../../reference/flows.md) gives every key, and
[discovery](../../architecture/discovery.md) how the tracer walks.

## Read the views it draws

From the facts and the flows, six **recipes** draw the views of the layer, each with a rule
that says when it applies. Run discovery on the sample again, in an empty folder:

```bash
lonely-chart discover ../lonely-chart/examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd
```

```text
Read 14 of 15 files and 620 of 620 lines of source; not read: 1 with no analyzer.
Read 11 files of `payment-platform` at 076d833. Wrote `payment-platform.lcl.xml`: 29 entities, 28 relations and 37 records of evidence, each `unverified` or `documented` until a person or a test checks it. 6 tests call no exported function and are left out.
Wrote 8 files of Mermaid the views draw to `generated/payment-platform`.
Wrote the inventory of every file to `payment-platform.inventory.json`.
```

The layer holds the view `code`, the map of functions above, and eleven views the recipes
drew:

| Recipe | View | Drawn as | What it shows on the sample |
|---|---|---|---|
| `map` | `map` | A canvas the compiler lays out | The seven modules of `src/` and who calls whom: `src/server.ts` calls `src/payments.ts` and `src/store.ts` |
| `record` | `record-payment` | A canvas | `Payment: id, status, money, captured, refunded`, which holds `Money: amount, currency` |
| `states` | `states-payment-status` | A canvas | The five values of `status`, `created` to `refunded`, and each transition labeled by the flow that makes it |
| `every-request` | `every-request` | A Mermaid sequence | The steps every request takes and the answer each error gives: 422 for a `MoneyError`, 409 or 422 for a `PaymentError` |
| `sequence` | `sequence-create-payment`, `sequence-authorize`, `sequence-capture`, `sequence-refund` | A Mermaid sequence | One flow that passes through 3 modules or more, each guard written on its message |
| `decision` | `decision-authorize`, `decision-capture`, `decision-refund` | A Mermaid flowchart | One flow with 2 refusals or more, or 2 outcomes or more: each check, the refusal when it fails, and the state it ends in |

The Mermaid files go to `generated/payment-platform/`, beside the document, and the views
name them from there. The sequence of capture writes the three checks of `capturePayment`
on its message:

```text
sequenceDiagram
  actor request as POST /payments/(id)/capture
  participant m_src_server_ts as src/server.ts
  participant m_src_store_ts as src/store.ts
  participant m_src_payments_ts as src/payments.ts
  request->>m_src_server_ts: POST /payments/(id)/capture
  m_src_server_ts->>m_src_server_ts: route
  m_src_server_ts->>m_src_store_ts: PaymentStore.find
  m_src_server_ts->>m_src_server_ts: change
  m_src_server_ts->>m_src_payments_ts: capturePayment, only if taken at most payment.money.amount and payment.status is authorized and amount at most MAX_AMOUNT
  m_src_server_ts->>m_src_store_ts: PaymentStore.save
  m_src_server_ts-->>request: 404, 409, 422 when refused
```

and its decision draws each check as a question, with the refusal on `no`:

```text
flowchart TD
  n_start(["POST /payments/(id)/capture"])
  g_guard_0{"taken at most payment.money.amount?"}
  n_start -->g_guard_0
  r_refused_PaymentError_amount_too_large["refused: PaymentError amount_too_large"]
  g_guard_0 -->|no| r_refused_PaymentError_amount_too_large
  g_guard_1{"payment.status is authorized?"}
  g_guard_0 -->|yes| g_guard_1
  ...
  s_payment_status_captured(("status: captured"))
  g_guard_2 -->|yes| s_payment_status_captured
```

A participant of a sequence is the entity of its module, `module-src-payments`, the same
entity as its box on the map, and the end of a decision is the entity of the state,
`payment-status-captured`, the same as on the states. A change of view from one to the
other morphs them. Every entity a recipe draws cites the declarations it rests on: the
record `Payment` cites the lines of its interface in `src/payments.ts`. The identifiers come
from the subject, the module's path, the record's name, the flow's name, so a regeneration
keeps them. The second sample, the lending library, gets 42 views from the recipes: a record and the states
of `status` for each of its books, loans and members, and a sequence for each of its routes
that passes through 3 modules.

The story of the layer still reveals the view `code` alone: the pattern that orders these
views into the slides of a presentation is not built yet
([design 29](../../architecture/designs/29-presentations-of-the-flows.md), Build step 7).

## Read what it wrote

The document starts with the repository, then the records. The record of `capturePayment`
points at its lines in `src/payments.ts`:

```yaml
repositories:
  - id: payment-platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
    root: examples/repositories/payment-platform
evidence:
  - id: src-payments-capture-payment
    kind: source
    claim: unverified
    repository: payment-platform
    path: src/payments.ts
    symbol: capturePayment
    lines: [58, 65]
```

The entity cites it, the operation of `openapi.json` with the same name, and the tests that
call it:

```yaml
    - id: capture-payment
      title: capturePayment
      evidence: [src-payments-capture-payment, openapi-post-payments-id-capture, test-payments-a-capture-takes-at-most-the-authorized-amount, test-payments-a-payment-that-is-not-authorized-cannot-be-captured, test-payments-a-captured-payment-cannot-be-captured-again, test-payments-refunds-add-up-to-at-most-the-captured-amount, test-payments-a-payment-that-failed-can-be-neither-captured-nor-refunded]
```

And a relation cites the source of the function that calls:

```yaml
    - {id: route-calls-capture-payment, from: route, to: capture-payment, label: calls, evidence: [src-server-route]}
```

The identifier of a record comes from what it points at, the path and the symbol, so the
same code gives the same identifier the next time. A test calls every exported function in
its body, including the ones that only prepare it, so `createPayment` is cited by most tests
of `payments.test.ts`.

## Play it

Build the offline file and open it in a browser:

```bash
lonely-chart build --html payment-platform.lcl
```

```text
Wrote `payment-platform.plan.json`.
Wrote `payment-platform.html`.
Checked 1 file: no problems. Built 1 plan.
```

![The last scene of the discovered story in the light theme: createPaymentServer calls PaymentStore and route; route calls createPayment, capturePayment, refundPayment and authorizePayment; those call money, checkAmount, checkCurrency, PaymentError and askIssuer, which calls signRequest; checkAmount and checkCurrency call MoneyError; the operation GET /payments/{id} stands alone at the bottom left. The side panel lists what is shown and the five scenes.](../../assets/repository/discovered-light.jpg)

Select a box, capturePayment for one, and the panel lists the records it cites, each with a
link to its lines when you gave `--url` of a repository on GitHub, GitLab or Codeberg
([Read what a claim rests on](../player/play-a-story.md#read-what-a-claim-rests-on)). The
file carries the address and the paths, so give `--url` only for a repository whose code may
be shown to those you send the story to.

The operation `GET /payments/{id}` stands alone: the server answers it inside `route`, with
no function of that name.

## When it refuses

| What it prints | Why | What to do |
|---|---|---|
| `` error: `<place>` holds text that looks like a GitHub token, and a document would carry it to everyone who reads the story. Nothing was written. ... `` | A test name, a path or a symbol looks like a secret | Remove the secret from the repository, or rename the test |
| `` error: No revision: the folder is in no Git repository whose `HEAD` names a commit. ... `` | The folder is in no Git repository, or `HEAD` names nothing | Give `--revision <full hash>` |
| `` error: `--revision` takes the full hash of a commit, and `main` is not the full hash of a commit. `` | A branch or a short hash | Give the 40 characters `git rev-parse HEAD` prints |
| `` error: `payment-platform.lcl` exists, and discovery never overwrites a file. ... `` | The file was written before | Remove it, give another with `--out`, or replace a generated layer with `--regenerate` |
| `` error: Discovery found no exported function or class and no operation to write. Read 0 of 100001 files ... `` | No file an analyzer reads gave an entity: a repository with no TypeScript, or the code past the budget | Give the folder that holds the code with `--scope`, and read the inventory for the files with no analyzer |
| `` error: `<file>` took longer than 2 seconds to parse, the most discovery allows. ... `` | One file is pathological for the parser | Give a folder without it with `--scope` |

A secret stops the command. Here a test of a small repository holds a token in its name:

```text
error: `test/pay.test.ts:2` holds text that looks like a GitHub token, and a document would carry it to everyone who reads the story. Nothing was written. Remove the secret from the repository, or rename what holds it.
```

The status is 1, and the message never repeats the secret. The refusals of input, such as a
missing revision or a file that exists, go to the standard error with the status 2.

A file is not read, and the inventory says why, when it is larger than 1 MiB, is not UTF-8,
is a link or a submodule, has a path that cannot be written plainly, or is marked
`linguist-vendored` or `linguist-generated` by `.gitattributes`. Past 100,000 files, 64 MiB
read or 32 folders deep, the files left are counted by folder with the reason `budget`, and
discovery goes on with what it read: a large repository is read in part, never refused. The
one limit that refuses is the time of a parse, so that whether a file is read never depends
on the speed of the machine. A file the parser cannot read in full is kept with what it could
read, with a note.

## What it writes

The document, `<repository>.lcl.xml` in the current folder or the file `--out` names, whose
folder it makes when missing, the Mermaid files of its views in `generated/<repository>/`
of the story's folder (the document's folder, or the folder above `generated/` for a
generated layer), and the inventory, `<repository>.inventory.json`, beside it;
with `--facts <file>`, the facts, and with `--flows <file>`, the flows. It never writes the
document over a file; the Mermaid files, the inventory, the facts and the flows replace the ones an earlier discovery wrote. It writes nothing into the repository. To correct the story without editing this file, write it as a generated layer,
`--out generated/<repository>.lcl.xml`, beside a document of your own that reads it
([Correct a generated story](correct-a-generated-story.md)). See
[the reference of `discover`](../../reference/commands.md#discover) for every option.

## Limits

*   **TypeScript, one interface description, manifests and Markdown are read.** Files
    ending in `.ts`, `.mts` and `.cts`, not `.d.ts`, `.tsx` or JavaScript; `openapi.json`
    in JSON; `package.json`, `Cargo.toml`, `pyproject.toml` and `go.mod`; `.md`. Every other
    file is swept and listed in the inventory, not read.
*   **The document draws direct calls by name only.** A call through an object, a
    callback, or an import that is not a relative path (`paths` of `tsconfig.json`, a
    package) is not drawn. The facts follow a call through an object whose type the code
    writes, makes with `new`, or returns from a function, and through the fields of a class
    or an interface; the others are `unresolved` there.
*   **Tests are named only when their names are literal.** `test(\`with ${x}\`)` is left
    out. `describe` and `suite` give the groups, `test` and `it` the tests.
*   **Nothing is checked by running.** Running the tests, which would make a claim
    `test-backed`, is the work of `explore`, not built yet.
*   **Uncommitted changes are named, not hidden.** The revision is the commit of `HEAD`; a
    file changed since Git tracked it is read as it is on disk, marked `modified` in the
    inventory and named in a note. A change staged in the index and not committed is not
    seen as a change. Commit before discovering.
*   **A narrower sweep.** `--scope <folder>` reads one folder of a large repository, and
    counts the others as outside the scope.
*   **A second discovery into the same file is refused** unless the file is a generated
    layer and `--regenerate` is given: then identifiers are kept and what the author's
    document names is kept while its code is gone
    ([Correct a generated story](correct-a-generated-story.md#regenerate-after-the-code-changes)).

## Related pages

*   [Correct a generated story](correct-a-generated-story.md): keep this file as a layer and
    correct it from a document of your own.
*   [Cite the evidence behind a story](../language/cite-evidence.md): the keys of a record,
    written by hand.
*   [Decision record 33](../../architecture/decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md):
    why Tree-sitter, and why in its own crate.
*   [The threat model](../../architecture/threat-model.md): a repository is untrusted.
*   [Discovery](../../architecture/discovery.md): the sweep, the analyzers and the tracer,
    and the rules they keep.

## History

| Date | What changed |
|---|---|
| 2026-12-15 | "Read the views it draws": the six recipes draw a map, a record, the states, every request, a sequence and a decision of each flow, and write their Mermaid files in `generated/<repository>/`. |
| 2026-12-14 | The facts are the same with and without the planted instruction, by a test. |
| 2026-12-13 | The facts follow a call through a value a function returns and through the fields of a class or an interface. |
| 2026-12-13 | `--flows` writes the flows the tracer follows from each entry point, with their steps, answers and gaps. |
| 2026-12-13 | The analyzers read the manifests and the documents too, and `--facts` writes the call sites, entry points, dispatches, guards, transitions and tests they read. |
| 2026-12-13 | Discovery sweeps every file Git tracks, hidden folders included, writes the inventory beside the document, reads a large repository in part rather than refusing it, and takes `--scope`. |
| 2026-12-12 | `--regenerate` replaces a generated layer. |
| 2026-12-12 | `--out` makes its folder, and the file can be a generated layer that an author's document corrects. |
| 2026-12-12 | The player shows the evidence of a selected box, with a link to its lines when `--url` names a known host. |
| 2026-12-12 | First written, with the first cut of discovery. |
