---
title: "The asset sets loaded on demand"
type: record
area: verification
date: 2026-12-12
---

# The asset sets loaded on demand

**Date:** 2026-12-12.

**What was measured:**

*   What the compiler's WebAssembly module weighs once it carries no drawing of an asset set,
    as [decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)
    decides, against the module of `develop` that carried all six sets.
*   What each set's bundle weighs, as `lonely-chart serve` gives it, and how long the module
    takes to read it.
*   Whether the studio opens a document that imports a set, and how long its asset drawer
    takes to open, the first time and the next.
*   Whether an editable offline file edits a document that imports a set with no request.

**What was run:**

*   `pnpm studio` on the branch `feature/lazy-asset-sets`, cut from `develop` at 30ca6e3, and
    `git show develop:apps/cli/assets/studio/lcl_wasm.wasm` for comparison; each module's size,
    and its size through `gzip -9`.
*   `lonely-chart serve`, built for release, on a folder holding fixture 60, which imports
    `lonely-chart/infrastructure`; `curl` of `studio/sets/<folder>.json` for each of the six
    sets, and of a name that leaves the folder of sets.
*   A script in Node 26.13.1 that made a new compiler from the module nine times for each
    set, gave it the bundle, and took the median time of `provideSet`.
*   The studio in headless Chrome at 1,440 by 900 pixels, five times: the time from a press
    of Assets to the first tile drawn, then again after closing the drawer.
*   `lonely-chart build --html` on the same document, opened in headless Chrome from the disk,
    with its editor opened.
*   All on an Apple computer with macOS 25.6.

**What was seen:**

| | `develop` | This branch |
|---|---|---|
| The module, raw | 2,246,864 bytes | 1,120,598 bytes |
| The module, in gzip | 549,291 bytes | 370,346 bytes |

The module is 178,945 bytes smaller in gzip, 1,126,266 raw. An editable offline file carries
it in base 64, so each one is 1,501,688 bytes smaller, less the bundles of the sets its
document imports: the file of fixture 60 is 2,088,848 bytes, with the bundle of
`lonely-chart/infrastructure` in it.

| Set | Bundle from `serve` | In gzip | Read by the module, median |
|---|---|---|---|
| `lonely-chart/annotations` | 3,967 bytes | 910 bytes | 0.3 ms |
| `lonely-chart/badges` | 235,287 bytes | 53,200 bytes | 8.7 ms |
| `lonely-chart/icons` | 931,857 bytes | 111,856 bytes | 45.0 ms |
| `lonely-chart/infrastructure` | 6,877 bytes | 1,593 bytes | 0.3 ms |
| `lonely-chart/messaging` | 12,762 bytes | 3,586 bytes | 0.5 ms |
| `lonely-chart/shapes` | 4,781 bytes | 948 bytes | 0.2 ms |

The times were taken with the bundles read from the folders, whose manifests keep the keys
`sha256`, `source` and `author` that `serve` leaves out; `serve` sends no compression, so a
page on the same computer receives the raw sizes. A name such as `sets/..%2Ficons.json` was
answered 404.

*   The studio opened fixture 60 with "No problems" and drew the user, the server and the
    lock of `lonely-chart/infrastructure`: the worker had fetched that one set before it
    opened the document.
*   The drawer's first opening took 96, 97, 98, 98 and 103 ms, median 98 ms, which fetched
    and read the five other sets; it showed 156 tiles. The next opening took 7, 7, 7, 8 and
    9 ms. The earlier note of the drawer measured 110 to 130 ms with every set compiled in
    ([the asset drawer](2026-12-12-the-asset-drawer.md)).
*   The offline file opened its editor with no problem: the set came from the file itself,
    under a policy of `connect-src 'none'`.

**What it means:**

*   Every page that runs the compiler is 179 KB lighter in gzip, and the budget of about
    200 KB that decision record 40 kept for the sets no longer applies: a set weighs only on
    the pages whose documents import it, or whose drawer opens.
*   The icons are the largest set by far, 112 KB in gzip and 45 ms to read; a document that
    imports only the shapes never pays for them.
*   The logos of Simple Icons, about 1.7 MB in brotli, can enter as a set of their own on the
    same mechanism.

**What was not measured:**

*   A page reached over a slower network than the loopback of one computer. `serve` runs on
    the author's own computer, so none is expected yet.
*   Opening a document in the studio, from the request to the canvas drawn, against
    `develop`: the module is smaller and the sets fewer, but the time was not taken.
*   The time to read the logos, which are not in the repository yet.
