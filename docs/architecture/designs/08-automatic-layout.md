---
title: "Design 8: Automatic layout"
type: design
area: architecture
number: 8
status: built
date: 2026-12-12
summary: "The compiler places the boxes of a canvas view that the author did not position, with a layered layout in integers, routes their connectors, and writes both into the plan; steps 1 and 2 are built."
---

# Design 8: Automatic layout

*   **Status:** Drafted and decided on 2026-12-12 by an agent under the owner's delegation,
    after two independent expert reviews, one of graph drawing and one of architecture
    ([decision record 14](../decisions/0014-automatic-layout-runs-in-the-compiler.md)).
    Build step 1 is built the same day, and step 2 later that day (section 7); step 3 is not.
*   **What works:** a canvas view whose boxes write no `at` is laid out top down, or in the
    direction its `layout` names; a loop, parts no relation links, sizes of their own, a box
    the author placed beside laid-out ones, and the limit of 500 boxes.
*   **What also works:** the connectors between laid-out boxes follow routes the compiler
    gives them, around the boxes between, turning only in the gaps between layers.
*   **What does not:** a group is not laid out as one box; a box the author placed does not
    steer the others, and its connectors run from edge to edge.
*   **Owner's request:** [the roadmap, milestone 2](../../project/roadmap.md#milestone-2-a-story-is-edited-on-the-canvas):
    "Automatic layout arranges a graph the author did not position."
