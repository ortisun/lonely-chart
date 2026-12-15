# drawio

A Draw.io drawing told as a story: a delivery pipeline, from a developer's push through a
continuous integration lane and an image registry to staging, production and its monitoring.

| File | What it is |
|---|---|
| `diagrams/pipeline.drawio` | The drawing, one page named `Pipeline`, saved uncompressed |
| `document.lcl.xml` | Seven entities and five relations bound to its cells, by tag and by id, and three scenes |
| `fidelity.json` | The 24 parts of the page and what each appearance draws |

## What it shows

*   **Every shape the reader draws:** an ellipse, rounded boxes, rectangles, a diamond, a
    store (`shape=cylinder3`), a note, a text with no box, and two lanes (`swimlane`) whose
    titles stand at their top. Metrics and Logs are a group, which places them and is not a
    part of its own.
*   **Places as the file gives them:** Staging is placed at fractions of its lane
    (`relative="1"`), and every child from its lane's corner.
*   **Lines as Draw.io draws them:** orthogonal lines routed at right angles, through points
    (`reject`, `deploy`) and from fixed sides (`exitX`, `entryY`); solid, dashed, dotted
    (`dashPattern=1 4`) and thick (`strokeWidth=3`) lines; and the ends `classic`, `block`
    filled and hollow, `open`, `cross`, `diamond` and `diamondThin` hollow, `oval` filled and
    hollow, and `dash`.
*   **Labels:** a line's own label (`push`), a label cell on a line (`yes`), and a label with a
    line break (`Only a green build<br>is shipped.`).
*   **Bindings of the two kinds:** `tag` for the boxes, each tagged once in Draw.io with Edit
    Data, and `part` for the lines, by the ids of their cells.
*   **The backdrop:** the lanes, the note, the release text, Logs and the lines no appearance
    names are drawn from the first frame, so the drawing reads whole while the scenes reveal
    the path.

## Start from it

Copy the folder, open `diagrams/pipeline.drawio` in Draw.io, and draw your own. To tag a
shape, select it, press Control-M (Edit Data), and write its tags, separated by spaces. Keep
File, then Properties, Compressed off. Then bind each part your story tells with
`tag="<tag>"` or `part="<id>"`, and run `lonely-chart validate` on the folder: a tag or an id
the file does not have is `LCL-R088`, with the near name as a fix.

## What it leaves out

The reader draws the theme's colors and font, so the colors and fonts of a file are dropped
with the warning `LCL-R085`, as are shadows, rotations and curves. A compressed page is
refused with `LCL-R081`. The whole table is in
[Draw a view from a Draw.io file](../../../docs/guide/language/draw-a-view-from-a-drawio-file.md#what-the-reader-draws).
