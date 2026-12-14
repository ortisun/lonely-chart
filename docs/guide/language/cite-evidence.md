---
title: "Cite the evidence behind a story"
type: guide
area: language
date: 2026-12-12
summary: "Declare the repository a story is about, write records of evidence that point into it, cite them from the model, choose the class each claim deserves, and correct what the compiler reports."
---

# Cite the evidence behind a story

A story about a system makes claims: a payment is captured once, a refund gives back at
most what was taken. Evidence says where each claim comes from, so a reviewer can open the
line, the test or the page behind it. This page shows how to declare a repository, write
records that point into it, cite them from the model, choose how strong each claim is, and
correct what the compiler reports.

## What it does

A document declares each repository once, at the commit its claims were read at. Each record
of evidence points at one place in a repository and says how strong a claim it backs. An
entity or a relation names the records it rests on. The compiler checks that each record is
written plainly and that its class fits what it points at, then carries the records into the
plan, so a player can show them. It never opens the repository: whether a record still holds
is the work of the commands that read it, `discover --regenerate` and `explore`
([design 26](../../architecture/designs/26-from-a-repository-to-a-story.md)). The one file a
record names that the compiler checks is a capture's picture, since it lies in the story's
folder.

```mermaid
flowchart LR
    repository["repositories:<br/>payment-platform<br/>at one commit"] --> record["evidence:<br/>kind, claim,<br/>path and what it points at"]
    record --> entity["an entity or a relation<br/>evidence: [ids]"]
    entity --> plan["the plan carries<br/>the records and the ids"]
    record -. "checked: form and class,<br/>never opened" .-> compiler["the compiler"]
```

The solid arrows say what names what; the dotted arrow says what the compiler checks.

## Declare the repository

Write `repositories` after `imports`. Give each repository an `id`, the full hash of the
commit as `revision`, and, if you want, a `title`, the `https` address of its home page as
`url`, and the folder its paths start from as `root`:

```yaml
repositories:
  - id: payment-platform
    title: The payment platform
    revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd
    url: https://github.com/ortisun/lonely-chart
    root: examples/repositories/payment-platform
```

Take the revision from the repository itself:

```bash
git rev-parse HEAD
```

A branch such as `main` or a short hash is refused, since a branch moves and a short hash
can come to name another commit. `root` is for a repository that holds several projects,
such as this one, where the sample application lives in a folder.

## Write the records

Write `evidence` after `repositories`. Each record has an `id`, a `kind`, a `claim`, the
`repository` it points into and the `path` of the file, relative to the root. Then the keys
of its kind:

| Kind | It points at | Its keys |
|---|---|---|
| `source` | A declaration of the code | `symbol`, such as `capturePayment` or `PaymentStore.save`; `lines`, `[first, last]`, if you want |
| `interface` | An operation of an interface description | `operation`, such as `POST /payments/{id}/capture`, as the description writes it |
| `test` | A test | `test`, its names from the outermost group to the test, as a list |
| `document` | A written page of the repository | Nothing more |
| `capture` | What a browser saw of the running application | `image`, the picture, from the story's folder; `route`, the page, such as `GET /`; if you want, `selector`, the element; `region`, `[x, y, width, height]` of the element in the picture's pixels; `requests`, the operations a click on it sent, in order |

