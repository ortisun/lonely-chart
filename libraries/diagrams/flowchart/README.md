# flowchart

A Mermaid flowchart drawn as a view of a story: a request to a web service, from the user
through a load balancer and two web servers to a cache that sends the page or reads the
database.

| File | What it is |
|---|---|
| `diagrams/request.mmd` | The flowchart, laid out left to right |
| `document.lcl.xml` | Five entities and three relations bound to its nodes and edges, and two scenes |
| `fidelity.json` | The 18 parts of the file and what each appearance draws |

## What it shows

*   **Every shape the reader draws:** an ellipse `((User))`, two pills `([Load balancer])` and
    `(Send the page)`, rectangles `[Web server 1]`, and a diamond `{In the cache?}`.
*   **Every line:** solid `-->`, thick `==>`, dashed `-.->`, and `---` with no arrow; labels
    written `-->|GET /page|` and `-- yes -->`; and `a --> b & c` and `a & b --> c`, which
    draw an edge for each pair.
*   **Bindings of the three kinds:** `entity` for a node that draws a thing of the model,
    `relation` for an edge between two such nodes, and `id` for a part the story points at
    that is not in the model, such as the diamond `cache-check`.
*   **The backdrop:** `Send the page`, `Write the access log`, `Audit trail` and the edges no
    appearance names are drawn from the first frame, so the flowchart reads whole while the
    scenes reveal the path.

## Start from it

Copy the folder, write your flowchart in `diagrams/request.mmd` or rename it with the
view's `source`, then bind each part your story tells with `node: <name>` or
`edge: <from>><to>`. Run `lonely-chart validate` on the folder: a name the file does not have
is `LCL-R040`, with the near name as a fix.

## What it leaves out

The reader draws flowcharts and sequence diagrams only. A subgraph, an invisible link `~~~`
or a link with two heads is refused with `LCL-R034`, since drawing it otherwise would change
what the diagram says; `click`, `style`, `classDef`, `linkStyle` and directives are dropped
with the warning `LCL-R038`. The whole table is in
[Draw a view from a Mermaid file](../../../docs/guide/language/draw-a-view-from-a-mermaid-file.md#what-the-reader-draws).
