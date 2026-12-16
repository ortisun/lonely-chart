# excalidraw

An Excalidraw sketch told as a story: a support ticket, from the customer who opens it,
through a decision on its urgency, to the on-call engineer or the support queue, and back.

| File | What it is |
|---|---|
| `diagrams/ticket.excalidraw` | The sketch, saved from Excalidraw as a `.excalidraw` file |
| `document.lcl.xml` | Five entities and four relations bound to its elements, by tag and by id, and three scenes |
| `fidelity.json` | The parts of the sketch and what each appearance draws |

## What it shows

*   **Every shape the reader draws:** an ellipse, rectangles with and without rounded
    corners, a diamond, texts alone, a frame named `Support #support`, whose title leaves out
    its tag, and a stroke drawn by hand, the check mark.
*   **Labels as Excalidraw binds them:** the text inside a shape is its label, as the author
    typed it, before Excalidraw wrapped it; the text on an arrow (`yes`, `no`) is the arrow's
    label, where the file puts it.
*   **Lines as Excalidraw stores them:** arrows bound to the shapes they join, through their
    points (`fixes`, `replies`), solid, dashed, dotted and thick, with every arrowhead
    Excalidraw draws: `arrow`, `triangle`, `triangle_outline`, `dot`, `circle`,
    `circle_outline`, `diamond`, `diamond_outline` and `bar`; and a line with no head, the
    title's underline.
*   **Bindings of the two kinds:** `tag` for the shapes, each tagged in Excalidraw with a link
    `#customer`, and `part` for the arrows, by their ids.
*   **The backdrop:** the title, the frame, the note on the hour, the customer's confirmation,
    the check mark and the arrows no appearance names are drawn from the first frame.

## Start from it

Copy the folder, open `diagrams/ticket.excalidraw` in Excalidraw (Open, or drag the file onto
the canvas), and draw your own. To tag a shape, select it, choose Link (Control-K or
Command-K), and write `#` and the tag, as `#payment`; several tags are written apart by
spaces. Save with Save to, which writes a `.excalidraw` file. Then bind each part your story
tells with `tag="<tag>"` or `part="<id>"`, and run `lonely-chart validate` on the folder.

## What it leaves out

The player draws in the theme's look, so the hand-drawn strokes, the fill patterns and the
font are the theme's, without a word; colors, rotations, curved arrows, images and embedded
pages are dropped with the warning `LCL-R085`. The whole table is in
[Draw a view from an Excalidraw file](../../../docs/guide/language/draw-a-view-from-an-excalidraw-file.md#what-the-reader-draws).
