---
title: "Design 30: Drawings with hooks"
type: design
area: architecture
number: 30
status: partly-built
date: 2026-12-13
summary: "Excalidraw, Draw.io and BPMN files as views of a story, with tags written in each tool that open hooks: an image, a diagram, or a sub-diagram entered by a dive, as Prezi does."
---

# Design 30: Drawings with hooks

*   **Status:** Drafted on 2026-12-13, after three independent reviews (section 8). Built
    in part the same day: Build step 1, Draw.io views, and Build step 2, Excalidraw views
    (section 9). Build steps 3 to 6 are not built.
*   **Owner's request:** [the brief of 2026-12-13](../../project/briefs/2026-12-13-the-owner-asks-for-drawings-with-hooks.md):
    tags in Excalidraw, Draw.io and BPMN drawings that, as the story moves over the
    drawing, pull hooks showing images, diagrams and sub-diagrams, as Prezi does; and the
    master prompt's adapters for Excalidraw and Draw.io and its BPMN 2.0 notation
    ([the master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md)).
    Decided by an agent with independent expert reviews, under
    [the owner's instruction](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md).
*   **The decision:** [decision record 47](../decisions/0047-drawings-are-read-by-readers-in-the-compiler-and-open-hooks.md).
*   **Builds on:** [design 23, Mermaid views](23-mermaid-views.md), whose reader, binding,
    backdrop and limits this design extends to three more formats, and
    [design 25, the diagram gallery](25-the-diagram-gallery.md), which gains a reference for
    each.

## 1. Goals

*   **Goal 1. A drawing stays the author's.** An author who draws in Excalidraw, Draw.io or
    a BPMN modeler keeps the file in that tool, beside the document, unchanged; the story is
    told over it, and a change made in the tool reaches the story at the next compile.
*   **Goal 2. A tag is written where the drawing is made.** The author marks a shape in the
    tool they draw with, by a field the tool shows in its own interface, and the document
    names the shape by that mark rather than by a machine identifier.
*   **Goal 3. A tag pulls a hook.** A tagged part opens an image beside it, another diagram
    beside it, or a sub-diagram that the camera dives into, as Prezi zooms into a frame.
    A story opens hooks as it plays; a viewer opens them by hand, with a pointer, a finger
    or the keyboard.
*   **Goal 4. A notation keeps its meaning.** A BPMN start event is a thin circle and an end
    event a thick one, a gateway carries its marker, a message flow is dashed with an open
    circle and an open arrow, a Draw.io hollow triangle stays a hollow triangle. Nothing is
    flattened into a generic box or arrow where the notation says more
    ([the master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md):
    "Preserve each notation's semantics").
*   **Goal 5. A hostile file is harmless.** No file runs code, loads anything, reaches
    markup or a style sheet, leaks its metadata, or slows the compiler or the player past a
    limit, in the command line, the studio or the offline file. The same files give the
    same plan, byte for byte, in the command line and in the browser.

Out of scope for version 1, each an open question below: editing a drawing inside the
studio (the tools' hosted editors), the colors of a drawing, images embedded in a drawing,
a compressed Draw.io page, a drawing exported as SVG or PNG with its source inside, curved
lines, and the simulation of a BPMN process by tokens.

## 2. The parts, at one level of zoom

```mermaid
flowchart LR
    file["a drawing<br/>.excalidraw, .drawio, .bpmn"] --> reader["a reader of the compiler<br/>(one per format)"]
    image["an image<br/>.png, .jpg, .webp"] --> checker["the image checker<br/>of the compiler"]
    reader --> parts["parts with places,<br/>addresses and tags"]
    doc["the document<br/>views, appearances, hooks"] --> bind["binding and checks<br/>(resolution and semantic passes)"]
    parts --> bind
    checker --> bind
    bind --> plan["the plan<br/>parts, hooks, image facts"]
    checker --> bytes["the image bytes,<br/>without metadata"]
    plan --> runtime["the runtime<br/>open, close, dive, rise"]
    bytes --> runtime
    runtime --> renderer["the renderer<br/>callouts, marks, breadcrumb"]
```

Key: a box is a part of the system or a file, and an arrow says what flows to what. The
three readers give the same kind of result as the Mermaid reader, parts with places, so
binding, lowering and drawing are shared. Images travel beside the plan, never inside it;
the plan holds what the compiler learned of each.

## 3. Decisions

### Reading the three formats

*   **Decision 1. Readers in the compiler, no library of the tools.** Each format has a
    reader in `crates/lcl` (`lcl::drawing::excalidraw`, `lcl::drawing::drawio`,
    `lcl::drawing::bpmn`), as Mermaid has
    ([decision record 29](../decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md)).
    Excalidraw's file is JSON, read with `serde_json` into typed structures: `files` and
    `appState` are skipped unread (`IgnoredAny`), and a key written twice is refused, as
    [design 24](24-excalidraw-libraries.md)'s importer refuses it. Draw.io's and BPMN's
    files are XML, read by the compiler's own reader of XML, which refuses a document type
    declaration, every entity but the five of XML, and every processing instruction but
    the declaration ([decision record 43](../decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)).
    The reader counts elements as it reads and stops past 50,000, before any tree is
    built. BPMN's names are matched by namespace and local name, never by prefix: the
    namespaces of BPMN 2.0 Model, BPMN DI, DC and DI of 2010-05-24, under whatever prefix a
    tool chose (`bpmn:`, `bpmn2:`, `semantic:`, or none). An element or an attribute of any
    other namespace (`camunda:`, `zeebe:`, `modeler:`, `bioc:`, `color:`, `xsi:`) is
    skipped without a word. No new dependency enters the compiler. Neither Excalidraw,
    Draw.io nor bpmn-js runs, in the command line, the player or the offline file.
*   **Decision 2. Three kinds of view.** `excalidraw`, `drawio` and `bpmn`, each with a
    `source` that names the file in the package, as `mermaid` does. A Draw.io file of
    several pages takes `page`, the name or the `id` of a page, the first page by default;
    two pages of one name are an error when the view names that name. A BPMN file of
    several diagrams takes `diagram`, the `id` of a `BPMNDiagram` or of the element its
    plane draws, such as a subprocess drawn on a plane of its own; the first diagram by
    default. A BPMN file is `.bpmn`, `.bpmn2` or `.bpmn20.xml`; a file that is not UTF-8,
    as UTF-16, is refused with a message that says so. In XML:

    ```xml
    <drawio id="architecture" source="drawings/checkout.drawio" page="Services">
      <appearances>
        <appearance entity="gateway" tag="gateway"/>
        <appearance entity="ledger" part="ledger-db"/>
      </appearances>
    </drawio>
    ```

*   **Decision 3. The drawing gives the places; the reader routes what the tool routes.**
    A box stands where the file puts it: no automatic layout runs. A line stands along the
    points the file holds, and where the tool computes a route when it draws, as Draw.io
    does for its connectors, the reader computes one by a fixed rule: it leaves and enters
    a box at the side or the point the file's constraints name (`exitX`, `exitY`, `entryX`,
    `entryY`), clips the line to the box's outline (a rectangle, an ellipse, a diamond),
    and for `orthogonalEdgeStyle`, `elbowEdgeStyle` and `segmentEdgeStyle` turns at right
    angles through the file's points. The route can differ from the tool's in its turns;
    each kind of difference is written in the format's fidelity report (Verification 2).
    The drawing is centered in the view with a margin of 40; the view is 1920 by 1080 when
    the drawing fits, otherwise the drawing's size with its margins at sixteen by nine,
    written as `View.size` (design 23, decision 14).
*   **Decision 4. The arithmetic is portable.** The geometry of drawings uses addition,
    subtraction, multiplication, division, square roots and comparisons only, which give
    the same bits on every machine and in WebAssembly; no sine, cosine or arc tangent, whose
    last bits differ between libraries. Every number is rounded once, to an integer, when
    it is written. Parts keep the order of the file, never the order of a hash table.
*   **Decision 5. An allowlist for each format, as for Mermaid.** What a reader knows is
    drawn; what is on its list of things to drop is dropped with a warning; anything else
    is an error with where it is. Nothing outside a list is rewritten into something close
    to it (the rule of [the threat model](../threat-model.md)). A warning is given once for
    each kind of thing in a view, with the number of parts and the first three addresses,
    so a drawing of a hundred colored shapes gives one warning, not a hundred.

    **Excalidraw** (`.excalidraw`, `"type": "excalidraw"`, `"version": 2`; the points of
    a line or a stroke are relative to its element's `x` and `y`):

    | Element | Drawn as |
    |---|---|
    | `rectangle` | a rectangle, or a rounded box when `roundness` is set |
    | `ellipse` | an ellipse |
    | `diamond` | a diamond |
    | `text` with a `containerId` of a box | the label of the box, from `originalText`, not `text`, which holds the breaks of its wrapping |
    | `text` with a `containerId` of an arrow | the label of the arrow, at the middle of its route |
    | `text` alone | a text part |
    | `arrow`, `line` | a line through its points; `elbowed: true` keeps its stored route; `startBinding` and `endBinding` name the parts it joins, and a binding to an element that is deleted or absent leaves that end free; `strokeStyle` `dashed` or `dotted` a dashed or a dotted line |
    | An arrowhead: `null`, `arrow`, `triangle`, `triangle_outline`, `circle`, `circle_outline`, `diamond`, `diamond_outline`, `bar`, `dot` | none, an open arrow, a filled triangle, a hollow triangle, a filled circle, a hollow circle, a filled diamond, a hollow diamond, a bar, a filled circle |
    | `frame`, `magicframe` | a frame with its `name` as its title, with every tag word taken out of the title |
    | `freedraw` | a line through its points, thinned to at most 500 by keeping the first, the last, and every n-th between, n the smallest whole number that fits |
    | Dropped, with a warning | `image` (its file is never decoded), `embeddable` and `iframe` (never loaded), an arrowhead not in this table (`crowfoot_*`, drawn as none), `roundness` of a line (drawn with straight segments, not Excalidraw's curve), `angle` other than 0 (drawn unrotated), the colors, `roughness` and `fillStyle` (drawn clean in the theme's colors, as design 24 draws a library), a `link` that is not a tag |
    | Skipped without a word | an element with `isDeleted: true`, `appState`, `files`, `customData` |
    | Refused | a `type` other than `excalidraw`, a `version` other than 2, an element `type` not in this table |

    **Draw.io** (`.drawio` or `.xml`; `<mxfile>` with `<diagram>`s, or a bare
    `<mxGraphModel>`; the style of a cell is split at `;` and each token matched whole,
    never as part of another, a token without `=` being a named style):

    | Cell | Drawn as |
    |---|---|
    | The cell `0`, and each child of it | the root and the layers, not parts; a layer or a cell with `visible="0"` is skipped with what it holds, as the tool hides it |
    | `vertex="1"`, with no named shape, `rounded=0` or `rounded=1` | a rectangle, or a rounded box |
    | `ellipse`, `shape=ellipse` | an ellipse |
    | `rhombus`, `shape=rhombus` | a diamond |
    | `text` | a text part |
    | `shape=note` | a note |
    | `swimlane`, `container=1`, `group` | a frame with its label as title |
    | `shape=cylinder3`, `shape=datastore` | a cylinder |
    | A child of a group, a container or a swimlane | placed from its parent's corner, the swimlane's header included; with `relative="1"`, at fractions of its parent's size |
    | `collapsed="1"` | the cell at the size of its `mxGeometry`, without its children |
    | `edge="1"` | a line from its `source` to its `target`, routed by decision 3 through its `points`; `sourcePoint` and `targetPoint` only for an end with no cell; points in the frame of the edge's parent; `dashed=1` a dashed line, `dashed=1;dashPattern=1 4` or similar a dotted line; `strokeWidth` of 3 or more a thick line |
    | The ends of an edge: `endArrow` (`classic` when absent) and `startArrow` (none when absent), each with `endFill` or `startFill` (1 when absent) | `classic`, `block`, `blockThin` a filled triangle, or a hollow one with a fill of 0; `open`, `openThin` an open arrow; `diamond`, `diamondThin` a filled or hollow diamond; `oval` a filled or hollow circle; `dash` a bar; `cross` a cross; `none` none |
    | The `value` of an edge | its label, at the middle of its route |
    | A vertex child of an edge (`edgeLabel`, or `relative="1"` under an edge) | a label of the edge, at the fraction `x` from -1 to 1 along the route, `y` across it, plus its `offset` |
    | `<UserObject>`, `<object>` | the cell it wraps, with the wrapper's `label`, `id` and `tags` |
    | Dropped, with a warning | a shape not in this table (`mxgraph.*`, `image`, any other `shape=`), drawn as a rectangle with its label; an end not in this table (`ERmany` and the others, drawn as none); the colors, fonts, gradients, shadows, `rotation` and `flipH`; `link` and `tooltip`; `placeholders`; a property other than `label`, `tags` and `id` (never shown) |
    | Refused | a compressed page (`<diagram>` holding base64 text), with how to save it uncompressed (**File › Properties**, Compressed off); a `.drawio.svg` or `.drawio.png`; a cell whose parent does not exist; a cycle of parents |

    A label written as HTML (`html=1`) becomes text: `<br>` and the end of a `<div>` or a
    `<p>` become a space, every other tag is removed, the entities of XML and numeric
    references are decoded once, then `&nbsp;`, which Draw.io writes into most labels, as
    a space, and the characters that hide or reorder text are removed, as a Mermaid label
    is cleaned (design 23, decision 6). The safety of a label rests on the renderer, which
    writes every label with `textContent`; removing tags only keeps the text readable.

    **BPMN 2.0** (`.bpmn`, `<definitions>` with at least one `BPMNDiagram`; each part
    drawn where its `BPMNShape` or `BPMNEdge` puts it, `di:waypoint` giving a line's whole
    route; a label at its `BPMNLabel` bounds, otherwise centered under its shape, as bpmn-js
    places it):

    | Element | Drawn as |
    |---|---|
    | `startEvent` | a thin circle |
    | `endEvent` | a thick circle |
    | `intermediateCatchEvent`, `intermediateThrowEvent`, `boundaryEvent` | a double circle; a boundary event on the border of its activity |
    | A non-interrupting event (`isInterrupting="false"`, `cancelActivity="false"`) | its circle dashed |
    | An event's definition: `message`, `timer`, `error`, `escalation`, `cancel`, `compensate`, `conditional`, `link`, `signal`, `terminate`; several definitions; `parallelMultiple` | its marker inside the circle, filled for a throw and outlined for a catch; a pentagon for several; a plus for parallel multiple |
    | `task` and its kinds (`userTask`, `serviceTask`, `sendTask`, `receiveTask`, `manualTask`, `businessRuleTask`, `scriptTask`) | a rounded box with the kind's marker at its top-left corner |
    | `standardLoopCharacteristics`, `multiInstanceLoopCharacteristics` (parallel or sequential), `isForCompensation` | the loop, three bars upright or flat, and the compensation marker at the bottom of the activity |
    | `callActivity` | a rounded box with a thick border |
    | `subProcess`, `transaction`, `adHocSubProcess`, expanded (`isExpanded="true"`) | a rounded frame with its name as title; a transaction's border double; an ad hoc subprocess with the marker `~` |
    | The same, collapsed (`isExpanded` absent or `false`) | a rounded box with the marker `+` at its bottom, and `~` beside it for ad hoc |
    | An event subprocess (`triggeredByEvent="true"`) | its border dotted |
    | `exclusiveGateway`, `parallelGateway`, `inclusiveGateway`, `eventBasedGateway`, `complexGateway` | a diamond with its marker: `X` only when its shape says `isMarkerVisible="true"`; `+`; a circle; a pentagon in a double circle; an asterisk |
    | `sequenceFlow` | a solid line with an arrow; a slash at its start when it is the `default` of its source; a hollow diamond at its start when it has a `conditionExpression` and its source is an activity |
    | `messageFlow` | a dashed line with a hollow circle at its start and a hollow arrow at its end |
    | `association` | a dotted line, with an open arrow when its `associationDirection` says so |
    | `dataInputAssociation`, `dataOutputAssociation` | a dotted line with an open arrow |
    | `participant` (a pool) and `lane` | a frame with its name written along its left side, or along its top when `isHorizontal="false"` |
    | `dataObjectReference`, `dataInput`, `dataOutput`, `dataStoreReference` | a page with a folded corner, with an arrow for an input or an output; a cylinder |
    | `textAnnotation` | an open bracket with its text, of at most 2,000 characters |
    | `group` | a dashed rounded frame, titled by the `value` of its `categoryValueRef` |
    | Dropped, with a warning | `extensionElements` of any vendor, the colors of `bioc:` or `color:` |
    | Never read, without a word | the text of `conditionExpression`, `script`, `implementation`, every expression and every attribute a process engine executes; `documentation` but for its tags |
    | Refused, naming the element | a file without `BPMNDiagram`, since version 1 places nothing itself; a choreography or a conversation; an element a diagram draws that this table does not hold; a `BPMNShape` or a `BPMNEdge` whose `bpmnElement` does not exist |

    A BPMN story illustrates a process: it never executes it. The plan holds no expression,
    script or condition of the file (the master prompt: "Distinguish illustrative simulation
    from actual process execution").

*   **Decision 6. A part's address is the file's own identifier.** An Excalidraw element's
    `id`, a Draw.io cell's `id` (its wrapper's when it has one), a BPMN element's `id` (the
    element of the model, never its `BPMNShape`). An address is at most 128 bytes of
    `[A-Za-z0-9_.:-]`, which holds what each tool writes: Excalidraw's `[A-Za-z0-9_-]{21}`,
    Draw.io's `2` or `WIyWlLk6GJQsqaUBKTNV-1`, bpmn-js's `Activity_0x9k2`, Signavio's
    `sid-` and a UUID. A part with another identifier, as one typed by hand, is drawn but
    cannot be named, with a warning. Two parts with one address are drawn, with a warning,
    and are an error only when the document names that address. A finding quotes an
    identifier with its control characters escaped and at most 64 characters of it.
*   **Decision 7. Limits, each an error and never a fallback, except the thinning of a
    stroke.**

    | Limit | Excalidraw | Draw.io | BPMN | Why |
    |---|---|---|---|---|
    | File | 16 MiB, `files` skipped unread | 8 MiB, the limit of the XML reader | 8 MiB | A pasted screenshot fills an Excalidraw file; only one page or diagram is read |
    | Elements of XML | | 50,000 | 50,000 | Counted while reading, before a tree is built |
    | Parts | 2,000 | 2,000 a page | 2,000 a diagram | A drawing past this is not read on a slide |
    | Points | 500 a line, 10,000 a stroke before thinning, 20,000 a drawing | 500 a line, 20,000 a drawing | 500 a line, 20,000 a drawing | |
    | A label, after cleaning | 500 characters | 500 characters | 500 characters, 2,000 for an annotation | |
    | Nesting | 32 groups (`groupIds`) | 32 parents | 32 subprocesses and lanes | The depth of the compiler's other readers |
    | Pages or diagrams | | 64 | 64 | |
    | A number | finite, within ±1,000,000, `width` and `height` too, after a child is placed in its parent | the same | the same; `NaN` and `INF`, which an XML double allows, refused | No arithmetic overflows, and no part is drawn at infinity |

### Tags

*   **Decision 8. A tag is written in a field the tool shows.** Each tool offers a field a
    person types into without a plugin:

    | Tool | Where a tag is written | How the author writes it |
    |---|---|---|
    | Draw.io | The `tags` of a cell, a native field, several apart by spaces | The Tags dialog or panel of the tool, or the property `tags` of **Edit Data** (Control-M or Command-M); adding one wraps the cell in a `<UserObject>`, which the reader takes |
    | Excalidraw | The `link` of an element, written `#tag`; a link on the label inside a box counts for the box. A word `#tag` in the name of a frame | **Add link** (Control-K or Command-K) on an element; the name of a frame, typed on the frame, from which the player takes the tag words out |
    | BPMN | A word `#tag` at the start of a word of the element's `documentation`; or no tag, the `id`, which bpmn.io and Camunda Modeler show as an editable field | The documentation field of the properties panel; or **ID** in the same panel, and `part` in the document |

    A tag is read in lowercase, so `#Payment` is `payment`; it must then be an identifier of
    LCL, letters, digits and hyphens from a letter, at most 64 bytes, or it is ignored with
    a warning that names the part. `#` counts only at the start of a word, so `C#` and
    `#1` are not tags. An Excalidraw element holds one link, so a link used for a tag is not
    a link any more; the guide says so. Each sentence of the guide about a tool's interface
    is checked against a file the tool itself wrote (Verification 2).
*   **Decision 9. A tag may mark several parts.** A tag on three shapes marks a region of
    the drawing: their bounds together. A hook on the tag opens over the region. An
    appearance needs one part, so an appearance that names a tag of several parts is an
    error that lists them.
*   **Decision 10. An appearance names a part by `part` or by `tag`.** An appearance of a
    drawn view writes exactly one of `part` and `tag`, and one of `entity`, `relation` or
    `id`, as an appearance of a Mermaid view writes `node` or `edge`. An entity is drawn by
    a box, a relation by a line whose two ends are bound to the parts that draw its
    entities, either way round; a line with a free end can be named by `id` only. The parts
    no appearance names are the backdrop, drawn from the first frame, and a named part
    starts hidden until a scene reveals it (design 23, decision 10). The label of the file
    wins over the entity's title (design 23, decision 11). A name the drawing does not have
    is an error with the nearest address or tag as its fix when one is near, and otherwise
    with the drawing's tags, when it has at most ten.

### Hooks

*   **Decision 11. A hook is declared in its view.** A view of any kind may list at most 64
    hooks. A hook names what it hangs on and opens one thing:

    | Field | What it is |
    |---|---|
    | `tag` | A tag of the drawing, in a drawn view: the hook hangs on the region of every part it marks |
    | `part` | An address of the drawing, in a drawn view |
    | `on` | The name of an appearance of the view, in a view of any kind, so a canvas or a Mermaid view has hooks too. The appearance must stand still: no `move` names it and no binding places it, so its region is known when compiling |
    | `image` | A raster image of the package, shown in a callout beside the region |
    | `view` | Another view of the document, drawn whole and still in a callout beside the region, every appearance shown, without hooks or marks of its own: a diagram pulled into this one |
    | `dive` | Another view of the document, entered by a zoom into the region: a sub-diagram |
    | `id` | The name of the hook for actions; by default its `tag`, `part` or `on` |
    | `caption` | One line shown under an image or a diagram, and read by a screen reader; required for an image, since it is its text alternative |

    A hook writes exactly one of `tag`, `part` and `on`, and exactly one of `image`, `view`
    and `dive`. A hook's `view` is never its own view. In XML:

    ```xml
    <excalidraw id="journey" source="drawings/journey.excalidraw">
      <hooks>
        <hook tag="payment" image="screens/refund-page.png" caption="The refund page, as the customer sees it"/>
        <hook tag="services" view="architecture" caption="The services behind it"/>
        <hook tag="refund" dive="refund-process"/>
      </hooks>
    </excalidraw>
    ```

*   **Decision 12. A collapsed subprocess opens by itself.** In a `bpmn` view, a collapsed
    subprocess whose file has a diagram for it, the drill-down that bpmn-js writes, carries
    a dive hook with no line of the document: its `id` is the subprocess's, and it dives
    into a view drawn from that diagram, named `<view>.<subprocess id>`, with no
    appearance of its own, which a story can open and a viewer can reach. A hook the
    document writes on the same part replaces it. So a BPMN file with drill-downs is a
    navigable presentation as soon as a view names it.
*   **Decision 13. A story opens and closes hooks with two actions.** `open` names a hook of
    the scene's current view; `close` closes what is open.

    | Hook | `open` | `close` |
    |---|---|---|
    | `image`, `view` | The camera frames the region and the callout together, then the callout grows out of the region, 0.8 seconds by default. The region keeps an outline in `color.focus` and a leader line joins it to the callout, so the eye finds what the callout explains after the motion ends. One callout is open in a view at a time: opening another closes the first. A callout open at the end of a scene closes, unless the next scene opens it again | The callout shrinks back into the region; the camera stays |
    | `dive` | A transition into the hook's view with the effect `dive`: the region's outline stays as a frame while the camera zooms into it and the sub-view fades in inside it and grows to fill the screen, 1.2 seconds by default. An entity that both the region and the sub-view show moves from its place in the one to its place in the other, as a morph matches it | From a view entered by a dive, a transition back with the effect `rise`: the sub-view shrinks into the region, the camera returns to where it was before the dive, and the region's outline pulses once |

    Both take `duration` and `easing`. A dive changes the scene's view as a transition does,
    so the actions after it act on the sub-view's appearances, and a dive inside a dive goes
    one level deeper. While a view was entered by a dive, the player shows the breadcrumb
    (decision 16), whether the story or the viewer dived. The compiler lowers `open` and
    `close` into steps whose places it has worked out, so the runtime never searches a
    drawing: an `open` of a dive is a `transition` step with `effect: "dive"` and an
    `anchor`, the region in the parent view, and its `close` a `transition` with
    `effect: "rise"` and the same anchor. With reduced motion, a callout fades in and out,
    and a dive or a rise is a crossfade (design 2, decision 7). The outline says
    "Opens <caption>.", "Dives into <view title>." and "Rises to <view title>."
*   **Decision 14. The compiler checks every path and every hook.** Along every path of a
    story, as the didactic pass walks them: an `open` names a hook of the view the scene
    shows at that moment; a `close` follows an `open` or a dive. Across all hooks, since a
    viewer dives along any of them: no dive enters a view it is already inside, so the
    dives of a document form no cycle; and no chain of dives is deeper than three. The
    didactic pass adds a warning at three, since a viewer three levels down has lost the
    overview (Mayer's segmenting and signaling: depth a viewer cannot hold is not
    explained).
*   **Decision 15. A callout has its place from the compiler, in a fixed order.** A callout
    is at least 30% of the view's width, at most half its width and two thirds of its
    height, keeping the image's or the diagram's proportions, and never covers the region
    it explains (Mayer's spatial contiguity). It stands at a gap of 40 on the first side,
    in the order right, below, left, above, where it fits inside the view; otherwise to the
    right of the drawing's bounds, outside it, and the camera frames the region and the
    callout together. The order is fixed, so a viewer learns where to look and the plan is
    the same everywhere. A `view` callout whose labels would be drawn under the theme's
    smallest size of text gives a warning that suggests a dive instead.
*   **Decision 16. A viewer opens hooks by hand, by the hook marks.** A hook opens only from
    its mark, so a click or Enter on a part still explores its entity, as it does today,
    and the panel of exploring lists the entity's hooks as buttons.

    | Part | What it is |
    |---|---|
    | The hook mark | A round badge at the top-right corner of the region, in `color.focus`, with a glyph of its kind: a picture, a diagram, a zoom. It is drawn over the stage in screen pixels, at least 24 pixels across and 44 on a touch screen (WCAG 2.5.8), moved aside when it would cover a label or another mark. Shown while the story is paused, ended, explored or presented; hidden while it plays, so a playing story keeps one focal point. Once opened, a mark shows a tick beside its glyph, so a viewer sees what they have explored by shape, not by color alone |
    | The keyboard | Each mark is an object of the canvas's cursor, in reading order, named by its kind and caption: "Image: The refund page", "Diagram: The services behind it", "Zoom into: Refund". Enter opens it |
    | Escape | Closes the innermost thing first: the callout, then the last dive, then exploring |
    | The breadcrumb | A row at the top-left of the stage while a view was entered by a dive: "Journey › Refund". Each name but the last is a button that rises to its view |
    | Focus | Stays on the mark when a callout opens; goes to the canvas, on the sub-view's first object, after a dive; returns to the mark the viewer came from after a rise or a button of the breadcrumb (WCAG 2.4.3) |
    | Playing | A click on a mark pauses the story and opens the hook |
    | The slide show | A click on a mark opens its hook rather than going to the next slide, so a presenter opens a hook live |
    | What is said | "Opened <caption>.", "Entered <view title>, inside <parent title>. Escape returns.", "Back in <view title>.", in the player's live region. For a diagram in a callout, the outline lists what it shows |
    | The outline | Lists the hooks of the view on screen under **In this view**, each a button that opens it, so every hook is reached without the canvas |
    | A small screen | Below 600 pixels of stage, a callout is shown as a sheet over the lower half of the stage, the region still outlined; a layer of the player, like letterboxing, so the plan stays the same |

    Opening a hook by hand enters exploring: the story's position does not move, and
    **Back to the story** closes what the viewer opened.

### Images

*   **Decision 17. An image is checked, measured and cleaned by the compiler.** A hook's
    image is a PNG, a JPEG or a WebP file of the package, at most 2 MiB, and at most 16 MiB
    for all the images of a plan. The compiler reads its bytes through `Package::bytes` and:

    | Check | Rule |
    |---|---|
    | Its kind | The first bytes are those of the format its name says |
    | Its size | Read from the header by walking it: a PNG's `IHDR`; a JPEG's segments by their lengths to its first frame, never a search for a marker, which could find a thumbnail's; a WebP's `VP8 `, `VP8L` or `VP8X` header, each in its own way |
    | Its pixels | Each side at most 8,192 and at most 16,777,216 pixels, and at most 67,108,864 for all the images of a plan, so no image decodes into gigabytes in the browser |
    | Its motion | An animated PNG (`acTL`) or WebP (`ANIM`) is refused: it would play on the browser's clock, outside the story's, and past reduced motion |
    | Its orientation | A JPEG whose EXIF orientation is other than 1 is refused, with how to save it upright, since its header's sides would not be the sides drawn |
    | Its metadata | Removed, chunk by chunk, with no decoding: a PNG keeps `IHDR`, `PLTE`, `tRNS`, `sRGB`, `iCCP`, `IDAT` and `IEND`; a JPEG drops APP1 (EXIF and XMP), APP13 and comments; a WebP drops `EXIF` and `XMP ` and its sizes and flags are written again. A warning says what was removed, so a screenshot does not carry where and with what it was taken |

    An SVG file is refused as a hook's image: a drawing enters as an asset of a set, which
    is sanitized ([design 27](27-technology-icons-and-brand-marks.md)).
*   **Decision 18. Images travel beside the plan.** The plan's `images` holds, for each, its
    `path`, `type` (`image/png`, `image/jpeg` or `image/webp`), `width` and `height`; never
    its bytes, so a compile in the studio does not carry megabytes on every keystroke. The
    compiler gives the cleaned bytes beside the plan. Each way of playing carries them:

    | Where | How the bytes come |
    |---|---|
    | The offline file | One element `<script id="lc-images" type="application/json">`, a path to the bytes in base64 (RFC 4648, padded, no line breaks), read by the player and by the editor's compiler |
    | `serve` and the studio | `GET /<secret>/api/images/<path>`, the cleaned bytes |
    | A bundle | The image files, as any file of the story |
    | `?plan=` and a dropped plan | None: the callout shows its caption and "The image is not with this plan." |

    The player never trusts a plan's facts about an image: it reads the header of the
    bytes again, takes the type only from the three, makes a `blob:` address when the hook
    opens and revokes it when it closes, and the renderer takes a `blob:` address only from
    the player's own map, never from a string of a plan. The policies of the pages allow
    `blob:` images: the offline file and `serve`'s player already do; the studio's
    (`apps/cli/src/studio.rs`) adds it.

### The rest

*   **Decision 19. The file is edited in its tool.** Version 1 does not embed an editor of
    Excalidraw, Draw.io or BPMN. `serve` and the studio compile again when a file the
    document reads changes, as they do for a Mermaid file. Embedding the tools' editors is
    open question 1.
*   **Decision 20. The same plan everywhere.** The readers and the image checker are in the
    compiler's crate, so the browser's compiler gives the same plan when the page gives it
    the texts of the drawings and the bytes of the images
    (`compile(source, files, texts, images)`). When a text is not given, the view is drawn
    as a note that says so, with a warning, as a Mermaid view is (design 23, decision 15);
    when an image is not given, the callout shows its caption alone, with a warning.
*   **Decision 21. An editable offline file carries the drawings whole.** Its editor
    compiles in the browser, so it carries the texts of the drawings as they are, with what
    the readers drop: an Excalidraw file's `files` and deleted elements, a BPMN file's
    scripts and documentation, a Draw.io file's tooltips and properties. `build --html`
    says which drawings it carries, and `--play-only` carries none.
*   **Decision 22. A finding names the place in the drawing.** A finding of a reader points
    at the view's `source`, as a Mermaid finding does, and its message names where: the
    line of the element in an XML file, and for Excalidraw the element's `id` and type.
*   **Decision 23. A golden presentation needs them.** "A refund, from the sketch to the
    process" (`examples/golden/refund-journey`) tells how a customer's refund moves through
    a shop, with objectives a viewer can check. Its first scene names the parts of the
    Excalidraw sketch of the journey, the overview, before any dive. Its tags open a
    screenshot of the refund page, a Draw.io drawing of the services, and a dive into the
    BPMN process of the refund, whose collapsed subprocess "Check the return" dives into
    its own diagram by decision 12. Its last scene rises back to the overview, so the
    viewer puts the details back in their place. It is the presentation
    [decision record 7](../decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)
    asks for, and the showroom plays it.

## 4. Contracts

*   **Contract 1. The language.** The views `excalidraw`, `drawio` and `bpmn` with `source`,
    `page` and `diagram`; an appearance's `part` and `tag`; a view's `hooks`, each with
    `id`, `tag`, `part`, `on`, `image`, `view`, `dive` and `caption`; the actions `open`
    and `close`. Both spellings, XML and YAML, and the XSD.
*   **Contract 2. The plan**, at version 0, so each name is chosen once:

    | Item | Values |
    |---|---|
    | `View.kind` | adds `excalidraw`, `drawio`, `bpmn` |
    | `DiagramPart.kind` | `node` for a box and `edge` for a line in every drawn view, as in a Mermaid flowchart; no second pair of names |
    | `DiagramPart.shape` | adds `text`, `frame`, `cylinder`, `page`, `bracket`, `circle` |
    | `DiagramPart.border` | a closed set: `thin`, `thick`, `double`, `dashed`, `dotted`, `dashed-double` |
    | `DiagramPart.markers` | a list of a closed set of BPMN markers, such as `message-catch`, `timer`, `exclusive`, `user-task`, `loop`, `parallel-instances`, `collapsed`, `ad-hoc` |
    | `DiagramPart.head`, `DiagramPart.tail` | a closed set: `none`, `arrow`, `open`, `triangle`, `hollow-triangle`, `diamond`, `hollow-diamond`, `circle`, `hollow-circle`, `bar`, `slash`, `cross` |
    | `DiagramPart.line` | adds `dotted` |
    | `DiagramPart.label` | the box of a label apart from its part: a BPMN label, a label of a line, with `at` and `size` |
    | `DiagramPart.title` | `left` or `top`, where a frame writes its title |
    | `DiagramPart.tags` | the part's tags |
    | `View.hooks` | each with `id`, `kind` (`image`, `view` or `dive`), `region`, `target` (a path or a view), `caption`, and `callout`, its box, for an image or a view |
    | `Plan.images` | each with `path`, `type`, `width`, `height` |
    | Steps | `open-hook` and `close-hook`; `transition` gains the effects `dive` and `rise` and `anchor` |

*   **Contract 3. The codes.** `LCL-R080` to `LCL-R089` for the readers and the binding,
    `LCL-R090` to `LCL-R095` for hooks and images, and `LCL-V023` to `LCL-V026` for the
    checks along paths and across hooks, each with its fixture and its entry in
    [the reference](../../reference/diagnostics.md).
*   **Contract 4. The compiler's crate.** `lcl::drawing` with `excalidraw::read`,
    `drawio::read`, `bpmn::read`, the limits, and the parts with tags they give;
    `lcl::image::check`; `lcl::resolution::Package::bytes`; the bytes of images beside
    the plan in what the compiler gives.
*   **Contract 5. The browser's compiler.** The fourth argument `images` of `compile` and
    `open` of `@lonely-chart/compiler`, and the cleaned bytes in its answer.
*   **Contract 6. The runtime and the renderer.** `WorldState.callout`, the effects `dive`
    and `rise` of a transition, `Exploration.dives`, the hook marks as objects of the
    cursor, and the renderer's callout, leader line, hook mark, breadcrumb, the BPMN
    markers, borders and ends.

## 5. Build steps

Each step is a branch of its own, with its fixtures first and its pages, and merges into
`develop` when `make check` passes.

*   **Build step 1. Drawn views and the Draw.io reader.** `lcl::drawing`, the common parts,
    the Draw.io reader with its routing, the binding by `part` and `tag`, the lowering into
    parts, the codes of the readers, the fixtures, the renderer's new shapes, ends and
    labels, and the gallery's reference of Draw.io.
*   **Build step 2. The Excalidraw reader.** With its fixtures and its reference.
*   **Build step 3. The BPMN reader and its notation.** The reader, namespaces, the
    markers, borders, ends and frames in the renderer and the PDF of the export, the
    fixtures and the reference.
*   **Build step 4. Hooks in a story.** The hooks, `open` and `close`, decision 12's
    drill-downs, the image checker, `Package::bytes`, the bytes beside the plan in every
    way of playing, the callout's place, the effects `dive` and `rise`, the checks, and
    the fixtures.
*   **Build step 5. Hooks by hand.** The hook marks, the cursor, the keys, the breadcrumb,
    focus, the outline's **In this view**, the slide show, the small screen, and what is
    said.
*   **Build step 6. The golden presentation and the showroom.** "A refund, from the sketch
    to the process", and the showroom's tiles.

## 6. Verifications

*   **Verification 1.** Each reader's unit tests: every row of its table, every limit, an
    identifier that cannot be named, two parts with one address, labels cleaned of markup
    and hidden characters, and the same drawing read twice to the same parts.
*   **Verification 2.** Files saved by the tools themselves, Excalidraw's web application,
    Draw.io's desktop application and bpmn.io's modeler, kept in `tests/conformance/` with
    the version that wrote them, and the fidelity report of each beside it: a tag typed in
    each tool's interface reaches the document, and every difference of drawing from the
    tool is listed.
*   **Verification 3.** Hostile files: a Draw.io file with a document type declaration and
    an external entity, 500,000 empty elements, a label of HTML with a script and an event
    handler, a link with `javascript:`, an Excalidraw `embeddable` with an address and a key
    written twice, a BPMN script task and a prefix of BPMN bound to another namespace, a
    number past each limit, `NaN`, and images: a PNG declaring 30,000 by 30,000 pixels, an
    animated PNG, a JPEG with an EXIF thumbnail before its frame, one with GPS in its
    metadata. Each is refused or cleaned with its code, and no byte of the hostile part
    reaches the plan or the bytes beside it.
*   **Verification 4.** The browser and the command line give the same answer on every
    fixture, with the texts of the drawings and the bytes of the images.
*   **Verification 5.** In Chrome, both themes: the golden presentation played through,
    every hook opened by the story and by hand, with the mouse, the keyboard alone and on a
    touch screen 375 pixels wide, a dive two levels deep and the rise back, with reduced
    motion, with VoiceOver, and the console clean.
*   **Verification 6.** The cost of reading each format at its limits, of checking images,
    and of a frame with a callout and a dive, against the budgets of
    [the architecture](../architecture.md).

## 7. Open questions

*   **Question 1. The tools' editors in the studio.** Excalidraw's editor is a package under
    MIT that could be bundled into the studio; Draw.io's editor is under Apache 2.0 and is
    usually embedded in a frame from its own site, which would load code from outside into
    the studio. Either is a one-way door with a decision record, after the usability
    sessions show whether authors want to draw inside the studio at all.
*   **Question 2. Draw.io's links between pages as hooks.** A Draw.io cell that links to
    another page is a sub-diagram the author already drew, as a BPMN drill-down is
    (decision 12). A later version could offer it the same way.
*   **Question 3. The colors of a drawing.** Version 1 draws every format in the theme's
    colors, which keeps the contrast of both themes. A drawing whose colors carry meaning
    loses it, and the warning says so. Mapping its colors onto a categorical palette that
    passes contrast in both themes is a later step.
*   **Question 4. Images inside a drawing, a compressed Draw.io page, curved lines.** The
    first two need a decoder of images or of deflate in the compiler, the third a curve in
    the renderer; no golden presentation needs them yet.
*   **Question 5. Tokens through a BPMN process.** A token that moves along the sequence
    flows would illustrate a path of a process; it must never look like an execution.
*   **Question 6. A map of the dives.** A key that shows the tree of views a document
    dives into, each a button, as Prezi's overview does. The breadcrumb covers the path
    taken; the map would cover the paths not taken.
*   **Question 7. Finding the tags.** An error lists a drawing's tags when it has few;
    the studio's code editor could complete them, and a later report could list the tags
    no hook or appearance uses.

## 8. What the reviews changed

Three independent reviews read the first draft and the code, without the agent's
recommendation: one of interaction design for spatial presentations, learning and
accessibility; one of the three notations and their files; one of application security
and architecture. What each changed:

| Review | Finding | What changed |
|---|---|---|
| Interaction | A click or Enter on a part both explored its entity and opened its hook | Only the hook mark opens a hook; exploring lists the entity's hooks (decision 16) |
| Interaction | A hook on the backdrop or on a tag of several parts could not be reached by the keyboard; marks in scene units shrank to nothing on a phone | Marks are objects of the cursor, drawn in screen pixels at 24 and 44 (decision 16) |
| Interaction | No orientation in a dive the story made | The breadcrumb, the region's frame through the dive and its pulse on the rise, for every dive (decision 13) |
| Interaction | No fallback when a callout has no room, and an unreadable callout on a phone | A least size, a fixed order of sides, a place outside the drawing, a sheet on a small screen (decisions 15 and 16) |
| Interaction | Tags in prose and in titles: `C#`, `#1`, "#refund" drawn in a frame's title; a tag field no interface shows | `#` at the start of a word, case folded, tags taken out of titles, `customData` dropped as a tag (decision 8) |
| Interaction | Eight levels of dives; callouts left open across scenes; no leader line | Three levels at most; a callout closes with its scene; a leader line and an outline (decisions 13 and 14) |
| Interaction | Sub-diagrams the file already holds had to be written again | A collapsed subprocess with its own diagram dives by itself (decision 12) |
| Interaction | Ways to know what was explored, and to keep entities across a dive | A tick on an opened mark; an entity in both views moves as a morph does (decisions 13 and 16) |
| Notation | Draw.io's routes are computed by the tool and are not in the file; its geometry is relative to parents and to edges | The reader routes by a fixed rule, and the tables say how each relative geometry is placed (decisions 3 and 5) |
| Notation | Ordinary BPMN elements were missing and would have refused real files; `isMarkerVisible` and `isExpanded` defaults were inverted; namespaces matched by prefix | The rows added; the defaults of the specification and of bpmn-js; namespaces by URI (decisions 1 and 5) |
| Notation | The ends of lines and their fills, label boxes, the side of a pool's title, lists of markers | Contract 2's closed sets |
| Notation | Excalidraw's coordinates, arrowheads, bound labels and round lines; Draw.io's layers, hidden and collapsed cells, `&nbsp;` | The rows of decision 5 |
| Notation | Warnings by the hundred; one bad paste refusing a drawing; limits too small for real files | One warning a kind a view; a duplicate address an error only when named; the limits raised (decisions 5, 6 and 7) |
| Security | An image could declare billions of pixels, animate, be rotated, or carry GPS and prompts into a published plan | Pixel limits, header walks, animation and orientation refused, metadata removed (decision 17) |
| Security | Images in base64 inside the plan grew it by a third and would cross into the studio's compiler on every keystroke; the studio's policy and the renderer's addresses did not allow what the draft said | Images beside the plan, a `blob:` address only from the player's map, the studio's policy changed (decision 18) |
| Security | A cycle of dives reached by hand, and a region of `on` that a move makes stale | The checks across all hooks, and `on` only for an appearance that stands still (decisions 11 and 14) |
| Security | The editable offline file carries what the readers drop | Said by `build --html`, and `--play-only` carries none (decision 21) |
| Security | Limits applied after the whole tree is built; platform sines; hash order | Elements counted while reading; portable arithmetic; the order of the file (decisions 1, 4 and 7) |

## 9. What the build changed

*   **Build step 1** is built on 2026-12-13: `lcl::drawing` with its common parts, the
    Draw.io reader, the binding by `part` and `tag`, the lowering, the codes `LCL-R080` to
    `LCL-R085` and `LCL-R087` to `LCL-R089`, fixtures 120 to 125, the renderer's and the PDF
    export's new shapes, lines, tips and labels, and the gallery's reference `drawio`
    ([the guide](../../guide/language/draw-a-view-from-a-drawio-file.md),
    [the note](../../verification/2026-12-13-drawio-views.md)). Seeing the drawings played
    changed four things:
    *   **A drawing is placed at twice its size.** Decision 3 left a drawing at the size of
        its file. Draw.io writes labels of 12 pixels on boxes about 120 wide, and the
        player's labels are 24 units, so a drawing at its own size filled a fifth of the view
        and its labels were shrunk to fit. Every place, size, point and label box is
        multiplied by 2 (`drawio::SCALE`), integers before and after, so decision 4's
        arithmetic is unchanged.
    *   **A rounded box of Draw.io has corners of 15%.** The renderer drew `rounded` as a
        pill, as Mermaid does; Draw.io's `rounded=1` has an arc size of 15% of the shorter
        side by default. A part of a Draw.io view carries `rounding`, 0.15.
    *   **A label keeps its breaks and wraps.** Draw.io labels are written for a box and
        wrapped by the tool (`whiteSpace=wrap`). The reader keeps `<br>`, `<div>` and `<p>`
        as line breaks, and the renderer wraps each line between words, at the largest size
        from 28 down to 12 that fits the box.
    *   **A line's label stands on a halo.** A label the drawing puts on its line is drawn
        over the line, so the renderer gives it a stroke of the canvas color behind its
        letters.
*   **A group of Draw.io is not a part.** Decision 5 drew `group` as a frame with a title.
        Draw.io draws a group as nothing: it is the invisible box that holds shapes selected
        together, with no label. The reader places the group's children from its corner and
        draws no part for it, so a drawing reads as it does in the tool.
*   **`LCL-R086` is spare.** The reader's warnings are one code, `LCL-R085`, with the kind
    in its words, so the number planned for a second kind of warning is not used.
*   **Build step 2** is built on 2026-12-13: the Excalidraw reader, its fixtures 126 to 129,
    the rounding of its boxes in the runtime, and the gallery's reference `excalidraw`
    ([the guide](../../guide/language/draw-a-view-from-an-excalidraw-file.md),
    [the note](../../verification/2026-12-13-excalidraw-views.md)). It changed five things:
    *   **The hand-drawn look is not reported.** Decision 5 dropped `roughness`, `fillStyle`
        and the colors with a warning. Every file Excalidraw writes has a roughness and a
        fill style, so the warning would come with every sketch and teach authors to ignore
        warnings, and no reference of the gallery could pass with no diagnostic. The
        sketchiness, the fill patterns and the font are the tool's style, as the theme is the
        player's, and are drawn clean without a word. Colors other than Excalidraw's black
        and transparent, and an opacity below 100, are still reported.
    *   **A curved arrow is reported only when it bends.** Excalidraw gives most arrows a
        `roundness`; an arrow of two points is straight whatever its roundness, so only an
        arrow of three points or more is reported as drawn with straight segments.
    *   **A frame's title stands in a band above it.** Excalidraw writes a frame's name above
        the frame. The player draws a frame's title inside its top, where it covered the
        shapes at the top of the frame, so the reader grows a frame upward by 40
        (`excalidraw::FRAME_TITLE`) and the title stands there.
    *   **A text names its container by an `id` two shapes may share.** After a paste between
        files, two shapes can share an `id`; the text is the label of the shape that holds its
        middle, not of the first.
    *   **A sketch is drawn at its own size.** Excalidraw writes text at 20 pixels, near the
        player's 24, so `excalidraw::SCALE` is 1, where Draw.io's is 2.
*   **Build step 3** is built on 2026-12-13: the BPMN reader, which matches names by their
    namespace, its fixtures 130 to 133, the shapes `circle`, `page` and `bracket`, the keys
    `border`, `markers` and `title` of a part, the renderer's notation in paths every export
    reads, and the gallery's reference `bpmn`
    ([the guide](../../guide/language/draw-a-view-from-a-bpmn-file.md),
    [the note](../../verification/2026-12-13-bpmn-views.md)). It changed six things:
    *   **What a process engine reads is skipped without a warning.** Decision 5 dropped
        `extensionElements` with a warning. Camunda Modeler, Zeebe's modeler and Signavio
        write extensions into nearly every file, so the warning would come with every
        process, as the hand-drawn look of Excalidraw would have, and teach authors to
        ignore warnings. Extensions, like conditions and scripts, are not part of the
        drawing; colors still are, and are reported.
    *   **A closed pool is a box with square corners.** A participant with no process, or
        drawn with `isExpanded="false"`, holds nothing, so it is a `rectangle`, not a frame;
        a rectangle of a BPMN view, and a pool or a lane, have square corners, as modelers
        draw them, and a rounded box has corners of an eighth of its shorter side.
    *   **Titles and outside labels are drawn small.** A pool's or a lane's title is at most
        24, in its band of 60, the modeler's 30 at twice its size, turned to read from
        bottom to top; a label under an event, a gateway or a data element is 20, broken at
        16 letters as a modeler wraps a name into a box of 90. A label's box keeps the size
        of the file around its middle, which is placed at twice its size, since the player
        draws the label at a fixed size from its middle.
    *   **No line separates a pool's band.** Modelers draw a line between a pool's title band
        and its lanes; the lanes' own outlines draw it, and a pool without lanes is drawn
        without it.
    *   **An annotation's text is centered in its bracket,** as every label of a box is,
        where modelers write it from the left.
    *   **An element drawn twice is named by its second shape's address.** A data store
        shown in two lanes has two shapes of one element. The second is addressed by the
        element's `id` and `~2`, as decision 6 addresses a shared id, with a warning at the
        line of the second shape.
*   **Build step 4 is split in three,** so each part merges when its checks pass: 4a, the
    hooks that open a view or dive, with `open` and `close`; 4b, the hooks that open an
    image, with the image checker, `Package::bytes`, `Plan.images` and the codes `LCL-R094`
    and `LCL-R095`; 4c, decision 12's drill-downs of a collapsed subprocess.
*   **Build step 4a** is built on 2026-12-13: the hooks of every kind of view with `tag`,
    `part` or `on` and `view` or `dive`, the actions `open` and `close`, the steps
    `open-hook` and `close-hook`, the effects `dive` and `rise` with their `anchor`, the
    callout's place in decision 15's order, the codes `LCL-R090` to `LCL-R093` and
    `LCL-V023` to `LCL-V026`, fixtures 134 to 136, the runtime's callout, dive and rise, the
    renderer's and the PDF's placed nodes, and the showroom's section Hooks
    ([the guide](../../guide/language/open-a-hook-of-a-drawing.md),
    [the note](../../verification/2026-12-13-hooks.md)). It changed six things:
    *   **The checks along paths are in the semantic pass.** Decision 14 put them in the
        didactic pass's walk. A wrong `open` is an error, which the semantic pass gives, so
        `semantic::hooks` walks every path with the same walk of the story, and the
        didactic pass is left its warnings.
    *   **The caption stands under the callout,** and the camera frames it with the callout
        and the region, so the words are read after the picture, at the size of 28.
    *   **The parts over the region give way first in a dive.** Decision 13 has the sub-view
        fade in inside the region. Where the region holds a label of the drawing, the label
        showed through the sub-view, so the parts of the view left that stand over the region
        fade over the first third of the dive and the rest over its second half.
    *   **The view entered is drawn calm.** A spotlight belongs to the view it was set in: a
        rise draws the view above without the spotlight the sub-view had, and a dive draws
        the sub-view without the one of the view left.
    *   **A scene that names its view leaves every dive.** It starts in its view, cut, as any
        scene that names its view does, so a later `close` has no dive to rise from and
        `LCL-V024` reports it.
    *   **`LCL-R093` refuses a binding too.** An appearance whose `at`, `size`, `from` or
        `to` is an expression of signals moves while a story plays, as one that `move` names
        does.
*   **Build step 4b** is built on 2026-12-13: hooks with `image`, `lcl::image` and its
    checks of decision 17, `Package::bytes`, `Plan.images`, the codes `LCL-R094` to
    `LCL-R096`, fixtures 137 and 138, the picture in the runtime's callout, the pictures in
    the offline file and in `serve`'s page, and fixture 137 in the showroom's section Hooks
    ([the guide](../../guide/language/open-a-hook-of-a-drawing.md#show-a-picture-beside-the-drawing),
    [the note](../../verification/2026-12-13-image-hooks.md)). It changed five things:
    *   **A picture travels as a `data:` address.** Decision 18 had the player make a
        `blob:` address when a hook opens and revoke it when it closes. The renderer already
        takes a `data:image/` address, an **Export frame** of the SVG keeps a `data:` picture
        where a `blob:` address would point at nothing once the page is closed, and a `data:`
        address has no lifetime to manage. The player still reads the first bytes of each
        picture again, takes the type only from them, and writes the address itself; an
        address the page carries is never passed on as it is.
    *   **The browser's compiler keeps three arguments.** Contract 5 added a fourth,
        `images`. A picture rides instead among the `texts` as its `data:` address, which the
        module decodes, so `compile` and `open` keep their form and an editable offline
        file, whose source already carries `texts`, recompiles with its pictures. The answer
        carries no bytes: the page already has them.
    *   **An editable offline file carries its pictures once.** Its `lc-images` is `{}`, and
        the pictures are in its source's `texts`, which its editor compiles with and saves;
        a file that only plays, and `serve`'s page, carry them in `lc-images`.
    *   **`serve` reads the pictures for its page, not by an address of its own.** Decision
        18's `GET /<secret>/api/images/<path>` is not built: the page of `serve` carries the
        pictures as the offline file does, and the studio carries none yet.
    *   **A picture not given has its own warning.** Decision 20 gave it a warning;
        `LCL-R096` is that warning, as `LCL-R042` is for a Mermaid file, and the callout
        takes 16 by 9.
*   **Build step 4c** is built on 2026-12-14: decision 12's drill-downs, read by the BPMN
    reader (`Reading::drill_downs`), kept by the resolution pass (`Sources::drills`), counted
    as hooks that dive by the semantic pass and written by the lowering, fixture 139, and its
    tile in the showroom's section Hooks
    ([the guide](../../guide/language/draw-a-view-from-a-bpmn-file.md#dive-into-a-subprocess),
    [the note](../../verification/2026-12-14-bpmn-drill-downs.md)). It changed five things:
    *   **Drill-downs are read three levels down, in one reading of the file.** Decision 12
        set no depth. The reader parses the file once and follows each drill-down's own
        drill-downs to `bpmn::MAX_DRILL_DEPTH`, the depth decision 14 allows a chain of dives;
        one deeper is drawn collapsed with a warning `LCL-R085`, and a diagram followed
        already is not followed again, so a file written by hand whose diagrams draw each
        other ends.
    *   **A drill-down's view is reached only by its hook.** Its name, `<view>.<subprocess
        id>`, holds a dot and the subprocess's own identifier, which no reference of a
        document takes, so it never meets a view of the document; a story reaches it with
        `open` and the subprocess's `id`. Its `title` is the subprocess's name, which the
        outline says: "Dives into Check the return."
    *   **"The same part" is said in full.** A hook of the document takes the place of a
        drill-down when its `part` is the subprocess, its `tag` marks the subprocess alone,
        it is `on` the appearance that draws it, or its name is the subprocess's `id`.
    *   **An `open` in a BPMN view not read is not refused.** Where a compiler is given the
        file's path and not its text, the view's drill-downs are not known, so `LCL-V023` is
        not given for an `open` in it, as nothing is said of the view's parts.
    *   **`LCL-V023` is given in a document with no hook.** The check along a story stopped
        when no view had a hook, so an `open` in such a document was not reported; it is now,
        with a test.
*   **Build step 5** is built on 2026-12-14: decision 16's hook marks, the cursor, Escape,
    the breadcrumb, focus, the outline's **In this view**, the slide show, the small screen's
    sheet and what is said, in the runtime (`hooksIn`, `storyHooks`, `openHook`,
    `closeInnermost`, `riseTo`, `trail`, the motions of `exploreState`, `FrameOptions.sheet`)
    and the player, with a tile in the showroom's section Hooks
    ([the guide](../../guide/player/play-a-story.md#open-the-hooks-of-a-drawing),
    [the note](../../verification/2026-12-14-hooks-by-hand.md)). It changed six things:
    *   **A mark is a button over the canvas, not a part of the frame.** It is HTML in the
        player's layer, so a pointer, a finger and a screen reader reach it as a button, it
        is not a stop of Tab since the cursor and the outline reach it, and an exported frame
        does not hold it.
    *   **A mark moves aside from another mark, not from a label.** The player knows where
        the marks stand in pixels, not where the renderer drew each label; a mark that would
        cover another moves down.
    *   **Escape closes what the story opened, once the viewer explores.** When exploring
        starts, the story's open callout and its dives go with the viewer, so the breadcrumb
        shows them and Escape closes the innermost thing on screen, whoever opened it.
    *   **A second press on a callout's mark closes it,** as a disclosure does, with
        `aria-expanded` saying which.
    *   **The panel lists the hooks whose region overlaps the entity.** The plan does not
        say which entity a hook hangs on, only its region, so the panel's **Opens** lists the
        hooks of the view whose region overlaps the selection's box.
    *   **A motion by hand plays on the player's own clock,** the story's being stopped, and
        `DiveState` keeps the region of the hook, so a rise by hand shrinks back into it. On
        a screen narrower than 800 pixels the page now scrolls and the stage keeps 62% of the
        screen's height; it used to shrink to nothing, so a phone showed no stage at all.
*   **Build step 6** is built on 2026-12-14: the golden presentation "A refund, from the
    sketch to the process", `examples/golden/refund-journey`, in eight scenes, with its
    tests in `crates/lcl` and `packages/visual-runtime`; it enters the showroom with the
    other golden presentations, and the tile of hooks by hand shows what the outline says
    when a story dives ([the presentation](../../../examples/golden/refund-journey/README.md),
    [the note](../../verification/2026-12-14-the-refund-journey.md)). It changed four
    things:
    *   **The drawings are written by a script, in the form each tool saves.** Decision 23
        names "a screenshot of the refund page", "a Draw.io drawing" and an Excalidraw
        sketch; none of them was saved by its tool. The note's `make.py` writes the sketch
        and the services drawing, and draws the page with Pillow, a page of no real shop; the
        process is the hand-written file of fixture 139. The README of the presentation says
        so.
    *   **The view of the services is named `behind-the-page`,** since the entity
        `services` of the sketch holds the name and a view and an entity share one space of
        names.
    *   **The outline names a view as the breadcrumb does,** by its `title` or its identifier
        in words with a capital; it said "Dives into process." beside a breadcrumb that said
        "Process".
    *   **A callout covers the marks under it, and its caption fits its panel.** The marks of
        the services and of the check stood on the picture of the page, and on a phone the
        caption ran past the sheet. A mark whose corner an open callout covers is hidden
        until the callout closes, and a caption shrinks to the width of its panel.
*   **Not built:** the pictures in the studio, in a bundle and in a plan dropped alone, and
    the PDF export of a frame that holds one (it refuses it), the didactic warning at a third
    dive and the warning of a callout too small to read (decisions 14 and 15), VoiceOver's
    reading of the marks (verification 5 asks for it; the names were checked in the page, not
    heard). A file saved by Draw.io itself, or by a BPMN modeler
    itself, was not read: the fixtures are written by hand or by a script in each format (the
    notes say how).
