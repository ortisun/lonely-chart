# block-diagram

A block diagram in LCL itself, with no foreign file: the parts of a web application on a
canvas whose boxes write no position, so the compiler lays them out in layers along the
relations and routes each connector around the boxes between.

| File | What it is |
|---|---|
| `document.lcl.xml` | Eight entities and eight relations on one canvas laid out from left to right, and three scenes |
| `fidelity.json` | Each appearance and whether the layout made it a box or a connector |

## What it shows

*   **Automatic layout:** no appearance writes `at`, and the view writes `layout: right`.
    Each box has the default size of 200 by 80, except the content delivery network, which
    writes `size` to give its longer name room.
*   **Routed connectors:** each relation is drawn as an orthogonal line from the side of one
    box to the side of the other, turning only in the gaps.
*   **A story in three scenes,** each showing at most seven new things, which the didactic
    pass checks.

## Start from it

Copy the folder and change the model: the boxes follow the relations. Write `layout: down`,
the default, for layers from the top, or `up` or `left`. A box that writes `at` keeps it while
the others are laid out, and the layout does not avoid it. The rules are in
[Let the compiler lay out a view](../../../docs/guide/language/build-a-plan.md#let-the-compiler-lay-out-a-view).

## What it leaves out

The fidelity report leaves out positions and routes, which belong to the layout and which
the tests of the layout check: it says only that each entity became a box and each relation
a connector. Past 500 boxes in one view, the boxes go on a grid with `LCL-L004`.