*   **The page for a user:** [Build a plan, "Let the compiler lay out a view"](../../guide/language/build-a-plan.md#let-the-compiler-lay-out-a-view).

## 1. Goals

*   **Goal 1.** An author writes the entities and relations of a view and no coordinates, and
    the view reads as a diagram: relations point one way, few cross, no boxes overlap.
*   **Goal 2.** The same document gives the same places everywhere: natively, in WebAssembly,
    in the studio and in the player, on every run.
*   **Goal 3.** A small edit moves little. Placing one box by hand moves no other box.
*   **Goal 4.** The player and the offline file do not grow, and no license enters.

## 2. Decisions

1.  **The compiler lays out, at lowering.** The plan holds every place, so the runtime draws
    and never guesses ([decision record 14](../decisions/0014-automatic-layout-runs-in-the-compiler.md)).
2.  **A layered layout, of the project's own.** Diagrams that explain systems have a
    direction: a request flows into a cluster, a controller acts on a Pod. Layered layout
    shows it, and fewer crossings and one direction of flow are what readers rank first in
    Purchase's studies of graph aesthetics. Force layout depends on its iterations and moves
    every box on each edit; ELK.js is asynchronous, 1.4 MB and under EPL-2.0.
3.  **Down by default.** A cause above its effect, a control plane above its workers. A view
    may write `layout: right`, `up` or `left`.
4.  **Integers, and the order written.** Every coordinate is a whole scene unit, a mean is
    compared as a fraction without division, every sort is stable, every loop has a fixed
    count, and every tie falls to the order the document writes. Nothing reads a clock, a
    random number or the order of a hash map.
5.  **A box the author placed keeps its place and steers nothing.** Every box takes part in
    the layout, and only the boxes without `at` take its place. Dragging one box in the
    studio writes its `at` and moves no other. The cost: a laid-out box may meet a placed
    one, which the author sees and corrects.
6.  **The places are written apart from what the document wrote.** `placed` beside
    `properties`, so the studio can tell a computed place from a written one, and
    `properties` keeps meaning "what the author wrote".
7.  **A limit.** Past 500 boxes in one view, the boxes go on a grid in the order written,
    with the warning `LCL-L004`: a hostile document cannot make lowering slow, and a person
    does not read a graph of that size.

## 3. Contracts

*   **LCL.** A canvas view takes `layout`, one of `down`, `right`, `up`, `left`, between
    `background` and `appearances` in the canonical order. A box is an appearance that shows
    an entity, or has a shape other than `line`, and is neither a group nor a relation. A
    view is laid out when one of its boxes writes no `at`. `layout` on a Mermaid or an image
    view is the error `LCL-S016`.
*   **Plan.** An appearance that the layout placed has `placed: {at: [x, y], size: [w, h]}`,
    in whole scene units; `size` is its own, otherwise 200 by 80. Every other appearance has
    no `placed`. `layout` stays among the view's `properties` as written.
*   **Runtime.** A box stands at the place a move gave it, otherwise its `at`, otherwise its
    `placed.at`, and has its `size`, otherwise its `placed.size`, otherwise 200 by 80
    (`appearanceAt` and `appearanceSize`).
*   **Code.** `lcl::layout::arrange(sizes, edges, direction) -> Places` is pure: the boxes'
    sizes in the order written, the edges as pairs of indexes, and the places it gives from
    the top-left corner of the drawing with the drawing's extent.

## 4. Build steps

1.  **Layers, order and places.** The steps below, the `layout` key, `placed`, `LCL-S016`,
    `LCL-L004`, fixtures 55 to 57, the runtime's fallback. Built (section 7).
2.  **Routing.** The connectors of a laid-out view pass through the points reserved for
    long edges, bend in the gaps between layers, each on its own track, and spread along
    the side of a box; the plan carries their points. Built (section 7).
3.  **Groups and fixed boxes.** A group laid out as one box, nested from the inside out, and
    a box the author placed taking part as a fixed point. Built when a golden presentation
    needs it: Kubernetes Internals places its boxes by hand. Not built.

The steps of the layout, in `crates/lcl/src/layout/mod.rs`:

```mermaid
flowchart LR
    A["Parts<br/>apart, in the order of their first box"] --> B["Cycles<br/>reverse each edge back to an open box"]
    B --> C["Layers<br/>after the deepest predecessor"]
    C --> D["Order<br/>24 barycenter sweeps, fewest crossings"]
    D --> E["Places<br/>8 sweeps of weighted isotonic regression"]
    E --> F["Direction<br/>down, right, up or left"]
```

Each box is a step of the layout of one part; the parts then stand side by side 80 units
apart, and the drawing is centered in the view when it fits, otherwise 40 units from its
top-left corner.

*   **Cycles.** A depth-first search from each box in the order written, following its
    relations in the order written, reverses each edge that reaches a box still open. In
    fixture 55, Desired is reached first and reaches Compare before Observe, so `observed`
    is reversed and the loop reads Desired, Compare, Act, Observe top down.
*   **Layers.** A box takes the layer after its deepest predecessor; a box with no
    predecessor then moves down next to its nearest successor, so its edges stay short.
*   **Order.** An edge across several layers passes through one point a layer. Twenty-four
    sweeps, down and up, order each layer by the mean place of its neighbors in the layer
    before, and the order with the fewest crossings met is kept.
*   **Places.** Each layer is packed 40 units apart; then eight sweeps move each box toward
    the middle of its neighbors in the layer before, as near as the order and the gaps allow,
    by isotonic regression. A box with a box among its neighbors follows the boxes only, and
    a box's wish weighs 1,000 times the wish of a point, so a chain of boxes stands straight
    and a long edge steps aside. Layers are 80 units apart, and a box is centered in its
    layer's band.

## 5. Verifications

*   Fixture 55: a loop stands in one column in the order written, a part of its own beside
    it, the drawing centered (`crates/lcl/tests/layout.rs`).
*   Fixture 56: `layout: right` puts the boxes in a row; the box with `at` keeps it.
*   Placing one box by hand leaves the `placed` of every other box as it was.
*   No two boxes overlap, in the four directions, on a graph of seven boxes with a cycle and
    sizes of their own (the tests of the module).
*   The same document gives byte-identical plans on 50 runs, and the WebAssembly answer
    equals the native one on every fixture.
*   Time and size: [the note](../../verification/2026-12-12-automatic-layout.md).

## 6. Open questions

1.  **The quality against ELK.** The crossings of this layout against ELK's layered layout
    on a corpus of small graphs are not measured. A measure would run ELK in a script of
    development only.
2.  **Which edge closes a loop.** The search picks the edge by the order written. An author
    may want to name it; a key for that waits until a story asks.
3.  **Stability as boxes are added.** Adding a box to a part may reorder its layer; adding
    a box no relation links moves nothing already placed, since parts stand in the order of
    their first box.

## 7. What the build changed

Built on 2026-12-12 on the branch `feature/automatic-layout`: step 1, as specified. Two
choices came from building it. A box first followed the mean of all its neighbors, the
point of a long edge included, and drifted 70 units off its column in a loop; it now
follows the boxes among its neighbors only. And a box and a point that wanted the same place
shared the difference; a box's wish now weighs 1,000 times a point's, and means are rounded
to the nearest unit, so the box keeps its place exactly.

Step 2 was built on 2026-12-12 on the branch `feature/connector-routing`
([the note](../../verification/2026-12-12-connector-routing.md)). `arrange` gives a route for
each edge beside the places, and lowering writes it as `route` on the appearance of a
relation whose two boxes it placed. Three choices came from building it. An edge between
boxes of adjacent layers runs straight when one of its ends has no other edge on that side
and the other end's port faces it, at least 10 units from a corner, so a chain does not jog
between ports. A turn toward larger columns takes a higher track the further along it starts,
and a turn the other way the further back, so two turns the same way do not cross. And the
runtime keeps a route only while both boxes stand where the layout put them: after a `move`,
the connector runs from edge to edge as before. The extent of a drawing now counts the points
of long edges, so a route never leaves it.
