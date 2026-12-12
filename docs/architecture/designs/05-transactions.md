---
title: "Design 5: Transactions"
type: design
area: architecture
number: 5
status: built
date: 2026-12-11
summary: "Build step 7 of design 1: how a document changes, by operations named by meaning that become splices of its text, with an exact inverse and a patch for the player."
---

# Design 5: Transactions

*   **Status:** Drafted and built on 2026-12-11, in build step 7 of
    [design 1](01-the-lonely-chart-language.md). The owner has not reviewed it yet.
*   **What works:** the function `lcl::transaction::apply` applies a transaction to the
    text of a document and returns the new text, its diagnostics, its plan, the patch for
    the player and the inverse. Only code calls it: no command, no studio and no agent tool
    sends a transaction yet.
*   **Owner's request:** [design 1, contract 3](01-the-lonely-chart-language.md): "A
    transaction is an ordered list of operations: `add`, `remove`, `set` a property, `move`
    in order or between parents, `rename` an identifier with every reference to it. A
    transaction is applied whole or not at all. Its result is the new tree, the
    diagnostics, the inverse transaction for undo, and the patch for the scene."
*   **The page that explains it:** [the compiler, "How a transaction changes a
    document"](../compiler.md#how-a-transaction-changes-a-document).

## 1. Goals

*   **Goal 1.** An edit changes only the bytes it is about. Comments, blank lines, quotes
    and the author's spacing elsewhere stay as they were (design 1, verification 2).
*   **Goal 2.** Undo is exact: the inverse of a transaction gives back the same bytes.
*   **Goal 3.** An edit names what it changes by meaning, by keys and identifiers, so that
    the studio, an agent and a second person who edited the list meanwhile still reach the
    same thing.
*   **Goal 4.** A drag fits in a frame: one transaction at 1,000 objects, with its patch, in
    under 16 milliseconds in the browser
    ([the budgets](../architecture.md#budgets-to-measure)).
*   **Goal 5.** The player updates what changed instead of building the scene again.

Out of scope: merging the edits of two people who work at the same time, the history of
undo in the studio, and the command or agent tool that sends a transaction. Each arrives
with its milestone.

## 2. Decisions

**Decision 1. Every operation becomes splices of the text.** A splice replaces the bytes
from one offset to another with a new text. The syntax tree locates what to change, and the
change is made in the text, so everything the operation does not touch keeps its bytes. The
alternative, changing the tree and printing it, would rewrite the layout of the whole file,
which is what the formatter does when it is asked ([design 4](04-the-canonical-form.md)),
and what an edit must not do (design 1, decision 11).

**Decision 2. A path names its target by keys and identifiers.** A path is made of segments
joined by `/`, such as `model/entities/receiver/title`. In a mapping, a segment is a key.
In a list, it is the name of an item: its `id`, or for an appearance its `entity` or its
`relation`, or for a list of names the name itself. `#n` names the item at position `n`,
counted from 1, for the lists whose items have no name, such as the actions of a scene. A
position changes when someone adds an item above, and an identifier does not, so a path by
identifier keeps its target.

**Decision 3. A value is a text or LCL as written.** `Value::Text` is written with quotes
only when the parser would read it otherwise, by the rule of the formatter
([design 4, decision 3](04-the-canonical-form.md)), so an author never has to think about
quotes. `Value::Source` is LCL written by its sender, such as `[960, 540]` or several lines
of a mapping, and its indentation is adjusted to where it goes. Inside `[ ]` or `{ }`, a
value must fit on one line.

**Decision 4. A transaction is applied whole or not at all.** Each operation sees the
document as the ones before it left it. The transaction is refused, and the document left
unchanged, when an operation cannot apply, such as a path that names nothing, and when the
result does not parse. A refusal names the operation and says why in words for a person.
A result with an error of a later stage is accepted with its diagnostics, because an author
in the middle of an edit passes through invalid states (design 1, contract 3).

**Decision 5. A new key takes its place in the order of the schema.** `set` of a key that a
mapping does not have adds it before the first key that the schema lists after it
([design 4, decision 1](04-the-canonical-form.md)), at the indentation of its neighbors. A
document edited in the studio stays close to its canonical form, and a later `fmt` moves
little.

**Decision 6. A removal takes the comments just above what it removes.** A comment on its
own line directly above a key or an item describes it, so it goes with it. A blank line
above it is the author's paragraph and stays. A comment at the end of a line goes with its
line.

**Decision 7. A move carries the lines of its item.** `move` cuts an item with its comments
and puts the same lines in the target list, moved to that list's column, so that an item
moved from one scene to another keeps its layout. Its position is counted in the list as it
is after the move, so moving the first of three items to position 3 makes it the last.

**Decision 8. A rename changes every place the identifier is written.** The resolution
stage lists them: where the identifier is declared, each reference to it including the half
of `view/name`, and each expression that reads it, such as `=height * 2`. A rename is
refused when the new identifier is not one, when it already names something, and when the
old one names nothing. A comment that mentions the identifier is the author's text and is
not changed. The document's own `id` names the file, not a thing of the document, so it is
changed with `set`.

**Decision 9. The inverse is a list of splices.** For each splice the transaction made, the
inverse holds the splice that puts back the bytes it replaced, the last first. Applying the
inverse gives back the exact bytes, and the inverse of the inverse gives back the edit, so
undo and redo are the same operation.

**Decision 10. The patch sends the smallest part that changed.** The patch compares the plan
before and the plan after, by identifier, and sends each part that differs, whole:

| What changed | What the patch sends |
|---|---|
| A view or a story was added, removed or moved, or there was no plan before | `Change::Plan`, the whole plan |
| The kind of a view, or which appearances it has or their order | `Change::View`, the view |
| The properties of an appearance, such as its place after a drag | `Change::Appearance`, the appearance |
| Which scenes a story has or their order | `Change::Story`, the story |
| The steps, duration, checkpoints or next scenes of a scene | `Change::Scene`, the scene |
| Nothing in the plan, as after an edit of a comment | Nothing: the patch is empty |
| The new document has an error | No patch: the player keeps the last scene that compiled |

A part is sent whole, and not as a list of changed fields, because a part is small and the
player replaces it by its identifier without merging anything.

## 3. Contracts

**Contract 1. The function.** `lcl::transaction::apply(source: &str, transaction:
&Transaction) -> Result<Applied, Refusal>`. `Applied` holds `source`, `diagnostics`,
`plan`, `patch` and `inverse`. `Refusal` holds `operation`, the position of the operation
refused counted from 1, or 0 when the result would not parse; `message`; and
`diagnostics`, the errors of the parse in that case.

**Contract 2. The operations.**

| Operation | Fields | What it does | It is refused when |
|---|---|---|---|
| `Set` | `path`, `value` | Gives the value at `path` a new value, or adds the key | The path leads through a missing key or item, or a new key is not a name |
| `Add` | `path`, `value`, `position` | Adds an item to the list, at `position` counted from 1 or at the end; adds the key with the item when the list does not exist | `path` is not a list, or the position is past the end |
| `Remove` | `path` | Removes the key or the item, with the comments just above it | The path names nothing |
| `Move` | `path`, `to`, `position` | Moves an item into the list `to`, the same list or another, at `position` | `path` is not an item, `to` is inside it, or an item on several lines goes into a list on one line |
| `Rename` | `from`, `to` | Changes the identifier and every place it is written | `to` is not an identifier or is taken, or `from` names nothing |
| `Splice` | `start`, `end`, `text` | Replaces the bytes from `start` to `end` | The offsets are not a range of characters of the document |

**Contract 3. The patch.** `lcl::transaction::diff(before: Option<&Plan>, after: &Plan) ->
Patch` gives the patch of decision 10, and `apply` returns it. The patch exists in memory;
the form in which it travels to a player in a browser follows the form of the plan, which
[decision record 10](../decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)
proposes.

## 4. Build steps

*   **Build step 1.** The resolution stage lists every place an identifier is written.
*   **Build step 2.** The operations as splices, the refusal and the inverse.
*   **Build step 3.** The patch, and the stages run on a tree already parsed, so that the
    plan before the transaction costs no second parse.

## 5. Verifications

*   **Verification 1.** Every operation of contract 2, on every path of every valid fixture,
    is either refused or gives a text that parses, and its inverse gives back the bytes.
*   **Verification 2.** Renaming each identifier of each valid fixture keeps the same
    diagnostic codes, and its inverse gives back the bytes.
*   **Verification 3.** Design 1, verification 2: setting one property of fixture 2, which
    has comments and irregular layout, changes only the bytes of that value.
*   **Verification 4.** A drag gives a patch of one appearance, an edit of a comment an empty
    patch, an error no patch, and a new view the whole plan.
*   **Verification 5.** A drag on the document of 1,000 entities, measured in V8, takes
    under 16 milliseconds.

## 6. Open questions

*   **Question 1.** Should the studio keep the tree and the plan of the document between
    transactions? A transaction would then parse once instead of twice. Natively, one parse
    of the 1,000 entities takes 3.9 of the 9.3 milliseconds of a drag, and the slowest drag
    in V8 left a margin of 0.9 milliseconds under the budget.
*   **Question 2.** Should a rename offer to change the comments that mention the
    identifier? Decided no by decision 8, until the studio shows a need.
*   **Question 3.** Why do 10 to 20 percent of the drags right after a series of
    compilations take longer than 16 milliseconds in V8, when none do after a series of
    renames? The note names two causes that fit, and a profile in a browser is to tell them
    apart before the studio is built on transactions.
*   **Question 4.** How are the transactions of two people who edit at once merged? Out of
    scope until collaboration is planned.

## 7. What the build changed

*   **2026-12-11.** Built as specified
    ([transactions](../../verification/2026-12-11-transactions.md)). The tests found that a
    `set` replaced the spaces the author put after a colon; decision 1 now replaces only the
    bytes of the value when one line replaces one line.

| Measure | Result |
|---|---|
| Operations applied on the 12 valid fixtures, each inverse exact | 5,009 |
| Operations refused, of which because the result would not parse | 1,576, 24 |
| Identifiers renamed with the same diagnostic codes, each inverse exact | 100 of 100 |
| A drag at 1,000 entities, native, median and slowest of 200 runs | 9.29 ms, 9.81 ms |
| A drag at 1,000 entities in V8, after a series of renames: median, slowest of 800 runs | 11.03 to 11.18 ms, 15.08 ms |
| The same, right after a series of compilations: median, runs over 16 ms | 11.67 to 12.01 ms, 88 of 600 |

*   **2026-12-11.** Question 3 is answered in Node's V8: on a quiet machine the tail does not
    come back (1 of 10,000 drags and renames over 16 milliseconds), and with every core busy
    it returns with its shape, so it is other work on the machine; memory growth and V8
    warming are ruled out. A browser profile is still to be made when the studio exists
    ([the slow drags](../../verification/2026-12-11-the-slow-drags.md)).
*   **2026-12-12.** The studio widened `apply`, as decision 6 of
    [design 10](10-the-studio.md) asked: `apply_with` takes options that count splices in
    units of UTF-16 and accept a result that does not parse when every operation is a
    splice; an operation by path is refused while the text does not parse; `Applied` gives
    the forward splices beside the inverse; and a `Session` keeps the tree and the last plan,
    with `locate` and `path_at`. The transaction types read and write JSON. Through the
    session, a drag at 1,000 entities takes a median of 4.5 milliseconds in V8, none of 800
    over 16
    ([the session](../../verification/2026-12-12-the-session-of-the-compiler-in-webassembly.md)).
