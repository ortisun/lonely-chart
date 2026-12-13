---
title: "A bundle opened in the studio"
type: record
area: verification
date: 2026-12-12
---

# A bundle opened in the studio

**Date:** 2026-12-12.

**What was measured:** whether the studio's home page opens a story's bundle into a new
folder with a report of what came in and what did not, refuses a tampered bundle with
nothing written, and how long an import takes (design 2, contract 1, "package").

**What was run:**

1.  The tests of `apps/cli/src/api.rs`: a bundle with a Mermaid file comes in as
    `order-paid` with its two files, title, no error and no warning, and the same bundle
    again as `order-paid-2`; a bundle with one byte changed and the bundle of a library are
    refused with `422` and nothing written; a request without the header, from another
    origin, with another type, with another method, past 8 MiB, or to a `serve` of one
    file is refused with `403`, `403`, `403`, `405`, `413` and `409`, nothing written; the
    name of the folder keeps only lowercase letters, digits and hyphens, `../../etc` giving
    `etc`. The route is tested in `apps/cli/src/serve.rs`: `403` without the header, `404`
    outside the secret, `405` for `GET`.
2.  The tests of `apps/studio/test/home.test.tsx`: the request the page sends, the report of
    an import, of one with a warning and errors, of a refusal, the limit of 8 MiB checked
    before sending, and no **Open a bundle** when `serve` serves one file.
3.  A run in Google Chrome by Playwright 1.58.0, at 1440 by 900 pixels, light and dark, on
    an empty folder served by `lonely-chart serve`: the bundle of Kubernetes Internals
    written by `lonely-chart build --package`, renamed `Kubernetes internals.lcpkg`, then
    the same bundle with its 30th byte from the end flipped.

**On what:** an Apple M3 Max; the branch `feature/studio-import-bundle`.

**The result:**

| Check | Light | Dark |
|---|---|---|
| From the file chosen to the report | 141 ms | 113 ms |
| The report | "Imported Kubernetes internals, from a Deployment to a running container", 3 files into `kubernetes-internals`, nothing left out, written by lonely-chart 0.0.0 | The same |
| The folder written | `kubernetes-internals/document.lcl`, `diagrams/apply.mmd`, `diagrams/scheduling.mmd` | The same |
| **Open in the studio** to the storyboard drawn | 149 ms, no problems | 149 ms, no problems |
| The tampered bundle | "Nothing was imported from tampered.lcpkg", `LCL-R020`, nothing written | The same |
| Messages in the console | Only Chrome's own line for the `422` of the refusal | The same |

The bundles of the golden presentations, written by `build --package`: Kubernetes Internals
5,400 bytes, the OSI Model 3,159 bytes, against the limit of 8,388,608.

**What it means:** a person who receives a bundle opens it from the home page and sees what
came in before opening it, and a bundle that changed on its way is refused whole without
touching the folder.

**What it does not show:** a bundle larger than 8 MiB, which the page refuses before it
sends; the warning `LCL-R031` of a bundle written with another version of a library,
shown by the page's test only, since every bundle here was written by this build.

**Reproduce:** `cargo test -p lonely-chart --bin lonely-chart api::` and
`pnpm exec vitest run apps/studio/test/home.test.tsx`. For the run: `pnpm studio`,
`cargo build --bin lonely-chart`, `lonely-chart build --package` on a copy of a golden
presentation, `lonely-chart serve` on an empty folder, then **Open a bundle…** on its home
page.
