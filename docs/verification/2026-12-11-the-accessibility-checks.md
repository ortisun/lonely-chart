---
title: "The accessibility checks: every state of the player passes the criteria a machine can judge, and a page that breaks each one is refused"
type: record
area: verification
date: 2026-12-11
---

# The accessibility checks: every state of the player passes the criteria a machine can judge, and a page that breaks each one is refused

**Date:** 2026-12-11.

**What was run:** `packages/player/test/accessibility.test.ts` with Vitest in jsdom, on the
branch `feature/accessibility-checks`, cut from `develop` at `74f3965`.

**On what:** the player with the plans of the OSI Model and of the fixture
`09-checkpoints-and-choices`, the page of `main.ts` without a plan, and the pages of the
player, of the offline file and of `serve` as text.

**The result: eight states of the page pass: the start of a story, the end of a scene,
exploring in the story's view and in another view, a scene offering choices, the empty
state, a message, and the invitation to drop. A page written to break each rule gives the
nine problems expected, one for each, so the checks do not pass by finding nothing. Every
page gives `lang="en"`.**

**What it does not cover:** a screen reader, which the owner runs; the accessibility tree of
a real browser, which jsdom does not compute, so the accessible name is computed by the parts
of the algorithm the pages use (`aria-labelledby`, `aria-label`, a label, the text); the
size of targets and the visibility of focus, which depend on layout; and the criteria that
need judgment.

## The rules and the page that breaks them

| Criterion | Rule | The broken page gives |
|---|---|---|
| 4.1.2 | A control has an accessible name | `<button>` has no accessible name |
| 2.4.3 | No `tabindex` above 0 | `<button>` has tabindex 2 |
| 4.1.2 | `aria-pressed` is on a button, with an allowed value | `<span>` has aria-pressed but is not a button |
| 4.1.2 | Nothing focusable inside `aria-hidden` | `<div>` is hidden from screen readers but holds something focusable |
| 4.1.2 | An `id` is used once | the id "twice" is used 2 times |
| 1.3.1 | One first-level heading | the page has 0 first-level headings |
| 1.3.1 | No heading skips a level | `<h2>` skips from level 0 to level 2; `<h4>` from 2 to 4 |
| 1.3.1 | A navigation has a name | `<nav>` is a region without a name |

The rules on `aria-current`, empty headings and file inputs pass on the player and are not
broken on purpose in this page.

## Why not axe-core

axe-core is the library most audits use. Its license is the Mozilla Public License 2.0,
which is weak copyleft, and the project adds a dependency under such a license only after
the license review ([decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)).
The checks written here need no dependency. Should the review admit axe-core, it can run
beside them on the same states.
