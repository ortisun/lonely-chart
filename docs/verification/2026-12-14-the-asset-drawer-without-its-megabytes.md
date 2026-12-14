---
title: "The asset drawer without its megabytes"
type: record
area: verification
date: 2026-12-14
---

# The asset drawer without its megabytes

The owner found that the assets took long to load. This note records where the time went,
the correction, and the measures before and after it.

## What was measured

The compiler of `apps/cli/assets/studio/lcl_wasm.wasm` in Node 24 with the eleven official
sets fetched from `lonely-chart serve` on the same computer, and the studio in Chrome without
a window at 1280 by 800 pixels, driven by the Chrome DevTools Protocol, on 2026-12-14.

| Step, before the correction | Time |
|---|---|
| Fetch the eleven bundles, 18.2 MB (brands 8.6, logos 5.6, aws 2.1) | 217 ms |
| The first `assetSets`: give the bundles to the compiler, which reads 12,188 SVG files, then serialize and parse the answer | 2,229 ms |
| Every later `assetSets`: serialize and parse 21.6 MB of JSON | 350 ms |
| Copy the answer from the worker to the page | 90 ms |
| The same answer without the paths of the drawings | 2.12 MB |

The drawer called `assetSets` each time it opened and again after every change of the
document while it was open, so every edit then cost the worker about 440 milliseconds that
the next edit waited for.

## The correction

*   The compiler reads the sets with their drawings once and keeps them until a set is given.
    `assetCatalog` gives them without the paths of the drawings, `assetDrawings` the drawings
    of some assets, and `assetImports` what the document imports, a few hundred bytes from
    the new export `lcl_asset_imports`.
*   The studio reads the catalog once for the session, as soon as the pointer or the focus
    reaches **Assets**, the drawings of the tiles on screen, and only the imports after an
    edit.

| In Chrome, the pointer on **Assets** 400 ms before the click | Before | After |
|---|---|---|
| The first opening: tiles on screen | 648 ms | 203 ms |
| The first opening: their drawings drawn | 862 ms | 450 ms |
| The next openings | 1 ms | 1 ms |
| Drawings read for the first opening | 12,188 | under 456, the tiles on screen |
| The calls of `assetSets` while two openings and edits | one per opening and per edit | none |

The test "reads the catalog once, from the pointer on its button, and only the imports and
the drawings on screen after" of `apps/studio/test/shell.test.tsx` and the test "gives a
drawer the catalog without paths, the drawings it asks for, and the imports after each edit"
of `packages/compiler/test/sets.test.ts` hold these behaviors.

## What it does not cover

The first opening still gives every set to the compiler, which reads every SVG file: about
two seconds of the worker in Node, less in Chrome, paid once a session and mostly while the
pointer rests on **Assets**. Serving a catalog read by `lonely-chart serve` would remove it,
and is left until a session shows it is needed.
