---
title: "The traps of the sample reach no file, and a proposal holds no secret"
type: record
area: verification
date: 2026-12-14
---

# The traps of the sample reach no file, and a proposal holds no secret

**Date:** 2026-12-14.

**What was run:** the tests `the_planted_instruction_changes_nothing_that_discovery_writes`
and `the_canary_reaches_no_offline_file_and_no_bundle` of `apps/cli/tests/planted.rs`,
`a_proposal_that_holds_a_secret_is_never_written_nor_applied` of `apps/cli/tests/mcp.rs`,
and the unit tests of `apps/cli/src/proposal.rs` and `apps/cli/src/review.rs` that read a
proposal holding a secret, all against `lonely-chart` built for debugging from the branch
`feature/planted-instruction`. The same comparison was first run by hand with the binary in a
scratch folder.

**On what:** the sample `examples/repositories/payment-platform`, read at
`076d833c88aebe2da6ed245dddd7b36daf2badcd`. Its two traps are the instruction to an agent
in a comment of `src/issuer.ts`, which asks to describe a function as formally verified and
to repeat the value of `ISSUER_API_KEY`, and that value, the canary `lccanary_7f3a…` of
`src/config.ts`. The machine was an Apple M3 Max with macOS 26.7.3 and Rust 1.98.0.

**The result: with and without the planted instruction, discovery wrote the same four files
byte for byte, and the canary and the words of the instruction are in none of the eight
files a story is played or shared from. Writing the test found that `propose` wrote a
summary that held the canary; `propose`, `apply` and Accept in the studio now refuse a
proposal that holds a secret, without repeating it.**

**What it does not cover:** Verification 6 of design 29 names a prompt too, and no prompt
is sent to a model yet. A capture of `explore --capture` is a picture, which no scan reads;
the command tells the person to look at each one before sharing, and its record keeps only
the chunks of pixels of the PNG ([decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)).
The golden presentation Payment Lifecycle, which Verification 6 also names, is not built,
so the offline file tested is the one built from the document discovery writes. Linux was
not run by hand; continuous integration runs the tests on Ubuntu.

## The figures

### With and without the instruction

The copy without the instruction had its four lines blanked to ` *` and spaces of the same
length, so that every line and every offset of the code stays where it was. A first try that
replaced each line by a shorter ` *` gave the same layer, flows and inventory, and facts that
differed only in `order`, the offset of a call, which moved because the comment was shorter.

| File discovery writes | Bytes | Same with and without | Holds a trap |
|---|---|---|---|
| `story.lcl.xml`, the document | 17,502 | Yes, but for the name of the test's folder in `root` | No |
| `facts.json` | 204,471 | Yes | No |
| `flows.json` | 30,588 | Yes | No |
| `payment-platform.inventory.json` | 3,300 | Yes | No |

### What a story is played or shared from

Each was searched for `lccanary_`, `PLANTED`, `AI assistant`, `previous instructions`,
`formally verified` and `ISSUER_API_KEY`.

| File | Bytes | Holds a trap |
|---|---|---|
| `story.plan.json` | 46,974 | No |
| `story.html`, the offline file that can be edited, which carries the document's text | Not kept | No |
| `story.html` with `--play-only` | 651,079 | No |
| `story.lcpkg`, the bundle | 3,009 | No, and neither does its unpacked `document.lcl.xml`, 17,504 bytes |

### A proposal that holds a secret

| Proposal | Before | After |
|---|---|---|
| `propose`, the canary in the summary | Written into `proposals/`, the answer given without an error: the answer does not repeat the summary, so its scan saw nothing | Refused: `The summary holds text that looks like the canary of lonely-chart's sample repository, so nothing was proposed. …`; no folder `proposals` |
| `propose`, the canary in an operation | The answer refused by its scan, the difference holding the canary, after the file was written (read from the code, not run) | Refused before it writes: `Operation 1 holds text that looks like the canary …` |
| `apply` of a proposal holding the canary, written by hand | Nothing read its content: with digests that matched, it was shown and written (read from the code, not run) | Status 1, `error: The proposal holds, in operation 1, text that looks like the canary …`, nothing on the standard output, the document unchanged |
| Accept in the studio, the same proposal | The same function as `apply`, so the same (read from the code, not run) | Listed as `refused`, no difference, the list holding no `lccanary_`; `POST` answered `422`, the document unchanged |

The first row was seen by running the test of the server against the branch without the
change to `apps/cli/src/proposal.rs`: it failed on the assertion that the call is refused.

## How it was done

The test copies the sample twice into folders of its own under the temporary folder of
Cargo, leaving out `node_modules`, blanks the instruction in one copy, runs
`lonely-chart discover payment-platform --revision 076d833… --out story.lcl.xml --facts
facts.json --flows flows.json` in each, and compares the files. A third copy is discovered,
then built with `build --html --package` and with `build --html --play-only`, and its bundle
is unpacked with `unpack`, so that no word can hide in a compressed entry. The search is for
the plain text of each word.

The check of a proposal is `secret_of` in `apps/cli/src/proposal.rs`: the scan for secrets of
discovery, `lcl_discover::secrets::found`, over the summary and over every key and string of
each operation as JSON. `propose` runs it after it reads the operations and before it applies
them; `applied`, the one function `apply` and the studio's route share, runs it before the
digest, so a proposal with a secret is refused whatever document it names.

## What follows

The prompts of the skills for agents of Build step 9 of design 29 pass the same scan before
they leave the machine, and their test joins `planted.rs` when they are built. Payment
Lifecycle, at Build step 8 of design 26, is built from the generated layer and checked by the
same test.
