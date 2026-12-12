---
title: "Discover a repository"
type: guide
area: repository
date: 2026-12-12
summary: "Run lonely-chart discover on a repository of TypeScript, read the document it writes, play it, and correct what it refuses."
---

# Discover a repository

`lonely-chart discover` reads a repository of TypeScript and writes a document of LCL that
maps its code: each exported function and class becomes a box, and each call between them
an arrow. Every box and every arrow cites the evidence it rests on: the lines of the source,
the operation of the interface description, the tests that call it. This page runs
discovery on the sample payment platform, reads what it writes, plays it, and shows what the
command refuses and why.

## What it does

Discovery reads each file of TypeScript with Tree-sitter, and the interface description
`openapi.json` at the folder's root. It writes:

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
    repo["repository<br/>.ts files, openapi.json"] --> reader["read with Tree-sitter<br/>names, lines, calls, tests"]
    git[".git/HEAD"] --> revision["the revision"]
    reader --> model["entities, relations,<br/>records of evidence"]
    revision --> model
    model --> scan{"a secret<br/>in any text?"}
    scan -- "yes" --> refused["refused,<br/>nothing written"]
    scan -- "no" --> check["formatted and compiled:<br/>no problem allowed"]
    check --> file["&lt;repository&gt;.lcl"]
```

Each box is a step of discovery; the diamond is the scan that can stop it.

## Discover the sample

The sample repository is in the folder `examples/repositories/payment-platform/` of
lonely-chart. From an empty folder:

```bash
lonely-chart discover ../lonely-chart/examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd
```

```text
Read 11 files of `payment-platform` at 076d833. Wrote `payment-platform.lcl`: 15 entities, 18 relations and 35 records of evidence, each `unverified` or `documented` until a person or a test checks it. 6 tests call no exported function and are left out.
```

The status is 0. Without `--revision`, discovery reads the commit from the files of Git,
`.git/HEAD` and the references, without running `git`: a repository's own settings can make
`git` run a command. The folder may be inside a repository, as here; the document then gives
the repository a `root`, the folder its paths start from.

The six tests left out are those of `test/http.test.ts`, which reach the server through a
helper of the test file that calls `fetch`, not an exported function.

The file is checked like any other document:

```bash
lonely-chart validate payment-platform.lcl
```

```text
Checked 1 file: no problems.
```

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
| `` error: The folder holds more than 5000 files of TypeScript, the most discovery reads. ... `` | A limit | Give a smaller folder of the repository |

A secret stops the command. Here a test of a small repository holds a token in its name:

```text
error: `test/pay.test.ts:2` holds text that looks like a GitHub token, and a document would carry it to everyone who reads the story. Nothing was written. Remove the secret from the repository, or rename what holds it.
```

The status is 1, and the message never repeats the secret. The refusals of input, such as a
missing revision or a file that exists, go to the standard error with the status 2.

A file is also skipped, with a note and no refusal, when it is larger than 1 MiB, is not
UTF-8, has a path that cannot be written plainly, or takes longer than 2 seconds to parse. A
file the parser cannot read in full is kept with what it could read, with a note.

## What it writes

One file, `<repository>.lcl` in the current folder, or the file `--out` names, whose folder
it makes when missing. It never writes over a file, and it writes nothing into the
repository. To correct the story without editing this file, write it as a generated layer,
`--out generated/<repository>.lcl.xml`, beside a document of your own that reads it
([Correct a generated story](correct-a-generated-story.md)). See
[the reference of `discover`](../../reference/commands.md#discover) for every option.

## Limits

*   **TypeScript and one interface description.** Files ending in `.ts`, `.mts` and `.cts`,
    not `.d.ts`, `.tsx` or JavaScript, and `openapi.json` at the folder's root, in JSON.
*   **Direct calls by name only.** A call through an object, a callback, or an import that
    is not a relative path (`paths` of `tsconfig.json`, a package) is not followed.
*   **Tests are named only when their names are literal.** `test(\`with ${x}\`)` is left
    out. `describe` and `suite` give the groups, `test` and `it` the tests.
*   **Nothing is checked by running.** Running the tests, which would make a claim
    `test-backed`, is the work of `explore`, not built yet.
*   **Uncommitted changes are not seen.** The revision is the commit of `HEAD`; a file
    changed since is read as it is on disk. Commit before discovering.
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

## History

| Date | What changed |
|---|---|
| 2026-12-12 | `--regenerate` replaces a generated layer. |
| 2026-12-12 | `--out` makes its folder, and the file can be a generated layer that an author's document corrects. |
| 2026-12-12 | The player shows the evidence of a selected box, with a link to its lines when `--url` names a known host. |
| 2026-12-12 | First written, with the first cut of discovery. |