A capture's `path` is the file of the repository that names the element. Its `image` is a
file of the story, not of the repository, so the compiler checks that it is in the story's
folder. `lonely-chart explore --capture` writes captures
([Explore a repository](../repository/explore-a-repository.md#capture-the-pages)):

```yaml
  - id: pay-seen
    kind: capture
    claim: observed
    repository: payment-platform
    path: src/page.ts
    image: captures/checkout.png
    route: GET /
    selector: '[data-test="pay"]'
    region: [864, 859, 832, 81]
    requests: [POST /payments, 'POST /payments/{id}/authorize', 'POST /payments/{id}/capture']
```

Fixture 117 (`tests/fixtures/valid/117-capture/`) holds this record in XML, where each
operation of `requests` is an `<operation>` element.

Every kind may also have a `note` for the reader, and a `revision` when the record was read
at another commit than the repository's.

## Choose the class of each claim

The `claim` says how strong a claim the record backs. Each kind takes only the classes it can
show:

| Kind | The classes it takes |
|---|---|
| `source` | `source-backed`, `documented` (a comment in the code), `inferred`, `unverified` |
| `interface` | `documented`, `inferred`, `unverified` |
| `test` | `test-backed`, `inferred`, `unverified` |
| `document` | `documented`, `inferred`, `unverified` |
| `capture` | `observed`, `inferred`, `unverified` |

An interface description is written by hand and states what is intended, so it documents a
claim and never backs it as source. `test-backed` means that the test asserts the claim and
passed in a run you recorded; a test you only read is `unverified`. `lonely-chart explore`
runs a repository's tests in a sandbox and writes `test-backed` for each test that passed
([Explore a repository](../repository/explore-a-repository.md)). `observed` means that a
browser saw the running application do it, and only a capture takes it. When in doubt,
choose the weaker class: a reader trusts a story by its classes.

## Cite the records

An entity or a relation names its records in `evidence`:

```yaml
model:
  entities:
    - id: capture
      title: Capture the payment
      evidence: [capture-source, capture-operation, capture-test]
  relations:
    - {id: then, from: authorize, to: capture, label: then, evidence: [life-of-a-payment]}
```

## A worked example

The file `capture.lcl` below is
[fixture 96](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/96-evidence),
a story about two steps of the sample payment platform of
`examples/repositories/payment-platform/`. Its records point at the function that captures,
the operation of `openapi.json`, a test, the function that authorizes and the readme:

```yaml
evidence:
  - id: capture-source
    kind: source
    claim: source-backed
    repository: payment-platform
    path: src/payments.ts
    symbol: capturePayment
    lines: [58, 65]
  - id: capture-operation
    kind: interface
    claim: documented
    repository: payment-platform
    path: openapi.json
    operation: POST /payments/{id}/capture
  - id: capture-test
    kind: test
    claim: unverified
    repository: payment-platform
    path: test/payments.test.ts
    test: [a captured payment cannot be captured again]
    note: Read in the file, not run.
```

Check it, then build its plan:

```bash
lonely-chart validate capture.lcl
lonely-chart build capture.lcl
```

```text
Checked 1 file: no problems.
Wrote `capture.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan holds each record with every key, `null` where the record writes none, and each
entity holds the ids it cites. The first record of `capture.plan.json`, taken out of its
list:

```json
{
  "id": "capture-source",
  "kind": "source",
  "claim": "source-backed",
  "repository": "payment-platform",
  "path": "src/payments.ts",
  "symbol": "capturePayment",
  "lines": [
    58,
    65
  ],
  "operation": null,
  "test": null,
  "revision": null,
  "stale": null,
  "note": null
}
```

The `evidence` of the two entities, `authorize` then `capture`, is
`["authorize-source"]` and `["capture-source", "capture-operation", "capture-test"]`.

Two mistakes, and what `validate` reports for each. A short hash as the revision:

```text
error[LCL-S031]: `revision` takes the full hash of a commit, 40 or 64 lowercase hexadecimal characters, and `076d833` is not the full hash of a commit. A branch moves and a short hash can come to name another commit, so a reviewer could open other code.
  --> wrong.lcl:12:15
   |
12 |     revision: 076d833
   |               ^^^^^^^

Checked 1 file: 1 error, 0 warnings, 0 info.
```

The operation of `openapi.json` claimed as `source-backed`:

```text
error[LCL-V016]: Evidence of the kind `interface` cannot be `source-backed`. An interface description is written by hand and states what is intended, not what the code does. It takes `documented`, `inferred`, `unverified`.
  --> wrong.lcl:26:12
   |
26 |     claim: source-backed
   |            ^^^^^^^^^^^^^

Checked 1 file: 1 error, 0 warnings, 0 info.
```

## When it goes wrong

| What `validate` reports | Why | What to do |
|---|---|---|
| `` error[LCL-S030]: `path` takes a path inside the repository ... `` | The path starts or ends with `/`, climbs with `..`, has a `\`, a drive or a hidden character | Write it from the repository's root, parts joined by `/` |
| `` error[LCL-S031]: `revision` takes the full hash of a commit ... `` | A branch, a tag or a short hash | Paste what `git rev-parse HEAD` prints |
| `` error[LCL-S032]: `lines` takes `[first, last]` ... `` | Not two whole numbers from 1, or written backwards | Write the first and the last line; the fix swaps a backwards range |
| `` error[LCL-S033]: `operation` takes a method in capitals ... `` | A method in lowercase, no `/`, or two spaces | Write it as `POST /payments`; the fix puts the method in capitals |
| `` error[LCL-S034]: `url` takes the `https` address ... `` | Not `https`, or a token, a query or a fragment in it | Write the home page's address, with no credentials |
| `` error[LCL-S035]: `symbol` takes names joined by `.` ... `` | A space, a call or an empty name | Write the declaration's name, such as `PaymentStore.save` |
| `` error[LCL-S005]: `symbol` is missing, and all evidence of the kind `source` needs it. `` | A key of the kind is missing | Add it |
| `` error[LCL-S004]: Evidence of the kind `test` has no key `operation`. `` | A key of another kind | Remove it, or change the kind |
| `` error[LCL-V016]: Evidence of the kind `interface` cannot be `source-backed`. ... `` | The class claims more than the kind shows | Choose a class the message lists |
| `` error[LCL-V016]: Evidence of the kind `source` cannot be `observed`. Only a capture of the running application shows a claim as observed. ... `` | `observed` on a kind that does not see the application | Choose a class the message lists |
| `` error[LCL-S005]: `image` is missing, and all evidence of the kind `capture` needs it. `` | A capture without its picture or its `route` | Add it |
| `` error[LCL-R004]: The package has no file `captures/none.png`. ... `` | The picture is not in the story's folder | Correct the path, or run `explore --capture` again |
| `` error[LCL-R003]: `../x.png` leaves the package. ... `` | The picture's path climbs out of the folder | Keep the picture inside the story's folder |
| `` error[LCL-S006]: `region` takes a region `[x, y, width, height]`, and this is a list. `` | Not four numbers | Write the element's place in the picture's pixels |
| `` error[LCL-S006]: `requests` takes operations in the order they were sent, ..., and this list is empty. `` | A click that sent nothing | Leave `requests` out |
| `` error[LCL-R001]: Nothing in this document is named `payments-platform`. ... `` | A record names a repository, or an entity a record, that the document does not hold | Correct the identifier; the fix gives the nearest one |
| `` warning[LCL-R046]: No entity and no relation cites the evidence `store-source`. ... `` | A record nothing cites | Cite it, or remove it |

Each code has its entry in [the reference of diagnostics](../../reference/diagnostics.md).

## Limits

*   **The compiler does not check that a record holds.** It checks how the record is written
    and whether its class fits its kind; the file, the symbol and the lines are not read.
    [`discover`](../repository/discover-a-repository.md) writes records from a
    repository, `unverified` or `documented`, and `discover --regenerate` marks a record whose
    symbol, operation or test is gone with `stale`, the last revision where it held, when
    the author's document still needs it
    ([Correct a generated story](../repository/correct-a-generated-story.md#regenerate-after-the-code-changes)).
*   **The player shows the evidence of an entity, not of a relation.** Exploring an entity
    lists its records with a link to the line on GitHub, GitLab or Codeberg
    ([Read what a claim rests on](../player/play-a-story.md#read-what-a-claim-rests-on));
    a relation cannot be selected, so its records stay in the plan.
*   **A picture is shown, not read.** The player shows a capture's picture with its
    element outlined; nothing checks what the picture shows, so look at it before you share
    the story, since a page can show a secret.
*   **What a story publishes.** The plan, a bundle and an offline file carry the repository's
    address and its paths. Leave `url` out of a story about a private repository that you
    share outside its team.
*   **A library holds no evidence.** Its form is `document` and `components` only.

## Related pages

*   [Decision record 32](../../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md):
    why evidence lives in the document, and why each rule.
*   [Design 26](../../architecture/designs/26-from-a-repository-to-a-story.md): the steps
    from a repository to a story.
*   [The plan](../../reference/plan.md#a-record-of-evidence): every key of a record in the
    plan.
*   [Check a document](check-a-document.md): run `validate` and read its output.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | The kind `capture` and the class `observed` ([decision record 48](../../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)). |
| 2026-12-12 | `explore` writes `test-backed`. |
| 2026-12-12 | `stale` is written by regeneration. |
| 2026-12-12 | The player shows the evidence of an entity; the limit that said it showed none now says it shows no relation's. |
| 2026-12-12 | `discover` writes records from a repository; the limit that said it was not built is gone. |
| 2026-12-12 | First written, with repositories, the four kinds of evidence and the classes they take. |
