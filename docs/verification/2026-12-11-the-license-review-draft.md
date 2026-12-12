---
title: "A draft of the license review: each candidate's license file, read at its source"
type: record
area: verification
date: 2026-12-11
---

# A draft of the license review: each candidate's license file, read at its source

**Date:** 2026-12-11.

**What was run:** for each repository behind a dependency of
[the architecture's table](../architecture/architecture.md#dependencies-and-their-state),
`gh api repos/<owner>/<repository>/license`, which returns the license file GitHub finds at
the root of the default branch, its SPDX identifier when GitHub recognizes the text, and the
identifier of the blob that was read. Where GitHub named no license, the text of the file
was read. Where a license points at a notice or the readme adds terms, those were read too.

**On what:** 44 repositories, read by an agent on the branch `feature/license-review-draft`
cut from `develop` at `54e4fea`.

**The result: every license file agrees with the table but two, and four attach terms
that the plan must follow. `d3-ease` is under BSD-3-Clause, not ISC, and PlantUML is offered
under five licenses, one of them MIT, where the table named only a GPL build. Draw.io's
icon sets and stencils carry a restriction of use that the product's assets may not pass
on, bpmn-js requires a visible watermark that its parser `bpmn-moddle` does not, ELK.js
brings the obligations of EPL-2.0, and Lightweight Charts asks for an attribution with a
link on every page that shows a chart.**

**What it does not cover:** this is a draft. [The roadmap](../project/roadmap.md) makes the
reading of a license at its source a task of the owner, and Phase 0 does not close on an
agent's reading. The license of a repository is not always the license of every package
published from it, and the packages, their versions and their bundled third-party notices
were not read. Graphviz is not on GitHub and was not read. No legal advice was sought.

## The licenses read

The column "Against the policy" applies
[decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md).
The blob is the first ten characters of the identifier of the file read.

| Dependency | Repository and file | Blob | License read | Against the policy |
|---|---|---|---|---|
| D3 scale, shape, interpolate, hierarchy, quadtree | `d3/d3-scale`, `d3-shape`, `d3-interpolate`, `d3-hierarchy`, `d3-quadtree`, `LICENSE` | `a8918c41d9` | ISC | Allowed |
| D3 ease | `d3/d3-ease`, `LICENSE` | `ef7db9daa2` | BSD-3-Clause | Allowed. The table said ISC |
| ELK.js | `kieler/elkjs`, `LICENSE.md` | `91dd37eefb` | EPL-2.0, which GitHub did not name | Weak copyleft: allowed unmodified, with the obligations below |
| React | `facebook/react`, now served from `react/react`, `LICENSE` | `b93be90515` | MIT | Allowed |
| Vite | `vitejs/vite`, `LICENSE` | `b7e97ecb6a` | MIT | Allowed |
| Radix UI | `radix-ui/primitives`, `LICENSE` | `a18858fb7b` | MIT | Allowed |
| Tailwind | `tailwindlabs/tailwindcss`, `LICENSE` | `d6a8229073` | MIT | Allowed |
| Monaco | `microsoft/monaco-editor`, `LICENSE.txt` | `76fdc58a0d` | MIT | Allowed |
| Mermaid | `mermaid-js/mermaid`, `LICENSE` | `2e5daebd2a` | MIT | Allowed |
| MathJax | `mathjax/MathJax-src`, `LICENSE` | `d645695673` | Apache-2.0, no `NOTICE` file | Allowed |
| MathLive | `arnog/mathlive`, `LICENSE.txt` | `97ba1353dc` | MIT | Allowed |
| Compute Engine | `cortex-js/compute-engine`, `LICENSE` | `a5cb137267` | MIT | Allowed |
| Tree-sitter | `tree-sitter/tree-sitter`, `LICENSE` | `971b81f9a8` | MIT | Allowed. Each grammar has its own license, not read |
| SCIP | `sourcegraph/scip`, now served from `scip-code/scip`, `LICENSE` | `261eeb9e9f` | Apache-2.0 | Allowed. Each indexer has its own license, not read |
| Playwright | `microsoft/playwright`, `LICENSE` and `NOTICE` | `df112373eb` | Apache-2.0, with a `NOTICE` that credits Puppeteer | Allowed; the notice goes with a distribution |
| Excalidraw | `excalidraw/excalidraw`, `LICENSE` | `8a844bc750` | MIT | Allowed |
| Draw.io | `jgraph/drawio`, `LICENSE` and `README.md` (`2d854e6f65`) | `f49a4e16e6` | Apache-2.0 for the code; the icon sets and stencils may not be used in Atlassian products without permission; the name and logo are a trademark | The code is allowed in a frame. The icon sets and stencils may not become assets of the product, because the restriction would pass to its users |
| bpmn-js | `bpmn-io/bpmn-js`, `LICENSE` | `b20e936ddb` | MIT with a clause: the code that shows the bpmn.io watermark must not be removed, and the watermark must stay visible | Allowed only with the watermark. Its parser `bpmn-io/bpmn-moddle`, `LICENSE` blob `63bc0b893b`, is MIT without the clause |
| Tiptap | `ueberdosis/tiptap`, `LICENSE.md` | `4b28a553b5` | MIT | Allowed. Its paid extensions were not read |
| ProseMirror | `ProseMirror/prosemirror-model`, `LICENSE` | `7e2295b307` | MIT | Allowed |
| FFmpeg | `FFmpeg/FFmpeg`, `LICENSE.md` | `0e75dd3030` | LGPL-2.1 or later by default; GPL-2.0 or later with `--enable-gpl` | As planned: a separate program the user installs, never bundled |
| DuckDB | `duckdb/duckdb`, `LICENSE` | `2719c9a23d` | MIT | Allowed |
| SymPy | `sympy/sympy`, `LICENSE` | `68911b22b5` | BSD-3-Clause, which GitHub did not name | Allowed |
| PostgreSQL | `postgres/postgres`, `COPYRIGHT` | `0a397648dc` | The PostgreSQL License | Allowed |
| Yjs | `yjs/yjs`, `LICENSE` | `f55e8b4846` | MIT, which GitHub did not name | Allowed |
| OpenTelemetry | `open-telemetry/opentelemetry-js`, `LICENSE` | `261eeb9e9f` | Apache-2.0 | Allowed |
| PixiJS | `pixijs/pixijs`, `LICENSE` | `13f706e9d2` | MIT | Allowed |
| Three.js | `mrdoob/three.js`, `LICENSE` | `8ada2a5f98` | MIT | Allowed |
| Lightweight Charts | `tradingview/lightweight-charts`, `LICENSE`, `NOTICE` (`37971d0b7b`) and `README.md` | `174e92640b` | Apache-2.0; the readme asks for the attribution of the `NOTICE` and a link to tradingview.com on the page users see | Allowed, with the attribution below |
| ECharts | `apache/echarts`, `LICENSE` and `NOTICE` (`c6a6e5e43b`) | `c633765305` | Apache-2.0, with an Apache `NOTICE` | Allowed; the notice goes with a distribution |
| Structurizr | `structurizr/java`, `LICENSE` | `ad410e1130` | Apache-2.0 | Allowed |
| PlantUML | `plantuml/plantuml`, `LICENSE` and `README.md` (`c9e349be44`) | `f6cdd22a6c` | The repository file is LGPL-3.0; the readme offers builds under GPL, LGPL, Apache, EPL and MIT | The MIT build is allowed. The table said "a GPL build"; it is one of five |
| pgvector | `pgvector/pgvector`, `LICENSE` | `fc5f177fa5` | The PostgreSQL License | Allowed |
| Apache AGE | `apache/age`, `LICENSE` | `a9c9ef5c4b` | Apache-2.0 | Allowed |
| NATS | `nats-io/nats-server`, `LICENSE` | `261eeb9e9f` | Apache-2.0 | Allowed |
| Dragonfly | `dragonflydb/dragonfly`, `LICENSE.md` | `7b3945fdd0` | Dragonfly Source-Available License: production use limited to 100 virtual processors | Refused: it restricts production use |
| Kubernetes | `kubernetes/kubernetes`, `LICENSE` | `d645695673` | Apache-2.0 | Allowed |
| tldraw | `tldraw/tldraw`, `LICENSE.md` | `346511b1cc` | The tldraw license: no use in production without a license key | Refused, as the table says |
| Motion Canvas | `motion-canvas/motion-canvas`, `LICENSE` | `b30f04e173` | MIT | Allowed |

## The terms the plan must follow

*   **ELK.js, under EPL-2.0.** An exported story that contains ELK.js distributes it in
    object form. EPL-2.0 then asks that the recipient be told where to get its source code,
    that its notices be kept, and that ELK.js stay under EPL-2.0, not under the MIT license
    of the product. The export keeps ELK.js in a file of its own, identifiable, with its
    notice and the address of its source.
*   **Draw.io's icon sets and stencils.** They do not enter `libraries/`. A story that
    hosts Draw.io in a frame uses the author's own instance, and the end-user output is
    free of the restriction, as its readme says.
*   **bpmn-js.** BPMN import reads with `bpmn-moddle`, and the product's own renderer draws
    the diagram. If bpmn-js itself is ever shown, its watermark stays visible.
*   **Lightweight Charts.** A story that shows a chart drawn by it carries the attribution
    of its `NOTICE` and a link to tradingview.com, which its option `attributionLogo`
    gives on the chart itself.

## How it was done

The SPDX identifier comes from GitHub's recognition of the license text. For the nine files
GitHub named `NOASSERTION`, the text was read: ELK.js opens with "Eclipse Public License -
v 2.0"; SymPy is the three clauses of BSD; PostgreSQL and pgvector are the PostgreSQL
License; Yjs is MIT with a list of copyright holders; bpmn-js, Dragonfly and tldraw are
licenses of their own, quoted in the table; FFmpeg's `LICENSE.md` explains its two modes.
Two repositories answered from a new address, `react/react` and `scip-code/scip`, which
GitHub serves for the old names.

## What follows

*   The owner reads each license at the source, starting with the dependencies of
    milestone 1 (D3, ELK.js, React, Vite, Radix UI, Tailwind, Monaco, Mermaid), and
    accepts or corrects this draft. Phase 0's license review closes on that reading.
*   [The architecture's table](../architecture/architecture.md#dependencies-and-their-state)
    now shows the licenses read here, marked as read by an agent.
*   When the first TypeScript package enters, its dependencies need the check that
    `cargo deny` gives the crates.

## What followed, on 2026-12-11

The owner delegated the reading of the licenses with the other pending decisions, and a
review of licenses read the sources again
([the brief](../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)).
The draft is accepted with these corrections, now in
[the architecture's table](../architecture/architecture.md#dependencies-and-their-state):

*   PlantUML's repository is under GPL-3.0, not LGPL-3.0; its MIT build is the artifact
    `net.sourceforge.plantuml:plantuml-mit` on Maven Central.
*   ELK.js declares `EPL-2.0 OR GPL-3.0-or-later` on npm, and the product elects EPL-2.0.
*   Graphviz is under EPL-2.0.
*   The packages installed with the D3 modules and MathJax are recorded: the D3 modules
    under ISC; `speech-rule-engine`, `mhchemparser` and `mj-context-menu` under Apache-2.0;
    `@xmldom/xmldom`, `commander` and `wicked-good-xpath` under MIT; `glob`, `minimatch` and
    `lru-cache` under BlueOak-1.0.0. `tools/check_npm_licenses.py` allows Python-2.0,
    PSF-2.0 and BlueOak-1.0.0, and excuses lightningcss, under MPL-2.0, which builds style
    sheets and is not bundled.
*   The font of MathJax declares Apache-2.0 but carries no license file, and its repository
    answered 404; its glyphs come from New Computer Modern, listed on CTAN under the GUST
    Font License. [Decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)
    gained a rule for fonts, and MathJax stays out of the offline file of a story until the
    font's license is confirmed.
*   The offline file of a story bundled `d3-color` with no notice. It now carries the
    notices of the product and of every bundled package, and so does the offline showroom
    ([the reference of the player](../reference/player.md#the-offline-file)).
*   Draw.io's restriction covers drawings traced from its icons or made with them as a
    reference, so no agent draws an asset of the bank from them.
*   bpmn-js, a license of its own that restricts modification, is not allowed for
    bundling; Lightweight Charts, whose attribution would appear in authors' stories, stays
    postponed.

