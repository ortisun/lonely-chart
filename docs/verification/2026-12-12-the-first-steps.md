---
title: "The first steps"
type: record
area: verification
date: 2026-12-12
---

# The first steps

**Date:** 2026-12-12.

**What was measured:** whether a story started from the blank template lists its first
steps, ticks each one from the document as a box, a connection and a scene with a box are
added, says when all three are done, and stays closed once closed; and whether a finished
story is offered none.

**What was run:** the tests of `apps/studio` (`first-steps.test.ts`: the three steps on the
blank template, each ticked in turn by a box shown, a connector and a reveal in a later
scene, a reveal in the first scene that ticks nothing, the OSI Model with all three done and
not blank, the state kept by path, the limit of 50 documents, a broken value read as none;
`shell.test.tsx`: the list on a blank story, ticked by **Add a box** and **Add a scene** and
unticked by an undo, **Fold** kept for the next visit, the list hidden while the document
has an error, none for the OSI Model, and **Close** once all are done; `specimens.test.ts` and
the showroom's `showroom-studio.test.ts`: the states "First steps" and "First steps, all
done"), then a run in Google Chrome by Playwright 1.58.0 at 1440 by 900 pixels, light and
dark, on an empty folder served by `lonely-chart serve`.

**On what:** an empty folder; the template `blank`. An Apple M3 Max.

**The result:**

| Check | Light | Dark |
|---|---|---|
| Blank, title How tea is made: the list says | "0 of 3 done", with how to add the first thing | the same |
| **Add a box** | "1 of 3 done" | the same |
| R, then A and Enter on the canvas | "Connected Box 2 to Box.", "2 of 3 done" | the same |
| **Add a scene**, then **Add a box** | "3 of 3 done", "Your story has a thing, a connection and a scene of its own. Press Play to watch it." | the same |
| **Close**, then a reload | no list | no list |
| Messages in the console | none | none |

**What it means:** a person on a blank canvas is told the three ideas of a story in order,
and sees each one ticked as the document gains it, whichever way they do it.

**What it does not show:** a newcomer following the list in a session with a person; the
list read by a screen reader; how many people fold it or close it.

**Reproduce:** `pnpm exec vitest run apps/studio/test/first-steps.test.ts apps/studio/test/shell.test.tsx`;
then `pnpm studio`, `cargo build --bin lonely-chart`, run `lonely-chart serve` on an empty
folder, start a story from Blank, then press **Add a box**, R, A and Enter, **Add a scene**
and **Add a box**.
