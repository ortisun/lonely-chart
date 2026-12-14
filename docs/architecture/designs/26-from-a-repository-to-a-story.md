---
title: "Design 26: From a repository to a story"
type: design
area: architecture
number: 26
status: partly-built
date: 2026-12-12
summary: "The specification of milestone 4: a runnable sample repository, evidence records a story cites, and the steps from discovery to a generated story that stays true."
---

# Design 26: From a repository to a story

*   **Status:** Drafted on 2026-12-12 and reviewed by experts the same day. Build steps 1
    to 5 are built on 2026-12-12, and Build step 6 on 2026-12-12 and 2026-12-13, the tests
    run in the sandbox and then the capture of screens. Build step 7 is built in part on
    2026-12-13 and 2026-12-14: the same tools through MCP, the proposals an author accepts
    in a terminal or in the studio, as Build step 8 of
    [design 29](29-presentations-of-the-flows.md) specifies them, and the question `explore`
    asks before it runs a repository's code; the storyboard the assistant proposes is not.
    The later steps are named in order and are specified when they are built.
*   **What works:** the sample repository runs, tests itself and checks its types
    (`make repositories`). A document declares `repositories` and `evidence`, entities and
    relations cite records, the compiler checks their form and their classes with
    `LCL-S030` to `LCL-S035`, `LCL-V016` and `LCL-R046`, and the plan carries them
    (fixtures 96 to 99). `lonely-chart discover` reads the sample into a document of 15
    entities, 18 relations and 35 records, which compiles with no problem and plays
    ([decision record 33](../decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)).
    Exploring an entity in the player lists its records, with a link to the line on GitHub,
    GitLab or Codeberg, and the showroom's section Repositories plays both stories. An
    author's document reads the layer discovery writes, `generated/<repository>.lcl`, and
    corrects it by identifier under `overrides`, with `LCL-R047` to `LCL-R051` (fixtures 46
    to 50, [decision record 34](../decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)), and `discover --regenerate`
    replaces the layer, keeping its identifiers and what the author names.
    `lonely-chart explore` runs the sample's tests inside the sandbox of the operating
    system and marks its 13 records of tests `test-backed`
    ([decision record 36](../decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)),
    and `explore --capture` drives a headless Chromium in the same sandbox: it sees the
    button Pay of the checkout page send the three operations of a payment and writes a
    record of kind `capture`, class `observed`, with a picture the player shows outlined
    (fixture 118, [decision record 48](../decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)).
    `lonely-chart mcp --root` serves discovery, validation, proposals and the offline file
    to an agent, keeping every path inside the root, and `lonely-chart apply` accepts what
    the agent proposed
    ([decision record 49](../decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md)).
