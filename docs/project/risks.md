---
title: "The risks"
type: plan
area: project
date: 2026-12-10
summary: "The register of what can make lonely-chart fail: each risk, the sign that it is happening, the response, and the milestone that retires it."
---

# The risks

This register lists what is most likely to stop or distort the product, ordered by how much
each would cost. For each risk it gives the sign to watch for, what the plan does about it,
and the milestone of [the roadmap](roadmap.md) after which the risk is gone or accepted. A
risk is edited here when its state changes.

## The register

| Number | Risk | The sign that it is happening | Response | Retired by |
|---|---|---|---|---|
| 1 | **The scope swallows the product.** The prompt holds about ten products, and work spreads across all of them. | A milestone is open while work starts on a later one. A dependency enters without a fixture that needs it. | One golden presentation at a time. [Decision record 7](../architecture/decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md). | Never. It is watched at every milestone |
| 2 | **The editor costs more than everything else.** Canvas editors take teams years to make pleasant. | Milestone 2 grows a list of editing details with no story waiting for them. | The player comes first, so the product has value before the editor. The first editor does a short list ([design 2](../architecture/designs/02-the-studio-and-the-player.md)). Text and the assistant cover what the canvas cannot yet do. | Milestone 2 |
| 3 | **The WebAssembly boundary is too slow or too heavy.** | The spike shows a drag over the frame budget, or a module too large for the player. | The spike of Phase 0 measures before code depends on it. The fallback is in [decision record 2](../architecture/decisions/0002-one-compiler-in-rust-for-native-and-browser.md). Measured on 2026-12-11: the built module is 130 kilobytes with gzip and compiles 1,000 entities in 8.3 ms in Chrome ([the compiler in the browser](../verification/2026-12-11-the-compiler-in-the-browser.md)), and a drag takes 11.0 to 12.0 ms in V8 ([transactions](../verification/2026-12-11-transactions.md)). | Phase 0 |
| 4 | **Comments and layout cannot be kept through edits.** | Authors find their files rewritten after using the canvas. | The project's own lossless parser for a small subset ([decision record 3](../architecture/decisions/0003-lcl-is-a-strict-subset-of-yaml.md)), with the lossless-edit verification. | Milestone 1 |
| 5 | **The language is frozen too early or too late.** Too early and it cannot express mathematics or markets. Too late and every library is rewritten. | A domain needs a construct that only a second language would give. | The language stays at 0.x until the mathematics and market stories play. The spikes of Phase 0 try a derivation and a replay in the draft syntax. Migrations exist from the first version. | Milestone 6 |
| 6 | **A morph looks wrong or meaningless.** Matching shapes of different kinds is hard to make clear. | Transitions in the golden presentations distract in the usability sessions. | Morph only between appearances of one entity. Crossfade with a highlight when shapes do not correspond. The sessions of milestone 2 judge it. | Milestone 2 |
| 7 | **Foreign diagrams cannot be addressed reliably.** Mermaid does not promise stable identifiers in its output, and sequence messages have none. | Bindings break after a Mermaid upgrade. | The Mermaid version is pinned in the lockfile. Bindings use the structure of the source, checked by the adapter's conformance suite: the node name, and for a message its sender, receiver and rank, which the spike found survive an edit where its position does not ([the Mermaid spike](../verification/2026-12-11-the-mermaid-spike.md)). A break is a diagnostic. | Milestone 3 |
| 8 | **Generated stories state things that are false.** | A reviewer finds a generated claim without real evidence. | Every generated claim must link to evidence or be classed as inferred or unverified, and the story shows the class. The measure of truth in [the product](../overview/product.md) is taken on the sample repository. | Milestone 4, then watched |
| 9 | **Regeneration destroys manual work.** | An author stops regenerating, or stops editing. | Layers ([decision record 6](../architecture/decisions/0006-generated-content-and-edits-live-in-separate-layers.md)), and the test that counts edits lost. | Milestone 4 |
| 10 | **An agent is steered by the content it reads, or leaks it.** | The planted-instruction test of milestone 4 fails. | Repository text is data. Tools are typed and need permission for network, writes and model transfers. Redaction runs before a prompt and before an export. | Milestone 4, then watched |
| 11 | **A hostile file harms an author.** A package, an SVG, a diagram source or an embedded editor. | A fuzzing or archive test finds a write outside the project, a script that runs, or unbounded memory. | Sanitizing on import, isolated frames, archive limits, no code in documents ([the architecture](../architecture/architecture.md)). [The threat model](../architecture/threat-model.md) lists every entry point and its defense, built or planned. | Milestone 3, then watched |
| 12 | **A license or a trademark blocks shipping.** The product is under the MIT license, and a copyleft dependency or an icon set that may not be redistributed would take from users the freedom that license gives. | The license check or the license review finds a conflict in something already in use. | The policy of [decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md). No dependency or asset set enters before its license is read. Every asset has a manifest entry ([the monorepo](../architecture/monorepo.md)). | Phase 0, then at each addition |
| 13 | **SVG cannot carry large scenes.** | The frame rate falls under the budget in a golden presentation. | Culling and level of detail first. The renderer contract allows a second renderer, added on a measurement. | Phase 0 measures, milestone 2 confirms |
| 14 | **The product is accessible on paper only.** A spatial, animated canvas is hard for a screen reader and for people sensitive to motion. | The manual screen reader pass cannot finish a golden presentation. | The scene outline and the reduced-motion plan are compiled, not styled, and are criteria of every milestone. | Milestone 1, then watched |
| 15 | **Market or mathematical content misleads.** A replay that leaks the future, a derivation shown as proven, a trade shown as sure. | The leak property test fails, or a step has no label. | The causal property test, labeled verification, a failing example in the market story, and no claim of profit. | Milestones 5 and 6 |
| 16 | **The repository grows too heavy.** Binary assets in Git history. | A clone takes minutes. | Vector files in Git, large binaries in Git LFS with a budget, and sets that are fetched, not stored. | Phase 0 sets the budget |
| 17 | **The owner's attention runs out.** One person builds with agents, and agents produce more than one person can review. | Branches wait unreviewed, or work is merged that the owner has not seen play. | The arrangement of [the roadmap](roadmap.md#how-the-work-is-done): one milestone open, fixtures before code, continuous integration as the judge, and the owner's time kept for decisions and for watching the stories. Each milestone is cut to its golden presentation before it is extended. | Never. It is watched at every milestone |

## History

| Date | What changed |
|---|---|
| 2026-12-11 | Risk 7: the Mermaid spike gives the addresses that survive an edit ([the note](../verification/2026-12-11-the-mermaid-spike.md)). |
| 2026-12-11 | Risk 3 carries the figures of the compiler built for the browser. |
| 2026-12-11 | Risk 11 points at the threat model. |
| 2026-12-10 | Risk 12 names the license policy, and risk 17 changed from unknown capacity to the limit of one person's attention ([the owner's answers](briefs/2026-12-10-the-owner-answers-on-the-license-and-the-builder.md)). |
| 2026-12-10 | First written, from the review of the master prompt. |
