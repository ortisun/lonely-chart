---
title: "0042: Asset sets reach the browser as bundles loaded on demand"
type: decision
area: architecture
number: 42
status: accepted
date: 2026-12-12
---

# 0042: Asset sets reach the browser as bundles loaded on demand

Status: accepted on 2026-12-12 by an agent. The owner had told agents to build the whole
roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), and
asked the same day that every asset set load on demand
([the brief of the request](../../project/briefs/2026-12-12-the-owner-asks-for-every-logo-loaded-on-demand.md)).
The record replaces how sets ship in
[decision record 40](0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md),
which compiled every set into the compiler until the WebAssembly module passed a budget of
about 200 KB, and the sentence of
[decision record 41](0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md) that left
24 KB of that budget.

**Context.** The asset sets of `libraries/assets/` were compiled into the compiler, the native
binary and the WebAssembly module alike, so a document that imported one read no file. With
the icons of Tabler and the name badges, the sets had added 176 KB in gzip to a module of
549 KB, and every page that runs the compiler paid for them: the studio, the page of `serve`
that edits a presentation, and every editable offline file, which carries the module in base
64. The owner then asked for the 3,477 logos of Simple Icons, about 1.7 MB in brotli, and for
every set to load on demand.

**Problem.** Where the drawings live and how a page gets them is expensive to reverse: it
decides what the module exports, what `serve` answers, what an offline file carries, and what
a document that imports a set needs before it compiles.

**Decision.**

*   **The catalog stays, the drawings leave the module.** The build script of `crates/lcl`
    writes, for each folder of `libraries/assets/`, the set's name and version. For a native
    target it also compiles in the manifest and the files, as before; for `wasm32` it compiles
    in nothing else. The command line, the tests and the fixtures see every set as they did.
*   **A bundle.** A set reaches the module as JSON:
    `{"files": {"<name>.svg": "<svg…>"}, "manifest": "<text>", "set": "lonely-chart/icons", "version": "0.1.0"}`,
    the manifest without the keys only `make assets` reads. `lcl::assets::bundle` writes it
    from the sets compiled in; `lcl::assets::provide` reads it, refuses one over 32 MiB or
    20,000 files, of a set the compiler does not know or of another version, and checks every
    drawing as `make assets` does, before it keeps the set for the life of the module.
*   **A document that waits.** A document that imports a set the module does not hold gets
    `LCL-R063` at the name of the set, once; the names written after its alias are not checked
    until the set arrives, so one missing set gives one error.
*   **The module's interface.** `lcl_provide` takes a bundle, `lcl_missing` gives the sets a
    text imports that the module lacks, `lcl_refresh` compiles the open document again, and
    each set offered to the drawer says whether it is `loaded`. `@lonely-chart/compiler` takes
    a source of bundles, `sets`, and gives each set a document imports before it compiles or
    opens it, and every set before it lists them; a transaction that imports a new set is
    compiled again once the set is given.
*   **Where a page finds them.** `lonely-chart serve` answers `GET /<token>/studio/sets/<folder>.json`
    with the bundle of each official set, under the studio's policy. The studio's worker fetches
    the sets a document imports before it opens it, every set when the drawer opens, and those
    a transaction imports before it answers, each once a session. The editor of a page of
    `serve` fetches the same address. An editable offline file carries, in what its editor
    reads, the bundles of the sets its document imported when it was built: it makes no
    request, so a set imported later in its editor does not arrive, and `LCL-R063` says so.

**Alternatives.**

*   **Keep compiling every set in, and move only the logos out.** Not taken: the owner asked
    for every set, and the icons and badges alone cost 176 KB in gzip on every page that
    edits, though most documents import one set or none.
*   **One module for each set, or a second WebAssembly module of drawings.** Refused: a
    drawing is data, and a module of data would still be loaded whole, by code that needs
    the compiler's own reader of SVG on both sides.
*   **The drawings as plain SVG files fetched one by one.** Not taken: a drawer of 1,430
    icons would make 1,430 requests, and the manifest, with titles, tags and licenses, has to
    arrive with them.
*   **The bundles in IndexedDB or the browser's cache.** Not needed now: `serve` runs on the
    same computer, and a page reloaded fetches the bundles again in milliseconds. A page on a
    slower network would add it.
*   **The bundle format of `.lcpkg` (decision record 27).** Not taken: a bundle of a set is
    read in the page, by the module, and a zip would need an inflater in the module for text
    that `serve` can send as it is.

**Consequences.**

*   The module of the studio is 370 KB in gzip, down from 549 KB: 179 KB less on every page
    that edits, and the budget of decision record 40 no longer limits the sets
    ([the note](../../verification/2026-12-12-asset-sets-loaded-on-demand.md)).
*   A set costs only the pages that use it. The bundle of the icons is 112 KB in gzip and is
    read into the module in about 45 ms; the shapes are under 1 KB.
*   Opening the drawer the first time fetches the five sets a document does not import, in
    about 100 ms on the same computer; the next time it opens in under 10 ms.
*   An editable offline file grows by the bundles of the sets its document imports, and
    stays as small as before when it imports none.
*   A document with an import typed in an offline file's editor shows `LCL-R063` until the
    file is built again. The studio, which reaches `serve`, has no such limit.
*   The command line and the native tests see no change: every set is compiled in, and
    `LCL-R063` never appears there. A test sees what the module sees with
    `lcl::assets::hide_compiled`.
*   The logos of Simple Icons can enter as a set of their own without weighing on any page
    that does not import them.
