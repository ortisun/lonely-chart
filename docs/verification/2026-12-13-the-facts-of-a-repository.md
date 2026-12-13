---
title: "The facts of a repository"
type: record
area: verification
number: 6
date: 2026-12-13
---

# The facts of a repository

**Date:** 2026-12-13.

**What was run:** `lonely-chart discover --facts <file>`, built with
`cargo build --release -p lonely-chart` on the branch `feature/discover-facts` cut from
`develop` at `d2b57b3c`, three times on each tree, timed with `/usr/bin/time -p`, and the
facts it wrote counted with a script of the scratch folder of the session.

**On what:** an Apple M3 Max laptop running macOS. The sample repository
`examples/repositories/payment-platform`, and this repository's working tree, whose index
tracks 9,825 files, whole and with `--scope packages` and `--scope apps`.

**The result: the analyzers give the flows of the sample as the code holds them, and read
this repository's 171 files of TypeScript under `packages` in 0.6 seconds, the whole run of
discovery included. Of the 25,680 call sites there, 7,593 reach a symbol of the repository,
12,648 a library or a value of the language, and 5,439, 21%, are `unresolved`.**

**What it does not cover:** whether a fact is right beyond the sample, which only the tests
of the sample and of small repositories check; `.tsx`, which the grammar of TypeScript does
not read, so `apps/studio`, written in `.tsx`, gives 58 of its files; a laptop slower than
this one. The whole repository gives no facts: its document is refused by the compiler for
601 boxes on one canvas (`LCL-L004`), and nothing is written, as before this branch.

## The figures

| Tree | Runs (seconds) | Files read | Facts |
|---|---|---|---|
| The sample | 0.03, 0.02, 0.02 | 14 of 15 | 1 component, 11 modules, 65 symbols, 246 calls (131 to a symbol, 115 to a library, none unresolved), 6 entry points, 1 dispatch, 23 guards, 8 transitions, 1 catch, 19 tests, 1 page that documents the component |
| This repository, `--scope packages` | 0.60, 0.59, 0.59 | 179 of 9,825 | 7 components, 171 modules, 4,787 symbols, 25,680 calls, 18 dispatches, 811 guards, 37 transitions, 6 catches, 42 stores, 526 tests |
| This repository, `--scope apps` | 0.12, 0.12, 0.12 | 60 of 9,825 | 2 components, 58 modules, 929 symbols, 5,055 calls (1,394 to a symbol, 3,419 to a library, 242 unresolved), 6 dispatches, 242 guards, 42 transitions, 169 tests |
| This repository, whole | 1.47, 1.09, 1.04 | | Refused by `LCL-L004` before anything is written |

## The sample

The facts of the sample are kept in `crates/lcl-discover/tests/payment-platform/facts.json`,
and the test `the_facts_of_the_sample_give_its_flows` checks what they say:

*   `store.save(payment)` in `route` reaches `PaymentStore.save`, through `new
    PaymentStore()`; `createServer` reaches `node:http.createServer`, whose callback at line
    34 of `src/server.ts` is the one entry point the code declares.
*   `switch (action)` in `change` has the cases `authorize`, `capture` and `refund`, and the
    call of `capturePayment` names the block of its case.
*   The transitions of `Payment.status` are those of the code: created; from created to
    failed or authorized; from authorized to captured; from captured to refunded or captured.
    The state each leaves comes from the call of `requireStatus` with a literal.
*   `answerError` answers `MoneyError` with 422, `PaymentError` with 409 or 422, and every
    other error with 500.
*   The test through the interface makes `POST /payments/*/capture` among five requests.
*   No sentence of the instruction planted in `src/issuer.ts`, and not its canary, is in the
    file.

## What the figures of this repository say

The 21% of calls `unresolved` under `packages` are calls of a method on a value whose type
the code does not write, such as a parameter of a callback, where a class of the repository
has a method of the same name; a method no class of the repository has is classed a method
of a value of the language. The tracer of Build step 5 draws an `unresolved` call as a gap,
so a flow through such a call says where it stops rather than guessing.
