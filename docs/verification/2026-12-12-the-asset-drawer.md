---
title: "The asset drawer"
type: record
area: verification
date: 2026-12-12
---

# The asset drawer

**Date:** 2026-12-12.

**What was measured:** whether the asset drawer of the studio finds a drawing by a word,
places it with a press at a free place near the middle of the view and with a drag where it
is let go, writes the import, the box and its reveal as one step of undo, draws the box with
its drawing in both themes, and gives the focus back with Escape; and what it adds to the
files the binary carries.

**What was run:** the tests of `apps/studio` (`drawer.test.ts`: the sets the compiler answers,
the search, the size, the free place, the operations for a document with and without a list
`imports` and with an alias, the patch of a placement, the refusal in a Mermaid view;
`shell.test.tsx`: the drawer opened from the top bar, a search, a press, the inspector, one
undo, Escape, and a drag let go on the canvas; `inspector.test.ts`: the fields of a box drawn
by an asset; `specimens.test.ts` and the showroom's `showroom-studio.test.ts`: the state
"Asset drawer"), the tests of `crates/lcl` and `crates/lcl-wasm` (the whole plan sent when the
assets change, the two forms of a drawing compared, the schema), then a run in Google Chrome
by Playwright 1.58.0 at 1440 by 860 pixels, light and dark, on a copy of the OSI Model served
by `lonely-chart serve`.

**On what:** the OSI Model, `examples/golden/osi-model/document.lcl`, whose stack view holds
the column of the seven layers in its middle; the three official asset sets, 28 drawings. An
Apple M3 Max.

**The result:**

| Check | Light | Dark |
|---|---|---|
| **Assets** opens the drawer, 300 pixels wide, with the focus in its search | yes | yes |
| `serv` keeps one drawing | Server | Server |
| A press on Server is said after | 135 ms | 142 ms |
| What is said | "Placed Server as server at 590, 480, and imported lonely-chart/infrastructure." | the same |
| The inspector shows | server | server |
| A drag of the Cylinder, let go in the upper right | "Placed Cylinder as cylinder at 1390, 254, and imported lonely-chart/shapes." | the same |
| The saved file holds both imports, both boxes and both reveals | yes | yes |
| Escape closes the drawer; the focus goes to | **Assets** | **Assets** |
| Two steps of undo give back the golden file | yes | yes |
| Messages in the console | none | none |

*   The server landed left of the column of layers, at the free place nearest the middle,
    where the first run, before the search for a free place, had put it over 4 Transport.
*   The first run drew both boxes as plain rounded boxes: the patch of a transaction carried
    no `assets`, so the canvas found no drawing. Once a change of the plan's tables sends the
    whole plan, both were drawn with their paths in the line color of each theme.
*   The files of the studio grew against `develop`: `studio.js` from 1,031,536 to 1,040,074
    bytes (8,538 more), `studio.css` from 26,997 to 28,985 (1,988 more), and the compiler's
    module from 994,267 to 1,007,932 (13,665 more), for the answer `assetSets`.

**What it means:** an author places a server, a cylinder or a callout on a canvas without
writing an import or an appearance by hand, and undoes it in one step.

**What it does not show:** a drawer reached by a screen reader in a session with a person,
a set of the author's own, many drawings placed at once, and the time of a placement in a
document of a thousand boxes.

**Reproduce:** `pnpm exec vitest run apps/studio packages/player/test/showroom-studio.test.ts`;
then `pnpm studio`, `cargo build --bin lonely-chart`, copy `examples/golden/osi-model/` into an
empty folder, run `lonely-chart serve` on it, open the studio, press **Assets**, type `serv`
and press Server.