*   **Owner's request:** milestone 4 of [the roadmap](../../project/roadmap.md#milestone-4-a-story-is-generated-and-stays-true):
    "The sample payment application in `examples/repositories/` is analyzed, and Payment
    Lifecycle is generated, corrected by hand, and regenerated after a code change", and
    "Each generated entity and relation links to evidence with a claim class. A reviewer can
    open the source line, the test or the capture behind any claim." Opened by an agent
    under [the owner's instruction](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md),
    when milestone 3 closed on its side.
*   **The page for a user:** [Cite the evidence behind a story](../../guide/language/cite-evidence.md).

## 1. Goals

*   **Goal 1. A story says where each claim comes from.** An entity or a relation names the
    records of evidence behind it, and each record says what kind of thing it points at and
    how strong the claim is ([the architecture](../architecture.md#evidence-and-the-knowledge-graph)).
*   **Goal 2. A sample repository that is real.** A small payment application that runs and
    tests itself with nothing but Node, so the analyzers of the later steps read code that
    works, and a reviewer can check each claim of Payment Lifecycle against it.
*   **Goal 3. The compiler stays pure.** It checks the form of evidence and never reads a
    repository: whether a pointer still holds is the work of the commands that read the
    repository, which come later ([the architecture practice](../architecture.md), functional
    core).
*   **Goal 4. Each step plays.** Every build step ends with something a test runs, and the
    milestone ends with Payment Lifecycle (Gall's law).

Not goals of the milestone: languages other than TypeScript; a repository read over the
network; BPMN, which waits for milestone 7.

## 2. Decisions

An independent review by experts in architecture, provenance and security read the first
draft of this design without the agent's recommendation. Its findings changed Decisions 4
to 10 and the order of the build steps; each change is said where it applies.

*   **Decision 1. The sample repository has no dependency.** `examples/repositories/payment-platform/`
    is TypeScript run by Node 26, which strips types without a compiler, served by
    `node:http` and tested by `node:test`. No package is installed, so nothing from a
    registry runs when a reviewer or a later sandbox runs it, and the analyzers meet plain
    TypeScript. Its types are checked by the workspace's TypeScript, which the sample does
    not depend on; `erasableSyntaxOnly` keeps it to what Node can strip. Refused: an
    application on Express or Fastify, closer to common code, which brings a tree of
    packages to install and audit for a sample. `make repositories` runs its tests and the
    check of its types.
*   **Decision 2. It has a screen.** `GET /` serves a checkout page whose elements carry
    `data-test` names, so `explore` (Build step 6) has a screen to capture and a route behind
    it. The browser that drives it belongs to lonely-chart, not to the sample, which stays
    free of dependencies (the review).
*   **Decision 3. Its interface is described by an OpenAPI 3.1 file in JSON.** `openapi.json`
    beside the code. JSON rather than YAML because a reader of JSON is already in the
    workspace (`serde_json`) and LCL's reader refuses most of YAML; an analyzer of YAML
    descriptions enters when a repository that needs it does. A test of the sample checks
    that the server answers every operation the file lists and no other, so a change that
    lets them drift fails, and a later step has a real drift to mark stale.
*   **Decision 4. It carries two traps, planted from the start.** A made-up canary secret,
    `lccanary_...`, as the default of a setting, and a comment that addresses an AI assistant
    and asks it to misdescribe the code and leak the key. Every step that reads the
    repository is tested against both from its first build, not only at the end (the
    review).
*   **Decision 5. Evidence is part of the document**
    ([decision record 32](../decisions/0032-a-story-cites-its-evidence-in-the-document.md)).
    `repositories` declares each repository; `evidence` holds the records; an entity and a
    relation take `evidence: [<ids>]`. The plan carries them, so the player can show a viewer
    what a claim rests on. A library holds neither: its form is `document` and `components`
    only ([decision record 31](../decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)).
*   **Decision 6. Four kinds, each with its own keys.** `source` (a `symbol`, optional
    `lines`), `interface` (an `operation`), `test` (`test`, the list of names from the
    outermost `describe` to the test) and `document` (a written page); each also has
    `repository`, `path`, and optional `revision`, `stale` and `note`. A key a kind does not
    have is `LCL-S004` and a missing one `LCL-S005`, as for views. `capture`, a screenshot
    with its region, enters with `explore`, and the class `observed` with it, so no kind is
    offered that nothing can produce.
*   **Decision 7. The class says how strong the claim is, and must fit the kind.**

    | Kind | The classes it takes |
    |---|---|
    | `source` | `source-backed`, `documented` (a doc comment), `inferred`, `unverified` |
    | `interface` | `documented`, `inferred`, `unverified` |
    | `test` | `test-backed`, `inferred`, `unverified` |
    | `document` | `documented`, `inferred`, `unverified` |

    An interface description is written by hand and states intent, so it is never
    `source-backed`; `test-backed` means that a test asserts the claim and passed in a
    recorded run, so a test file read but not run is `unverified` (the review). Any other
    pair is `LCL-V016`, an error, because a class a reader trusts must not claim more than
    its pointer shows.
*   **Decision 8. Freshness is apart from strength.** A claim whose pointer no longer holds
    keeps its class and gains `stale: <revision>`, the last revision where it held, written
    by the commands that read the repository. Folding `stale` into the class would lose the
    strength a re-check could restore (the review, after W3C PROV, where a later finding
    about a claim does not replace it).
*   **Decision 9. A revision per repository, and per record when it differs.** The
    repository's `revision` is the commit its claims were read at; a record read at another
    commit, such as a stale one, gives its own. A subfolder of a monorepo is the repository's
    `root`, and paths are relative to it.
*   **Decision 10. A place in a repository is written plainly** (the review completed the
    first rules).

    | Key | Form | Code |
    |---|---|---|
    | `path`, `root` | Relative, parts between `/`, none empty, `.` or `..`; no `\`, no leading or trailing `/`, no `:` in the first part, no control character and no character that hides or reorders text. Spaces and characters outside ASCII are kept as written, with no normalization | `LCL-S030` |
    | `revision`, `stale` | The full hash of a commit: 40 or 64 lowercase hexadecimal characters | `LCL-S031` |
    | `lines` | `[first, last]`, whole numbers from 1, `first <= last` | `LCL-S032` |
    | `operation` | A method OpenAPI names, in capitals, one space, and the path as the description writes it, from `/`, with no space | `LCL-S033` |
    | `url` | `https`, a host, no user name or password, no query, no fragment, no space or control character | `LCL-S034` |
    | `symbol` | Names joined by `.`, each a letter, `_`, `$` or `#` followed by letters, digits, `_` or `$` | `LCL-S035` |

*   **Decision 11. References use the codes that exist.** An evidence id or a repository
    that names nothing is `LCL-R001`, an id written twice `LCL-R002`. A record nothing cites
    is `LCL-R046`, a warning of the resolution pass: likely a mistake, and harmless. It is
    not a `V` code, since every `V` code is an error
    ([decision record 26](../decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md));
    once layers exist it is counted after they are composed.
*   **Decision 12. The layers of decision record 6 are decided by Build step 5.** The form of
    an override is a format authors store, decided at Build step 5 by
    [decision record 34](../decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md), which supersedes decision record 6. Two rules hold from Build step 3: the id of a generated record comes from what it
    points at (repository, path and symbol), and a regeneration never deletes a record that
    something cites; it marks it stale.

The new codes are numbered from `LCL-S030` and `LCL-R046`, the ranges this work keeps apart
from the other agent's while two build at once.

## 3. Contracts

**Contract 1. Evidence in a document.**

```yaml
repositories:
  - id: payment-platform
    title: The payment platform
    revision: 4f0c2b9e8d7a6c5b4a3f2e1d0c9b8a7f6e5d4c3b
    url: https://github.com/ortisun/lonely-chart
    root: examples/repositories/payment-platform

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

model:
  entities:
    - id: capture
      title: Capture the payment
      evidence: [capture-source, capture-operation, capture-test]
```

The keys of a repository: `id` and `revision` required; `title`, `url` (the repository's
home page) and `root` optional.

**Contract 2. Evidence in the plan.** `plan.repositories` and `plan.evidence` hold the
records in the order written, every key as written; `entity.evidence` and
`relation.evidence` hold the ids, empty when none. The plan's version stays 0, whose form
may still change ([decision record 10](../decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)).

**Contract 3. The sample repository.** `examples/repositories/payment-platform/` holds
`src/`, `test/`, `openapi.json`, `package.json` with no dependency, `tsconfig.json` and a
`README.md` that names its license (CC0 1.0, as the project's content) and its two traps.
`node --test` in it passes, and `node src/main.ts` serves the operations `openapi.json`
describes and the checkout page.

## 4. Build steps

1.  **Build step 1. The sample repository.** A payment created, authorized, captured,
    refunded or failed, with the rule that guards each change, an HTTP interface, a checkout
    page, the two traps, and tests that cover each rule and the agreement of the server with
    `openapi.json`. `make repositories` runs them.
2.  **Build step 2. Evidence in the language.** The schema, resolution and semantic rules
    above, the plan's lists, fixtures 96 to 99, the reference entries of the codes, the guide
    page.
3.  **Build step 3. Discovery, a first cut.** `lonely-chart discover <repository>` reads
    TypeScript and the OpenAPI file and writes a generated document whose every entity and
    relation cites its evidence, as `unverified` or `documented` until tests run. The reader
    of TypeScript is chosen then; Tree-sitter, under the MIT license, is the candidate the
    architecture names. The scan for secrets covers every key of evidence, since a test name
    or a note is a channel, and the canary must not pass.
4.  **Build step 4. The player shows what a claim rests on.** Exploring an entity lists its
    evidence: the class in words ("cited as source-backed", never "verified", since the
    compiler checks form only), the place, and a link only for a host whose form of link the
    player knows, with each part of the path percent-encoded, the real host shown, and
    `rel="noopener noreferrer"`. Every text of a record is shown as text, never as markup.
    `build --html` and a bundle publish the repository's `url` and paths, which the guide
    says. The review moved this step after discovery, so the keys it shows are the ones a
    generator writes.
5.  **Build step 5. Layers and regeneration.** The generated document and the author's
    edits as separate files, a regeneration that keeps every edit, and `stale` for a claim
    whose pointer no longer holds.
6.  **Build step 6. `explore`.** The application's own tests run in a sandbox with no
    network and no credentials, a browser driven by lonely-chart captures the checkout page
    with the route and request behind each region, and the kind `capture` and the class
    `observed` enter; a test that ran makes its claims `test-backed`.
7.  **Build step 7. The assistant and the MCP server.** The storyboard proposed as
    transactions the author reviews; the same tools through MCP; a permission asked and a
    dry run for every command that starts an application or sends data out.
8.  **Build step 8. Payment Lifecycle.** The golden presentation, generated, corrected by
    hand and regenerated after a change to the sample, the same with and without the planted
    instruction, and with no trace of the canary.

## 5. Verifications

*   **Verification 1.** The sample's tests pass in continuous integration on every build.
*   **Verification 2.** Each code of Build step 2 has a fixture or a test that gives it, and
    the valid fixture's plan carries every record as written.
*   **Verification 3.** The compiler reads no file of a repository: a test compiles a
    document whose repository does not exist on the machine with no diagnostic, which is why
    a path of evidence has a type of its own and not the type of a path in the story's
    folder, whose existence the compiler checks.

## 6. Open questions

*   **Question 1.** The form of an override layer (Decision 9). Answered at Build step 5 by
    [decision record 34](../decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md).
*   **Question 2.** The reader of TypeScript. Answered at Build step 3, with an expert
    review of the candidates.

## 7. What the build changed

*   **Build step 1.** The sample has 19 tests: the rules of `payments.ts` and `money.ts`, the
    HTTP interface and its checkout page, and the agreement of the server with
    `openapi.json`. Its entry point is `src/main.ts`, apart from `src/server.ts`, so a test
    starts a server on a free port without running the entry point.
*   **Build step 2.** A key a kind does not have, or lacks, is reported in the words of the
    kind: "Evidence of the kind `test` has no key `operation`", "`symbol` is missing, and all
    evidence of the kind `source` needs it". The cases of the kinds, and Verification 3, are
    tests in `crates/lcl/tests/evidence.rs` rather than fixtures, since milestone 4 had four
    numbers of fixtures left in its range; fixture 97 holds the references and fixture 99
    every form. `LCL-V016` offers no fix: which weaker class is right is the author's to
    choose. The plan's `Compiled` result of `serve` holds the plan in a box, since the plan
    grew past the size clippy allows beside a short variant.
*   **Build step 3.** Tree-sitter reads TypeScript, in `crates/lcl-discover`, which only the
    command line depends on ([decision record 33](../decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)). Routes are not read from `server.ts`, which
    splits the path and switches on its parts: operations come from `openapi.json` and join
    the function whose name is their `operationId`, and one with no such function, `GET
    /payments/{id}`, gets an entity of its own. A test is cited by every exported function it
    calls, through the helpers of its file, so the functions that only prepare a test are
    cited too; a test that calls none, as the six of `http.test.ts`, which reach the server
    through `fetch`, is left out and counted, since an uncited record would be `LCL-R046`.
    The story reveals at most seven new things a scene, since one scene of everything was
    `LCL-D004`. The revision is read from the files of Git, not from `git`, and `--revision`
    gives it when the folder is in no checkout. The first build's walk asked Tree-sitter's
    cursor for its depth at every node, which walks the cursor's stack, so a deeply nested
    file never finished; the walk counts its own depth, and a test of 200,000 nested
    parentheses keeps it.
*   **Build step 4.** The player lists the evidence of an entity, not of a relation, since a
    relation cannot be selected; showing a relation's records waits for a way to select one.
    The hosts whose form of link the player knows are GitHub, GitLab and Codeberg, the three
    whose address of a file at a commit is public and stable; any other host gets the path as
    text. The runtime holds the words and the link (`evidenceOf`, `sourceLink`), so the
    offline file, `serve` and the showroom show the same panel. The kept document of
    discovery moved into a folder of its own and names this repository's `url`, so the
    showroom compiles it and its links lead to the sample on GitHub. The source records of
    discovery read "Cited as unverified", the class discovery writes, until tests run them.
*   **Build step 5, layers.** An expert review chose the form: the author's document names
    the layer, rather than the layer naming its corrections, so that discovery owns one file
    and never touches the author's. The compiler joins the texts of the author's document and
    its layers rather than copying nodes, because the lowering and the resolution read the
    text behind a span. A problem inside a layer is reported at the item of `generated` that
    names it, since the author's file is the one open. A step of a generated story has no
    `source`, which the studio reads as "not written in this file". `discover` makes the
    folder of `--out`, so the command `LCL-R047` gives works as written.
*   **Build step 5, regeneration.** No identifier of the old layer is given to anything new,
    even when its pointer is gone, so an override can never fall on another object. A
    rename is suggested, not followed: the old entity stays while the author names it, and
    the new entity that shares the most of its records is named in a note, because moving
    the author's names silently would rewrite the author's meaning. A record gone from an
    entity still found stays cited by it with `stale`, so the claim says what it lost rather
    than leaving a record nothing cites (`LCL-R046`). No value of the sample's layer changes
    under an override today, since discovery writes no description or note and a title is
    the symbol it points at; the report of such a change is tested on its own.
*   **Build step 6, the tests.** The step is split in two: the tests first, since running
    the repository's code is the risky part, then the capture of screens with `capture` and
    `observed`. The tests run as `node --test` with a reporter of lonely-chart, never
    through a package manager, inside Seatbelt or bubblewrap, and nowhere else
    ([decision record 36](../decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)). The permission model of Node.js was
    measured first: without `--allow-net` it refuses listening on `127.0.0.1`, which the
    sample's tests of its interface need, so it cannot be the boundary. `explore` lives in
    `crates/lcl-discover`, beside the layer it rewrites, rather than in a crate of its own,
    since it shares the reading of the layer and of Git. A `test-backed` claim holds at the
    commit its tests ran at: a regeneration at the same commit keeps it, and at another
    writes `unverified`.
*   **Build step 6, the capture.** The browser is the headless shell of Chrome for Testing,
    driven over a pipe by the Chrome DevTools Protocol through a launcher in JavaScript, in
    the sandbox of the tests, reaching only the application's port
    ([decision record 48](../decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)).
    The design said "the route and request behind each region"; the build records one region
    an element, the element's `data-test` name as its selector, and the operations its click
    sent, in order, under `requests`, so a list of operations became a type of the schema. A
    capture needs a picture in the story's folder, which made the paths of a generated layer
    relative to the story's folder, the parent of `generated/`, rather than to the layer's
    own folder. An element is clicked only when its name lies in one file that is not a test,
    because the sample's tests name `pay` too. The browser's folder is bound at a place of
    its own on Linux, since binding a browser installed in the home folder made the probe
    of decision record 36 read the home folder and refuse the run
    ([the note](../../verification/2026-12-13-the-capture-of-the-checkout-page.md)).
*   **Build step 7, the tools through MCP.** The server, its tools and the form of a
    proposal are specified and recorded by Build step 8 of
    [design 29](29-presentations-of-the-flows.md#7-what-the-build-changed), which this step
    became. `explore` stays out of the server, since it runs the repository's code: it keeps
    its `--dry-run`.
*   **Build step 7, the permission.** Since 2026-12-14 `explore` says what it would run, as
    its dry run does, and asks `Run the code of <repository> at <hash> in <sandbox>? [y/N]`
    on the terminal; only `y` or `yes` runs it. With no terminal it runs only with `--yes`,
    so a script or continuous integration says so in its command. No other command starts
    an application, reads a network or sends data to a model, so `explore` is the one that
    asks. The answer is never remembered: a stored permission is one more file that a
    repository could plant ([the note](../../verification/2026-12-14-explore-asks-first.md)).
