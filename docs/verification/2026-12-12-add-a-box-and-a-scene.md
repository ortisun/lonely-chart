---
title: "Add a box and add a scene"
type: record
area: verification
date: 2026-12-12
---

# Add a box and add a scene

**Date:** 2026-12-12.

**What was measured:** whether a person who starts from an empty folder reaches the
studio's home page, starts a story from the blank template, and draws it with **Add a box**,
the key R and **Add a scene**; whether each command writes a document that compiles, in the
canonical form, as one step of undo; and how long each takes to be said.

**What was run:** the tests of `crates/lcl` (`transaction.rs`: an item added to an empty `[]`
becomes a block list, a pair added inside brackets is written in braces, and the inverse
gives back the exact bytes), of `apps/cli` (`cli.rs`: an empty folder is served and lists no
document; a path that does not exist is refused), and of `apps/studio` (`adding.test.ts`: the
first and the second box on the blank template, a model with no list of entities, the
refusal without a view, Scene 2 after the only scene, a scene between two scenes of the OSI
Model, a scene that takes over a `next`, the refusal after a choice; `drawer.test.ts`: a
drawing placed on the blank template; `shell.test.tsx`: **Add a box**, R and two undos, and
**Add a scene** then a box revealed in it; the showroom's `showroom-studio.test.ts`: both
buttons in the states of the shell), then a run in Google Chrome by Playwright 1.58.0 at
1440 by 900 pixels, light and dark, on an empty folder served by `lonely-chart serve`.

**On what:** an empty folder; the template `blank` of `libraries/templates/`. An Apple M3
Max.

**The result:**

| Check | Light | Dark |
|---|---|---|
| `serve` on the empty folder | serves, and prints both addresses | the same |
| Blank, title How tea is made, Enter | opens `how-tea-is-made.lcl` | the same |
| **Add a box** said after | 147 ms | 65 ms |
| What is said | "Added Box at 800, 440. Press Enter to write its words, or A to connect it." | the same |
| The inspector shows | Box | Box |
| R on the canvas said after | 105 ms | 19 ms |
| Box 2 goes to | 800, 200 | 800, 200 |
| **Add a scene** said after | 137 ms | 140 ms |
| The storyboard chooses | Scene 2, the second of two cards | the same |
| A box added then is revealed in | Scene 2 | Scene 2 |
| The file is in the canonical form and has no problem | yes | yes |
| Messages in the console | none | none |

*   The first run could not begin: `serve` refused the empty folder with "There is no `.lcl`
    file". A folder is now served with or without documents.
*   Before the correction of the compiler, a box added to the blank template was refused
    as a text that does not parse: `actions: []` took `reveal: box` inside its brackets. The
    drawer had the same fault on that template.
*   The first scene added was written in braces on one line, where its actions grew inside
    brackets; written in block style, its actions go on lines of their own.

**What it means:** a person can start from nothing and draw a story of several scenes on
the canvas, without the code: a folder, a title, boxes and scenes.

**What it does not show:** a newcomer doing it in a session with a person; a box of another
shape added in one step; the first steps of a blank canvas, which are not built.

**Reproduce:** `pnpm exec vitest run apps/studio/test/adding.test.ts apps/studio/test/shell.test.tsx`,
`cargo test -p lcl --test transaction` and `cargo test -p lonely-chart --test cli serve_`;
then `pnpm studio`, `cargo build --bin lonely-chart`, run `lonely-chart serve` on an empty
folder, open the address that ends with `studio/`, press Blank, type a title and press Enter,
then **Add a box**, R and **Add a scene**.
