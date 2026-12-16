---
title: "The studio"
type: reference
area: studio
date: 2026-12-12
summary: "Every address, file, policy, state, region, save state, key, stored preference and build command of the studio that lonely-chart serve carries, with the limits of each."
---

# The studio

This page lists what the studio of lonely-chart is made of and how it answers: the addresses
it reads and writes, the files the binary carries, the policy its page runs under, the states
of its canvas, its code, its save states, its keys, what it keeps in the browser, and the
commands that build and check it. The list is complete for what is built today, the shell
and the code editor of [design 10](../architecture/designs/10-the-studio.md), build steps 5
and 6. [Open a document in the studio](../guide/studio/open-a-document-in-the-studio.md) and
[Edit a document in code](../guide/studio/edit-a-document-in-code.md) walk through it, and
[the shell of the studio](../architecture/studio.md) explains how its parts fit.

## How to read an entry

Each section is a kind of item. A table gives each item with what it is, its limits, and the
test that holds it to that.

## The addresses

The studio is served under the secret of a run of `serve`
([Commands, `serve`](commands.md#serve)), and makes every other address from the one it was
opened at, so it needs no other knowledge of the server.

| Address | What the studio does with it |
|---|---|
| `/<secret>/studio/?path=<path>` | Its own page; `<path>` is the document, from the folder, as the list links it |
| `/<secret>/studio/` | [The home page](#the-home-page), where **All documents** and **Choose a document** go |
| `/<secret>/api/bundles/?name=<name>` | Imports a bundle from the home page: `POST` with the header `X-Lonely-Chart: 1`, `Content-Type: application/zip` and the bundle's bytes, at most 8 MiB. `201` with the report `{"folder", "path", "files", "title", "errors", "warnings", "writtenBy"}`; `422` with `{"refusals"}`, each `{"code", "severity", "entry", "message"}`, when the bundle is refused and nothing was written; any other answer a failure whose body is the message ([Open a bundle](#open-a-bundle)) |
| `/<secret>/api/documents/` | The list of the home page, read with the header `X-Lonely-Chart: 1`: `{"folder", "creates", "total", "documents"}`, each document `{"path", "title", "errors", "readable", "modified"}` |
| `/<secret>/api/documents/<path>` | Reads the document with the header `X-Lonely-Chart: 1`, then every 1.5 seconds with `If-None-Match` and the last version, which changes with the document and with each file it reads, such as a Mermaid file. The texts of those files go to the compiler with the document, so a Mermaid view is drawn from its file; when only they change, the studio opens the document again with the new texts, once its own text is saved. Writes the document with `PUT`, the same header, `Content-Type: application/json`, `If-Match` with the digest it last saw and `{"text"}`: `200` with the new digest, `412` with the digest the file has when it changed on disk, any other answer a failure whose body is the message |
| `/<secret>/api/proposals/<path>` | The proposals of the open document, read with the header `X-Lonely-Chart: 1` when it opens and every 1.5 seconds: `{"document", "proposals"}`, each `{"name", "summary", "operations", "state", "diff", "message", "modified"}`. **Accept** sends `POST`, the same header, `Content-Type: application/json` and `{"name"}`: `200` with `{"document", "digest", "message"}`, any other answer a refusal whose body is the message, and nothing written ([The proposals of an agent](#the-proposals-of-an-agent)). An answer without a list shows no proposal |
| `/<secret>/studio/sets/<folder>.json` | The bundle of an official asset set, such as `sets/icons.json`, which the worker fetches before it opens a document that imports the set, when the drawer opens, and after a transaction that imports it, each once a session ([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)). `application/json; charset=utf-8` under the studio's policy; a folder that is not lowercase words joined by `-`, or not a set, answers `404` |
| `/<secret>/play/<path>` | Where **Play** goes, and **Play** of a document on the home page |
| `/<secret>/` | The list of `serve`, which plays the documents without the studio and links to the home page |

A path in an address is percent-encoded byte by byte except letters, digits and `-._~/`, as
`serve` writes its links (`encodePath`, tested by `apps/studio/test/address.test.ts`).

## The files the binary carries

`pnpm studio` builds the studio into `apps/cli/assets/studio/`, and the binary embeds these
five files (`apps/cli/src/studio.rs`):

| File | What it is | Media type |
|---|---|---|
| `index.html` | The page | `text/html; charset=utf-8` |
| `studio.js` | React, React Aria Components, CodeMirror, the editor's core, the runtime and the renderer, in one script, headed by the notices of every package it bundles | `text/javascript; charset=utf-8` |
| `studio.css` | The tokens of both themes, the controls of the design system, the shell's layout and the highlighting of the code | `text/css; charset=utf-8` |
| `worker.js` | The compiler's side of the worker, headed by the product's notice | `text/javascript; charset=utf-8` |
| `lcl_wasm.wasm` | The compiler, `crates/lcl-wasm`, built with the paths of the machine rewritten, and with the SHA-256 of the sources it was built from in its custom section `lonely-chart-inputs` | `application/wasm` |

They were 2,265,746 bytes in all on 2026-12-12, the module 1,120,598 of them, 370,346 in
gzip, with no drawing of an asset set
([the note](../verification/2026-12-12-asset-sets-loaded-on-demand.md)). Beside them the binary
gives the bundles of the asset sets at `sets/<folder>.json`. Any other name under
`/<secret>/studio/` answers `404`.

## The policy of the page

Every file of the studio is sent with this content security policy:

```text
default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'self'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
```

| Directive | Why |
|---|---|
| `script-src 'self' 'wasm-unsafe-eval'` | Its own script, and the compilation of the compiler's module; no `eval`, no inline script |
| `worker-src 'self'` | Its own worker, which runs the compiler |
| `connect-src 'self'` | Requests only to the `serve` it came from |
| `style-src 'self'` | Its own style sheet and nothing inline. React Aria's rule for what can be pressed is in the design system's style sheet, and the page names React Aria's element, `<meta id="react-aria-pressable-style" />`, so React Aria inserts no style ([Design system](design-system.md#run-under-a-strict-policy)). CodeMirror's own rules go into a style sheet built from script and adopted by the document, which the policy allows, instead of the `<style>` element it would insert (`apps/studio/src/adopted-styles.ts`) |
| `img-src 'self' data: blob:` | The page's empty icon, `data:,`, so the browser asks the server for no favicon; and the SVG that [Export image](#export-image) draws into a PNG, from an address the page makes and frees |
| `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'none'` | No site frames it, and nothing changes where its links and forms go |

## The states of the canvas

| State | Shown when | What it says |
|---|---|---|
| No document | The studio is given no document, which the page never does: without `?path=` it shows [the home page](#the-home-page) | "No document is open.", "Choose one on the home page, or start a story there." and **Choose a document** |
| Opening | The first read takes more than 300 milliseconds (`LOADING_DELAY_MS`) | "Opening `<path>`…" |
| Could not be opened | `serve` refuses the read, cannot be reached, or the compiler's module fails | "The document could not be opened.", the reason, and **Choose a document** |
| Does not compile | The document has no plan | "The document does not compile yet.", its first error, and "Correct it in the code; the studio saves it." |
| No scene | The plan has no story with a scene | "This document has no scene to show yet." |
| On the canvas | The plan has a scene | The end of the scene chosen in [the storyboard](#the-storyboard), the first scene of the first story at first, or the moment after an action chosen in [In this scene](#the-inspector), after the scenes a viewer passes through to reach it, drawn by the renderer with the tokens of the theme the system asks for. When the system changes theme, the studio draws in the other one and keeps the document, its history, its selection and the place in the code: it does not read the file again |
| Last plan kept | The text stopped parsing after a plan was shown | A banner, "The text does not parse at line `<n>`: `<message>` The canvas shows the last plan that compiled." |

A view of kind `mermaid` is drawn from its file in "On the canvas", as the player draws it,
with the text `serve` gives under `texts`. The showroom shows that seventh case, "A Mermaid
view", with fixture 82.

While `serve` does not answer a later read, a banner says "lonely-chart serve does not
answer." until it answers. `apps/studio/test/shell.test.tsx` renders each state with the
real compiler and a fake `serve`.

## The top bar

| Control | Shown | What it does |
|---|---|---|
| **All documents** | Always | A link to [the home page](#the-home-page) |
| The title, then the scene | With a document | Where you are; a story without a title is named by its scene alone |
| The save state | With a document | "Saved", "Saving" or "Not saved"; **Retry** beside it after a failed write |
| **Search** | With a document | Opens [the command palette](#the-command-palette), as Ctrl K does; its tip says "Search or run a command" with the key |
| The count of problems | With a document | Its name says "No problems" or the numbers of errors and warnings; pressed, it opens the dialog **Problems**, one line a diagnostic with its severity, code, line, column, message and **Show in the code**, which shows the code, puts the cursor on the diagnostic and focuses the code |
| **Code** | With a document | A toggle, pressed while the code is shown; not pressed when a document opens |
| **Inspector** | With a document | A toggle, pressed while the inspector is shown; not pressed when the studio is first opened, since [the style panel](#the-style-panel) styles the canvas |
| **Storyboard** | With a document | A toggle, pressed while the storyboard is shown |
| **Layers** | With a document | A toggle, pressed while [the panel of the layers](#the-layers) is shown; not pressed when a document opens |
| **Play** | With a plan and no error | Opens `/<secret>/play/<path>`, which compiles the same file |

## The main menu

A button named "Main menu" stands at the top left of the canvas while a document is open, as
Excalidraw's menu does (`apps/studio/src/main-menu.tsx`, a `PopoverButton` of
[the design system](design-system.md); tested by `apps/studio/test/shell.test.tsx`). It opens
a panel beside it; Escape and a press outside close it, and the focus comes back to the
button. It holds only what works:

| Item | Shown | What it does |
|---|---|---|
| **All documents** | Always | A link to [the home page](#the-home-page) |
| **Play** | With no error | A link to `/<secret>/play/<path>` |
| **Keys** | Always | Closes the menu and opens [the keys](#the-dialog-of-the-keys), as **?** does |
| **Export image…** | Always | Closes the menu and opens [Export image](#export-image) |
| **Hide the panels**, or **Show the panels** | Always | Turns [the mode without panels](#the-modes) on or off |
| **View only**, or **Edit again** | Always | Turns [the mode to only view](#the-modes) on or off |
| **Theme** | Always | **As the system**, **Light**, **Dark**: the class `lc-light` or `lc-dark` on the root of the page, or none, and the tokens the canvas draws with; kept under `lonely-chart.studio.theme` |
| **Canvas background** | With a canvas view on screen, while editing | Writes `background` of the view, as `set`, or removes it for **Default background**; the row offers the theme's own, pale gray, pale yellow, pale blue and pale bluish green, and [the picker](#the-color-picker) every hue in its five shades and a hex code. Says "Canvas background: <word>." |

## The style panel

While the selection holds only appearances of a canvas view, the panel named "Style" floats
over the left of the canvas, under the main menu, as Excalidraw shows the style of a
selection (`apps/studio/src/style.ts` and `apps/studio/src/style-panel.tsx`, drawn with
`ChoiceGroup`, `QuickChoice`, `ColorChoice` and `ValueSlider` of [the design system](design-system.md),
with the colors of `apps/studio/src/colors.ts`; tested by `apps/studio/test/style.test.ts`,
`apps/studio/test/colors.test.ts` and `apps/studio/test/shell.test.tsx`). It is
hidden while the asset drawer is open, which takes its place. It shows a row for each key
that one of the things selected takes, by its kind:

| Kind | Keys |
|---|---|
| A box, an ellipse, a diamond | `stroke`, `fill`, `fill-style` (with a `fill` only), `stroke-width`, `line`, `sloppiness`, `edges` (a rectangle and a diamond only), `font-family`, `font-size`, `text-align`, `vertical-align`, `opacity` |
| A text (`shape: text`) | `stroke`, `font-family`, `font-size`, `text-align`, `vertical-align`, `opacity` |
| A connector | `stroke`, `stroke-width`, `line`, `sloppiness`, `connector`, `head`, `tail`, `font-family` (with a label only), `opacity` |
| A line (`shape: line`) | `stroke`, `stroke-width`, `line`, `sloppiness`, `head`, `tail`, `opacity` |
| A drawing of an asset | `stroke`, `opacity` |
| A group | `stroke`, `fill`, `stroke-width` |

| Row | Options | Written |
|---|---|---|
| **Stroke** | **Default stroke**, foreground, vermilion, bluish green, blue; the color chosen opens [the picker](#the-color-picker), whose grid holds the theme's own, foreground, muted, accent and the eight hues | The word, or the hexadecimal, quoted in YAML; the theme's own removes it |
| **Background** | **Default background**, pale vermilion, pale bluish green, pale blue, pale yellow; the picker's grid holds the theme's own, the canvas (`background`) and the eight hues at their pale shade | The word, or the hexadecimal; the theme's own removes it |
| **Fill** | Hachure, cross-hatch, solid | `fill-style`; solid removes it. The row shows once a thing selected has a `fill` |
| **Stroke width** | Thin, bold, extra bold | `STROKE_WIDTHS`: 4 and 6 units on a box or a group, 5 and 8 on a connector or a line; thin removes the key |
| **Stroke style** | Solid, dashed, dotted | `line`; solid removes it |
| **Sloppiness** | Architect, artist, cartoonist | `sloppiness`; architect, the clean line, removes it |
| **Edges** | Sharp, round | `edges`; round removes it |
| **Arrow type** | Straight, curved, elbow | `connector`; straight removes it |
| **Start**, **End** | None, arrow, triangle, circle; More arrowheads, all fourteen of `TIPS`, each drawn from the path the canvas draws | `tail`, `head`; the default of the kind, `arrow` at the end of a connector and `none` elsewhere, removes it |
| **Font family** | Hand-drawn, normal, code | `font-family`; normal removes it. The field of text takes the same letters |
| **Font size** | S, M, L, XL | `FONT_SIZES`: 24, 32, 48, 64 |
| **Text align** | Left, center, right | `text-align`; center removes it |
| **Text position** | Top, middle, bottom | `vertical-align`; middle removes it |
| **Opacity** | A slider from 0 to 100 by tens, "Mixed" when the things selected differ | `opacity`, at the release of the thumb or at a key; 100 removes it. Says "Opacity: 40." |
| **Layers** | Send to back, send backward, bring forward, bring to front | `move` of the appearances in their view |
| **Align** | Two things or more: the six alignments of [the alignment](#the-alignment); three or more: the two distributions | As the keys Alt |
| **Actions** | Duplicate, Delete; Group with two things or more; Ungroup with one group | As Ctrl D, Delete, Ctrl G and Ctrl Shift G |

A row is one stop of Tab, and the arrows go between its options; each option is named for a
screen reader and in a tooltip. An option is pressed when every thing selected that takes the
key has that value, the default when it writes none; none is pressed when they differ, or
when the value is one the row does not offer, such as a font size of 30. A color of its own
shows on the button More of its row.

A choice is one `edit` of the document, as one step of undo: a `set` of the key of every
appearance that takes it and has another value, or a `remove` where the value chosen is the
default and the key is written. The status line says "<row>: <option>.", with ", on <n>
things" for several, or "<row>: <option>, as it already was." when nothing changes.

The layers are the order of the appearances in their view, which the canvas draws in, the
last on top. **Send to back** and **Bring to front** move what is selected before or after
every other appearance of its view, keeping their order; **Send backward** and **Bring
forward** move each past the next appearance not selected. Each is a `move` of an appearance
to its new position in `views/<view>/appearances`, and says "Sent it to the back.", "Brought
2 things forward." or, when nothing moves, "...: nothing to move past."

The renderer draws the words of a text in its `stroke`, and takes a press within
`LINE_HIT_WIDTH` (12) pixels of a connector or a line, a band along it that draws nothing,
at every zoom.


### The color picker

The swatch after the quick swatches of **Stroke**, **Background** and **Canvas background**
shows the color chosen and opens the picker, as Excalidraw's (`ColorChoice`; the colors in
`apps/studio/src/colors.ts`):

| Part | What it holds | Keys |
|---|---|---|
| **Used in this document** | Up to five colors of its own that the canvas views write for the key, the most used first; absent when there are none | |
| **Colors** | The grid, five a row: `STROKE_COLORS` (the theme's own, `foreground`, `muted`, `accent`, then `gray`, `vermilion`, `orange`, `yellow`, `teal`, `sky`, `blue`, `purple`) or `FILL_COLORS` (the theme's own, `background`, then the hues at their `pale-` shade) | Q W E R T, A S D F G, Z X C V B |
| **Shades** | The five words of the hue chosen, `faint-`, `pale-`, `soft-`, the hue and `deep-`; "This color has no shades." for another color | 1 to 5 |
| **Hex code** | Six digits, with or without `#`, taken with Enter | |

A choice in the picker writes at once and leaves it open; Escape and a press outside close it.
A shade's tooltip names it, and says "light for a line: under 3:1 on the canvas" for a stroke
of `faint-`, `pale-` or `soft-`, and "dark for words: under 4.5:1 with the text" for a
background of the hue or `deep-`, the shades that fall under those ratios in one theme at
least; the test of the colors measures them against both themes.
## The tools

A row of tools floats at the top middle of the canvas once a scene is on screen, as
Excalidraw's does (`apps/studio/src/tools.ts`, drawn by `ToolGroup` of
[the design system](design-system.md); tested by `apps/studio/test/shell.test.tsx`). It is one
stop of Tab, and the arrows go from tool to tool. The tool in use is pressed, with a bar under
it. A tool that makes something is used once, then the canvas is back to **Selection**, as in
Excalidraw, unless the lock keeps it; **Hand** and the **Eraser** stay. Choosing one gives the
canvas the focus and says how it is used in the status line.

| Tool | Keys on the canvas | A press on the canvas | Enter on the canvas |
|---|---|---|---|
| **Keep the tool in use** (the lock) | Q | A toggle: while pressed, a tool stays in use after it is used. "The tool in use stays after it is used. Press Q again to let it go back to Selection." | |
| **Hand** | H | A drag moves the view, as Space and a drag do; nothing is selected or moved. The pointer is a hand | Nothing |
| **Selection** | V, 1 | Selects, moves, resizes, turns, or selects by area | Edits the words of the one thing selected |
| **Rectangle** | R, 2 | A drag draws a dashed rectangle and the release [adds a box](#add-a-box-a-text-and-a-scene) of its size, each side 20 units at least, square with Shift; a click adds one of 320 by 200, its middle at the press | Adds a box at the free place nearest the middle |
| **Diamond** | D, 3 | As Rectangle, for a box of shape `diamond` | As Rectangle |
| **Ellipse** | O, 4 | As Rectangle, for a box of shape `ellipse` | As Rectangle |
| **Arrow** | A, 5, unless one box that connects is selected, when A opens the list "Connect ... to" | Starts a connection from the box under the press, anywhere inside it; the release on another box, or near it, [connects them](#the-connection), and on no box adds [a connected copy](#the-connected-copy) there. Off a box: "Drag from a box to another box to connect them." | Nothing |
| **Line** | L, 6 | A drag draws the line from the press to the pointer, with Shift at an angle of a step of `ANGLE_STEP` (15) degrees, its length kept; the release [adds a line](#add-a-box-a-text-and-a-scene). A click, or a line shorter than `SHORTEST_LINE` (4) units: "Drag from where the line starts to where it ends." | Nothing |
| **Draw** | P, 7 | A drag draws a line through the pointer, a point each time it has gone a pixel; the release [adds a line drawn by hand](#add-a-box-a-text-and-a-scene) through the points the stroke turns at, within half a pixel. A click: "Drag to draw a line by hand." | Nothing |
| **Text** | T, 8 | As Rectangle, [adds a text](#add-a-box-a-text-and-a-scene) of the size dragged, or of 320 by 80 at a click, and opens its field | Adds a text in the middle, and opens its field |
| **Frame** | F | A drag draws a dashed rectangle and the release adds [a container](#the-containers) over it. A click: "Frame: drag around the boxes it holds." | Nothing |
| **Eraser** | E, 0 | Takes the node under the press and every node the pointer passes over, drawn at 30% of their opacity while the drag goes on; the release [deletes them](#the-delete) in one transaction. The pointer is a cell | Nothing |
| **Space** | S | A drag draws a band as long as the scene, from the line of the press to the pointer, across or down by the way the drag goes most; the release [makes the room](#make-room) of its length. A click says how it is used | Nothing |
| **Assets** | | A toggle, pressed while [the asset drawer](#the-asset-drawer) is shown; it opens with the focus in the drawer's search, and the focus comes back to it when the drawer closes | |

| What the tool says | When |
|---|---|
| "Hand: drag to move the view. Nothing is selected or moved." | **Hand** chosen |
| "Rectangle: click where the box goes, or drag its size; Shift makes it square. Enter puts it in the middle." | **Rectangle** chosen; **Diamond** and **Ellipse** say the same of a diamond, even with Shift, and of an ellipse, a circle with Shift |
| "Arrow: drag from a box to another box to connect them." | **Arrow** chosen |
| "Line: drag from where the line starts to where it ends; Shift keeps its angle to steps of 15 degrees." | **Line** chosen |
| "Draw: drag to draw a line by hand." | **Draw** chosen |
| "Text: click where the words go, or press Enter to put them in the middle." | **Text** chosen |
| "Eraser: click a thing, or drag over things, to delete them. Escape stops." | **Eraser** chosen |
| "Frame: drag around boxes to hold them in a container; boxes dropped in it later join it." | **Frame** chosen |
| "Space: drag across or down from where room is needed; a drag back takes room away." | **Space** chosen |

Escape with a tool chosen goes back to **Selection** and keeps the selection. While a tool
other than **Selection** is chosen, the pointer over the canvas is a crosshair, a hand or a
cell. A **double click on the empty canvas**, with **Selection**, adds a text there, as in
Excalidraw.

## The code

The region `#studio-code`, named "Code", sits left of the canvas, with a divider named
"Resize the code" between them (`apps/studio/src/code.ts`, `apps/studio/src/shell.tsx`).

| Item | What it is | Held by |
|---|---|---|
| The editor | CodeMirror 6 with the line numbers, the highlighting of XML or of YAML, by the spelling of the document's first character, which it follows when the text changes it, the active line, the gutter of the diagnostics, and long lines wrapped under the first character after their indentation and after the `- ` of an item | `apps/studio/test/code.test.ts` |
| Its history | None of its own. Each change goes to the editor's core as splices, origin `code`, typing within 500 milliseconds being one entry; a change of another origin, such as an undo or a change from disk, is put in the code by the studio | `apps/studio/test/code.test.ts` |
| The diagnostics | Each underlined from its index to its end, wavy in the color of danger or warning, a mark in the gutter, and its message and code on hover | `apps/studio/test/code.test.ts` |
| Its width | 480 pixels at first, from 280 to 960; the divider moves by 8 pixels a press of an arrow, and **Enter** folds the code | `apps/studio/test/shell.test.tsx` |
| Hidden at first | A document opens with the code folded, whatever the last visit left, so the canvas has the room and the code is opened on purpose; **Code** in the top bar shows it, at the width the last visit kept (`CODE_DEFAULT` in `apps/studio/src/app.tsx`) | `apps/studio/test/shell.test.tsx` |

## The selection

The editor's core keeps what is selected as paths; the code and the canvas show it
(`apps/studio/src/selection.ts`, tested by `apps/studio/test/selection.test.ts` and
`apps/studio/test/shell.test.tsx`).

| Made by | Selects | Shown |
|---|---|---|
| The cursor of the code, moved or typing | The appearance, entity or relation that holds the cursor, through the compiler's `pathAt`; nothing elsewhere | The canvas outlines the node of an appearance, or every node of an entity or a relation |
| A click on a node of the canvas | `views/<view>/appearances/<name>` of the appearance that draws it, in the view on screen first; nothing for a node no appearance writes | The outline, and the code selects the span `locate` gives for the path, scrolled to the middle, without taking the focus |
| A click with Shift on a node | That appearance added to the selection, or taken out of it when it is there | One outline a node; the code selects the text of the node clicked |
| Tab, Shift Tab while the canvas has the focus | The next object of the canvas, or the one before, in reading order (by rows from the top, then from the left), wrapping; the first or the last when nothing is selected | As a click |
| A drag over the empty canvas, 3 pixels or more | Every box and connector wholly inside the rectangle from the press to the pointer, by `keysInside` of `apps/studio/src/marquee.ts`; with Shift, added to what was selected. A part of a Mermaid view's backdrop and a node of an earlier scene are left out | A dashed rectangle in `color.selection`, filled at `MARQUEE_FILL_OPACITY` (0.08), while the pointer moves; then one outline a node. "Session and Transport are selected." |
| A click on the empty canvas, or Escape while the canvas has the focus | Nothing | No outline |

| Item | What it is |
|---|---|
| A node not shown yet | A node the moment on screen does not show, because the scene reveals it later or hides it, is drawn at `GHOST_OPACITY` (0.3) and marked `data-ghost`, so it is selected, moved, resized and deleted as the others; the player leaves it out (`frameAt` with `{ghost}`) |
| The target of a drawing | A drawing of an asset carries a rectangle of its box that takes the pointer (`data-hit`), so a drawing whose inside is not filled is selected anywhere inside |
| The outline | A rectangle one pixel wide (`vector-effect: non-scaling-stroke`), square, `SELECTION_GAP_PIXELS` (4) pixels outside the node or around the points of a connector, in `color.selection`, drawn over the nodes and under the cursor's ring, taking no pointer |
| What is said | A status line read by screen readers (`aria-live="polite"`, class `studio-announce`), not shown, after a selection made on the canvas: "<title> is selected.", "<title> and <title> are selected." by the entity's title, the relation's label or the appearance's own text, or "Nothing is selected."; after a move, what moved and where, or why it did not |

## The move

A drag on the canvas, or an arrow while the canvas has the focus, moves what is selected
(`apps/studio/src/move.ts` and `apps/studio/src/canvas.tsx`, tested by
`apps/studio/test/move.test.ts` and `apps/studio/test/shell.test.tsx`). It edits the value
that produced what is seen ([design 10](../architecture/designs/10-the-studio.md), decision
14): the `at` of each appearance, which a box placed by automatic layout gains.

| Made by | What happens |
|---|---|
| A press on a node, then a move of `DRAG_THRESHOLD_PIXELS` (3) pixels or more | The press selects the node if it is not selected; the drag moves every node selected. While it goes on the canvas draws the moved plan at each frame, and nothing is edited |
| The release | One transaction of `set` operations, one a node, `views/<view>/appearances/<name>/at` to `[x, y]` where the snap put it, rounded to whole scene units; one entry of the history, origin `canvas`; saved as any edit |
| A release less than 3 pixels from the press | A click: no transaction |
| The arrows | Each node selected moves by `NUDGE` (1) scene unit, one entry of the history a key |
| A drag or an arrow on the frame of a group | Each member of the group moves, and the frame follows them, since a group stands around its members ([design 6](../architecture/designs/06-groups-and-pan.md)); a member named twice, itself and through its group, moves once; one member that cannot move refuses the whole move |
| Shift and an arrow | By `NUDGE_FAR` (10) scene units |
| Shift held during a drag | The move keeps to one axis, the one the pointer went further along (`alongOneAxis`) |
| Alt held when a drag starts | A copy: the originals are drawn where they stay and the moved ones over them; the release [duplicates](#the-copy-and-the-paste) what is selected by the place it reached, as new things, in one transaction. "Duplicated Order as order-2." A drag that ends where it started copies nothing |

### The snap

While a drag moves boxes, the box around them snaps, each axis on its own
(`apps/studio/src/snap.ts`, tested by `apps/studio/test/snap.test.ts` and
`apps/studio/test/shell.test.tsx`; [design 10, decision 16](../architecture/designs/10-the-studio.md)):

| Snaps to | When | Guide, in `color.guide` |
|---|---|---|
| An edge or the center of another box, left, middle or right, top, middle or bottom | It comes within `SNAP_PIXELS` (6) pixels on screen; the nearest wins | A line through every edge and center the box then shares, one line across all the boxes on it |
| A gap equal to one between two neighboring boxes of its row or column | Within 6 pixels: after them, before them, or in the middle between them | A segment across each equal gap, with a tick at each end |
| The grid of `GRID` (20) scene units | Nothing is near | None |

The grid shows as dots every 20 units behind the boxes while the drag goes on. **Ctrl** or
**Cmd** held drags without snapping, and shows neither grid nor guides. The other boxes are
those of the frame on screen, apart from connectors; a gap counts only between neighbors,
with no other box standing in it. The arrows, a resize and a turn do not snap.

The canvas takes no selection of text and no gesture of the browser (`user-select: none`
and `touch-action: none` on its SVG element), so a drag never selects the words of a label
and a pen or a finger drags rather than scrolling the page.

A move is refused, with nothing edited, when one node of it cannot move. The reason is said
in the status line:

| When | What is said |
|---|---|
| A connector is in it | "A connector follows the boxes it joins. Move one of them." |
| A node of a view of another kind, such as `mermaid` | "A view of kind mermaid places its parts from its source. Change the source to move them." |
| A node a `move` of it goes on moving at the moment shown | "It is moving at this moment. Choose the moment after its move to change where it goes." |
| A node a `move` places that no text of this file wrote, such as a step of a generated layer, whose `source` is null | "A move of this scene places it, and that move is not written in this file. Change it where it is written." |
| A node a `move` of several targets, or of its group, places | "A move of this scene takes it with other things. Change the `to` of that move in the code.", naming "the scene <title>" for an earlier scene |
| A node whose `at` is an expression | "Its place is an expression, which the studio does not solve from a drag yet. Change it in the code." |
| A node drawn by no appearance, such as an inner part of a Mermaid drawing | "This part is drawn by no appearance of the document, so it has no place to change." |

What a drag writes depends on the moment the canvas shows: the end of the scene, or the
moment after the action chosen in [In this scene](#the-inspector). The last `move` that
places the node by then, in the scene on screen (among the steps started before that
moment) or in the scenes the story passes through to reach it (the latest first), gets a
`set` of its `to`, at the step's `source` with `/move/to`; with none, the appearance gets a
`set` of its `at`. The canvas draws the moved step while the drag goes on, and after the
drop the code selects the move that changed.

After a move, the status line says "Moved <title> to <x>, <y>.", with one "<title> to <x>,
<y>" a node separated by semicolons, and ", the end of its move" after a node whose move
changed, or "Not moved:" and the compiler's refusal. With one box selected that a move
places at that moment, the inspector shows above its fields "At this moment a move of this
scene places it at <x>, <y>, not at its Position. A drag changes where that move takes
it." and a button, Show the move, that selects the move's text in the code; the resize
handles are not offered, and a resize is refused with "A move places it at this moment.
Resize it at a moment before its move, or change its size in the code."

## The resize

With one box selected, its outline carries eight square handles, one at each corner and one
in the middle of each side ([design 10](../architecture/designs/10-the-studio.md), decision
10), drawn by the renderer's `setHandles` (`apps/studio/src/resize.ts`, tested by
`apps/studio/test/resize.test.ts` and `apps/studio/test/shell.test.tsx`). They are drawn
only when a handle can resize the box, so none shows on a connector, a group, a line, a part
of a Mermaid view, a box a `move` of the scene places, a turned box, or a box whose place or
size is an expression; and none on two boxes or more.

| Made by | What happens |
|---|---|
| A press on a handle, then a move of 3 pixels or more | The side or the corner of the handle follows the pointer, the opposite one staying where it is; the canvas draws the resized plan at each frame, and nothing is edited |
| Shift held on a corner | The box keeps its proportions, by the axis that moved the most; a side ignores Shift |
| The release | One transaction: a `set` of `size` to `[width, height]`, and a `set` of `at` when the left or the top side moved, or when automatic layout placed the box; rounded to whole scene units; one entry of the history, origin `canvas` |
| A side dragged past the other | Stops at `SMALLEST_SIDE` (10) scene units from it |

| Item | What it is |
|---|---|
| The ports beside them | The four ports of [the connection](#the-connection) stay drawn with the handles, `PORT_OFFSET_HANDLED_PIXELS` (28) pixels outside the outline rather than `PORT_OFFSET_PIXELS` (14), beyond the targets of the handles |
| A handle | A square of `HANDLE_PIXELS` (8) pixels on screen, filled with the color of the canvas and stroked in `color.selection`, centered on the outline, answering the pointer in a square of `HANDLE_TARGET_PIXELS` (24) pixels, with the cursor of its direction (`nwse-resize`, `ns-resize`, `nesw-resize`, `ew-resize`) |
| What is said | "Resized <title> to <width> by <height>.", or "Not resized:" and the compiler's refusal |

The handles have no key of their own: by keyboard, change `size` in the code.

## The turn

The same box carries a round handle, joined by a thin stem that leaves the top right corner
of its outline and goes `ROTATE_HANDLE_PIXELS` (24) pixels up and right, out of the way of
the port above the box (`apps/studio/src/rotate.ts`, tested by
`apps/studio/test/rotate.test.ts` and `apps/studio/test/shell.test.tsx`). It is drawn on a
box of a canvas that is neither a connector, a group nor a line, and whose `rotate` is a
number of degrees or absent; a box a `move` of the scene places can be turned, since its
angle is its own.

| Made by | What happens |
|---|---|
| A press on the round handle, then a move of 3 pixels or more | The box turns around its center by the angle the pointer turns around it; the canvas draws the turned plan at each frame, and nothing is edited |
| Shift held | The angle snaps to steps of `ANGLE_STEP` (15) degrees |
| The release | One transaction: a `set` of `rotate` to `<angle>deg`, in whole degrees from -179 to 180, or the removal of `rotate` when the angle comes back to 0; one entry of the history, origin `canvas` |

A turned box's outline and handles turn with it, and it has no square handles: by keyboard,
or to resize it, change `rotate` and `size` in the code. The status line says "Turned
<title> to <angle> degrees.", or "Not turned:" and the compiler's refusal.

## The delete

**Delete** or **Backspace**, while the canvas has the focus and something is selected, or the
button **Delete** at the top of the inspector, removes it (`apps/studio/src/delete.ts`,
tested by `apps/studio/test/delete.test.ts` and `apps/studio/test/shell.test.tsx`).

| What is selected | What goes |
|---|---|
| A box | Its appearance, and every connector of the same view whose relation joins its entity, which would otherwise join nothing |
| A connector | Its appearance |
| A group's frame | Its appearance; its members stay |

The entities and relations of the model stay, since another view may show them. What named
an appearance that goes is changed with it, so the document stays valid:

| What names it | What changes |
|---|---|
| The `members` of a group | A `set` of `members` without it; a group left with no member is removed too, and so on outward |
| An action whose targets it alone fills, such as `reveal: transport` or `set-state` of it | The action is removed |
| An action that names others too | A `set` of `{action}/target` to the targets that stay: `reveal: [session, transport]` becomes `reveal: [session]` |

An action names an appearance by `<view>/<name>`, by its `id`, or by its entity or relation
while no appearance that stays in the view draws it. The removals of actions go from the
last to the first, by `comparePaths`, so each path still points at its action. The whole is
one transaction with `keepValid`, one entry of the history, origin `canvas`, and the
selection empties. When it would still give the document an error, nothing changes and the
status line says "Not deleted:" and the compiler's message. Otherwise it says "Deleted
<titles>." with "and its connector" or "and <n> connectors" when connectors went too, and
"1 action no longer names it." or "<n> actions no longer name them." when actions changed. A
part of a Mermaid view is refused, since its source draws it.

## The copy and the paste

While the canvas has the focus, Ctrl or Cmd with **C**, **X**, **V** and **D** copy, cut,
paste and duplicate (`apps/studio/src/clipboard.ts`, tested by
`apps/studio/test/clipboard.test.ts` and `apps/studio/test/shell.test.tsx`). A copy takes
boxes, never a connector or a group alone, and holds the text of each appearance as the
document writes it and of the entity it shows; the text of the appearances also goes to the
system's clipboard, for the code or another program.

| Keys | What happens |
|---|---|
| Ctrl C | Copies what is selected. "Copied <titles>." |
| Ctrl X | Copies it, then deletes it as Delete does. "Cut <titles>." |
| Ctrl V | Pastes the last copy into the view on screen, each paste `PASTE_OFFSET` (20) units further right and down than the one before. "Pasted <titles> as <names>." |
| Ctrl D | Pastes a copy of what is selected 20 units away at once, without changing the copy held. "Duplicated <titles> as <names>." |

A view draws one node for one entity, so a pasted box shows the same entity when the view
on screen does not show it yet, which carries a box to another view with a cut and a paste.
Otherwise, and always for a duplicate, it shows a new entity: the entity's item is copied to
the end of `model/entities` with a fresh id, the smallest free `<id>-2`, `<id>-3`, and the
same title. A box with only an `id` takes a fresh `id`. The copies are added at the end of
the view, so they are drawn over the rest, and one `reveal` of them ends the scene on
screen, because a scene shows only what it reveals and the canvas shows its end. The whole
paste is one transaction with `keepValid`, one entry of the history, origin `canvas`; the
copies are selected and the code shows the first. The reveal may bring a warning, such as
[`LCL-D004`](diagnostics.md#lcl-d004-a-scene-shows-too-many-new-things) when the scene then reveals more than seven things.

## The group

While the canvas has the focus, Ctrl or Cmd with **G** groups what is selected, and with
**Shift G** takes the group selected apart; the buttons **Group** and **Ungroup** at the top
of the inspector do the same (`apps/studio/src/group.ts`, tested by
`apps/studio/test/group.test.ts` and `apps/studio/test/shell.test.tsx`).

| Keys | What happens |
|---|---|
| Ctrl G, two boxes or more selected | One transaction adds `{id: group, members: [...], shape: rectangle}`, named `group` or the first free `group-<n>`, written before its first member so its frame is drawn under them ([design 6](../architecture/designs/06-groups-and-pan.md)), and a `reveal` of it at the end of the scene on screen, since a frame is drawn only once revealed. The group is selected. "Grouped <titles> as <name>." |
| Ctrl Shift G, one group selected | The group is removed, and every place that named it names its members instead: a target of `reveal`, `hide`, `spotlight`, `zoom`, `pan` or `fade`, which stand for a group and its members alike, and the `members` of a group around it. A single target becomes a list; a target written with its view keeps it. The members are selected. "Ungrouped <name>: <titles>." |

An ungroup is refused when a `move` names the group, since a move takes it as one block and
its `to` is the corner of the members' bounds: "A move of a scene takes this group as one
block. Change that move in the code first." A connector is not grouped. Both edits use
`keepValid`, and each is one entry of the history, origin `canvas`.

## The containers

A container is a group with `at`, `size` and `text` (`apps/studio/src/structure.ts`, tested by
`apps/studio/test/structure.test.ts` and `apps/studio/test/shell.test.tsx`;
[design 11](../architecture/designs/11-structure-on-the-canvas.md)). The canvas draws it where
it is written, its title at its top left, and it is selected by its border or its title,
since it fills nothing. It moves and resizes as a box does, and a move takes its members with
it; Enter and a double click edit its title. Its pad holds **Add a lane** and **Delete**.

| Gesture | What happens |
|---|---|
| The tool **Frame**, a drag over an area | One transaction adds `{id: frame, members: [...], shape: rectangle, at: [x, y], size: [w, h], text: Frame}`, named `frame` or the first free `frame-<n>`, holding what stands wholly inside the area and is not locked, except what a container inside it already holds; written before its first member, so drawn under them; grown upward until its top is `TITLE_ROOM` (60) units above the highest member; named in the `members` of the innermost container around the area, which no longer lists what it took; and revealed at the end of the scene on screen. "Added Frame around <titles>. Press Enter to write its title." |
| A drag of boxes, released | Each box moved whose new place stands wholly inside a container other than itself joins the innermost one and leaves the one it was in; one dropped outside every container leaves its own. The same transaction as the move: "Moved <title> into <container>." or "Took <title> out of <container>." after the words of the move. A box a `move` of the scene places is not taken |
| **Add a lane**, in the pad, the menu of the right button or the palette | [Room is made](#make-room) under the container by its height, then a container of its width and height, `{id: lane, members: [], ..., text: Lane}`, is added right after it, in the `members` of the container that holds it, and revealed. "Added a lane under <title>." Under what is not a container: "Add a lane under a container: select one, or draw one with the tool Frame." |

### Make room

A release of **Space**, or **Add a lane**, moves by its length what stands wholly at or beyond
the line on its axis, and changes by it the size of every container the line crosses, never
below `CONTAINER_MIN` (40) units; a bend of a connector at or beyond the line moves too. What
has no `at` written stays. When the far edge of what moved or grew passes the size of the
view, `views/<id>/size` grows to hold it with the margin the view had, as draw.io grows its
page; room taken away never shrinks the view. One transaction, one entry of the history.

| Said | When |
|---|---|
| "Made 120 units of room across: moved 1 thing and widened 3 containers." | Room made across; "down" for room made down. A container that grows is "widened" and one that shrinks "narrowed", on either axis |
| "Took 500 units of room away down: moved 4 things and narrowed 1 container." | A drag back |
| "... The view is now 2120 by 1380." | The view grew |
| "Made 50 units of room across: nothing stood beyond the line." | Nothing moved |

## The lock

`locked="true"` on an appearance of a canvas view makes the canvas pass it by
([design 11, decision 3](../architecture/designs/11-structure-on-the-canvas.md)). A click and
the Eraser take the first thing under the pointer that is not locked; a drag over an area,
Tab, Ctrl A and the targets of Arrow leave it out; the panel of the layers does not select
it. The player ignores the key.

| Gesture | What happens |
|---|---|
| Ctrl Shift L, Cmd Shift L, with a selection | One transaction writes `locked: true` on each thing selected, or removes it when all are locked; the selection is let go. "Locked <title>: a click passes it by. The right button on it unlocks it." or "Unlocked <title>." |
| **Lock** in the menu of the right button or in the palette | The same, to lock |
| The right button on a locked thing | A menu of one command, **Unlock**, which removes its `locked`; the thing is not selected |
| **Unlock all** in the menu of the empty canvas or in the palette, while anything of the view is locked | Removes every `locked` of the view in one transaction |

## The layers

**Layers** in the top bar opens a panel over the right of the canvas
(`apps/studio/src/layers-panel.tsx`), named "Layers", which lists the parts of the view on
screen, the one drawn on top first, each container followed by what it holds, one step in, at
most four steps. **Escape** or **Close the layers** closes it and gives the focus to the
canvas.

| Control of a row | What it does |
|---|---|
| The name, with the icon of its kind: container, group, connector, text, line or box | Selects the part, besides what is selected with Shift. A locked part: "<title> is locked. Unlock it to select it." |
| **Hide <title>**, an eye | A toggle: hides the part on the canvas while the studio is open, written nowhere. "<title> is hidden on the canvas while you work. The story still shows it." A hidden part is not selected, erased or connected |
| **Lock <title>**, a padlock | A toggle that writes or removes `locked`, as [the lock](#the-lock) does |

## The connection

A box shows four ports while it is the one box selected or under the pointer, outside the
middles of its sides, and keeps them while the pointer goes out to one; they give way while a
drag moves, resizes, turns or selects by area (`apps/studio/src/connect.ts` and
`apps/studio/src/magnet.ts`, tested by `apps/studio/test/connect.test.ts`,
`apps/studio/test/magnet.test.ts` and `apps/studio/test/shell.test.tsx`;
[design 10, decision 17](../architecture/designs/10-the-studio.md)).

| Made by | What happens |
|---|---|
| A drag from a port, 3 pixels or more, over a box that can be connected or within `MAGNET_PIXELS` (24) pixels of its outline | The box pulls the end (`pulling`): the topmost box under the pointer, otherwise the one whose outline is nearest. It is outlined as the place to drop, with the middles of its four sides as points, and a dashed line shows the connector as it will be drawn, its real route (`previewRoute`) |
| The same drag within `SIDE_SNAP_PIXELS` (20) pixels of the middle of a side | The point there is filled, and the line enters by that side |
| The same drag over no box, further than `MAGNET_PIXELS` from the box it comes from | A dashed box, tinted with `color.selection` at 0.08, shows the copy a release adds (`copyAt`), and the line runs to it |
| The release over such a box | One transaction with `keepValid`: for an end that shows no thing of the model, an entity `{id: <name>, title: <title>}` and its appearance's `entity` in place of its `id` (below); a relation `{id: <from>-to-<to>, from, to}` at the end of `model/relations`, made when the model has no relation from the one to the other that the view does not draw yet; then `{relation: ..., connector: elbow}` at the end of the view, with `to-side` when a side pulls the end, and a `reveal` of it at the end of the scene on screen. One entry of the history, origin `canvas`; the connector is selected and the code shows it. "Connected <title> to <title>.", or "Connected <title> to <title> at the middle of its left side." |
| The release over no box | [A connected copy](#the-connected-copy), where the dashed box is |
| The release on the box it comes from, or within 24 pixels of it | Nothing |
| **A**, one such box selected | The list "Connect <title> to", over the canvas, with the other boxes of the view that show a thing of the model, the first focused; the box shows its ports. The arrows move, Enter connects as a drop does, Escape closes the list, and the focus comes back to the canvas |

| Item | What it is |
|---|---|
| A port | A circle of `PORT_PIXELS` (16) pixels on screen, filled with `color.selection` and ringed with the color of the canvas, `PORT_OFFSET_PIXELS` (14) pixels outside the middle of a side, or `PORT_OFFSET_HANDLED_PIXELS` (28) on a box that shows its handles, holding an arrow of the color of the canvas that points away from the box (`portArrow`); the cursor is a crosshair. A click on it, with no drag, adds [a connected copy](#the-connected-copy) on its side |
| A point of a side | A circle of `SIDE_POINT_PIXELS` (8) pixels on screen, filled with the color of the canvas and ringed with `color.selection`; the one that fixes the end, `SIDE_POINT_CHOSEN_PIXELS` (12) pixels and filled with `color.selection` |
| The connector made | An elbow: it leaves and reaches the sides of the two boxes that face each other, is one straight segment when they overlap by `ELBOW_STRAIGHT_OVERLAP` (24) units across, and otherwise turns halfway between them; its end stops `CONNECTOR_END_GAP` (6) units before the outline of the box, a rectangle's, an ellipse's or a diamond's own, so its tip is seen |
| A box with no thing | A drawing of an asset or a box with only an `id` takes the entity of its name, titled as it shows: its `text`, otherwise its name in words, `square-2` as "Square 2". A drawing with no words keeps none, with `text=""`. A document with no `model` gains one. The `reveal` that named the box by its `id` names the entity by the same word. Refused when a thing of the model already has the name: "The model already has a thing named <name>. Give this box another name in the code to connect it." |

A group, a connector and a part of a Mermaid view are not connected, and the studio says
why. The label of a connection is written in the code until text is edited on the canvas.

## The route of a connector

A connector of a canvas view, selected alone, shows the handles of its route in place of
the handles of a resize and a turn (`routeHandles` of `packages/renderer-svg`, the session in
`apps/studio/src/route.ts`, tested by `apps/studio/test/route.test.ts`,
`apps/studio/test/shell.test.tsx` and `packages/renderer-svg/test/renderer.test.ts`). A
connector of a Mermaid view, whose route comes from its file, shows none.

| Handle | Where | How it is drawn | Title |
|---|---|---|---|
| An end | The first and the last point of the line drawn, `data-end="from"` or `"to"` | A circle of `ROUTE_HANDLE_PIXELS` (10) pixels filled with the color of the canvas and ringed with `color.selection` | "Start", "End" |
| A bend | Each point of `via`, `data-bend="<index>"` | The same circle, filled with `color.selection` | "Bend <n>" |
| An insert | Halfway along the line drawn between each two of the ends and bends, `data-insert="<index>"` | A circle of `INSERT_HANDLE_PIXELS` (8) pixels at `INSERT_HANDLE_OPACITY` (0.6), the cursor `copy` | "Add a bend" |

Each handle takes the pointer in a circle of `HANDLE_TARGET_PIXELS` (24) pixels around its
dot, and keeps its size on screen at every zoom.

| Gesture | What happens | The edit |
|---|---|---|
| A drag of an insert | A bend added at the pointer, between the two points it stood between | `set <path>/via` to the bends in order, `[[x, y], ...]` |
| A drag of a bend | The bend moved to the pointer | The same |
| A double click on a bend | The bend removed | `set <path>/via`, or `remove` when none is left |
| A drag of an end onto a box that can be connected, or within `MAGNET_PIXELS` (24) pixels of its outline, other than the box at the other end | The connector joined to that box: within `SIDE_SNAP_PIXELS` (20) pixels of the middle of one of its sides, fixed to that side; otherwise free | The promotions of [the connection](#the-connection) for a box with no thing; `set model/relations/<id>/from` or `to` when the box changed; `set <path>/from-side` or `to-side`, or `remove` when the end is free |

A bend is rounded to a whole unit, and snapped level with the point before or after it, or
under it, when within `BEND_SNAP_PIXELS` (8) pixels across or up and down, so an elbow
through it runs straight. During the drag the plan of the document as it would be is drawn
at every frame, through `routedPlan`; the box that pulls an end shows its outline and the
points of its sides, as [the connection](#the-connection) does, and an end over no box follows the pointer with the dashed
line of a connection. At the release the operations go in one transaction with `keepValid`,
one entry of the history, origin `canvas`, and the route drawn stays until the edit lands.

| Said | When |
|---|---|
| "Added a bend to <label>." | An insert dragged |
| "Moved bend <n> of <label>." | A bend dragged |
| "Removed bend <n> of <label>." | A bend clicked twice |
| "Connected the start of <label> to <title> at the middle of its right side." | An end dropped near the middle of a side of another box; "the end" for the end, and the side named |
| "Connected the end of <label> to <title>." | An end dropped further inside another box |
| "Fixed the end of <label> to the middle of the bottom side of <title>." | An end dropped near the middle of a side of the box it is already on |
| "The end of <label> takes the side its route chooses." | An end dropped further inside the box it is already on, after it was fixed |
| "An end of a connector stays on a box. Drop it on a box to connect it there." | An end dropped on no box; nothing changes |
| "A connector does not join a box to itself. Drop the end on another box." | An end dropped on the box at its other end; nothing changes |
| "Only a connector has a route to change." | A route asked of what is not a connector |

The label is the relation's `label`, or its name in words.

## The connected copy

A click on a port of a box, with no drag, a connector dropped on no box, Ctrl or Cmd with an
arrow, **Add a connected box** of the pad, or of the menu of the right button, adds a copy of
the box beside it, connected from it
(`apps/studio/src/pad.ts`, tested by `apps/studio/test/pad.test.ts` and
`apps/studio/test/shell.test.tsx`; [the brief of 2026-12-13](../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md), wave 2).
The pad and the menu put it to the right; a port or an arrow puts it on its own side, and a
drop where it lands.

| Part | What it is |
|---|---|
| The copy | The appearance as written, as **Duplicate** copies it, with a new entity `<name>-2`, or the first free name after it, holding the title of the box; its `at` is the place below |
| The place | `CONNECTED_GAP` (120) units beyond the box on that side. A place that overlaps a box of the view is passed for the next one on the same line, a step of the box's size and the gap further, up to 12 steps, until the line leaves the view. Then the lanes beside the line, one, two and three steps of the box's size and the gap to either side, the nearest first, the same way. Then the free place of the 20-unit grid nearest to the first place, with half the gap clear around it. When the view has no free place, the first place, moved inside the view. The place never lies outside the view's `size` |
| The place of a drop | Its middle at the pointer and its corner on the grid of `GRID` (20) units, or level with the box it comes from, across or down, within `COPY_LEVEL_PIXELS` (12) pixels of it; moved inside the view. A box under it is not avoided |
| The connection | A relation `{id: <from>-to-<copy>, from, to}`, or the first free name after it, and `{relation: ..., connector: elbow}` at the end of the view |
| A box with no thing | It takes the entity of its name, as [a connection](#the-connection) gives one, and its copy one of its own |
| In a scene | `reveal: [<copy>, <relation>]` at the end of the scene on screen |
| The edit | One transaction with `keepValid`, one entry of the history, origin `canvas`; the copy is selected and the code shows it. "Added <copy> to the right of <title>, connected.", or above, below, to the left of |

A connector, a group and a part of a Mermaid view are refused as a connection refuses them;
a box that the layout places, with no `at` and `size` written, is refused with "The layout
places this box, so a copy has no place beside it. Write its at and its size first."

## The pad

One box selected shows the pad, a column of buttons `PAD_REACH_PIXELS` (52) pixels right of
its right side, level with its top: past the outline (4), the handles and the port (28 and
half of 16), and a gap of `PAD_GAP_PIXELS` (12) (`apps/studio/src/context-pad.tsx`).
It is a toolbar named "Make from <words of the box>", and it gives way while a drag moves,
resizes, turns or selects by area, while the field of text is open, while the list of **A**
or the menu of the right button is open, and while a tool other than Selection is chosen. A
connector, a group without a place of its own and a part of a Mermaid view show no pad.

| Button | Shown for | What it does |
|---|---|---|
| **Add a connected box** | A box that can be connected | [The connected copy](#the-connected-copy), to the right |
| **Connect to…** (A) | A box that can be connected | Opens the list "Connect <title> to", as **A** does |
| **Change the shape** | A `rectangle`, a `diamond`, an `ellipse`, or a box drawn by an asset | A popover with Rectangle, Diamond and Ellipse; a choice writes `shape` in one transaction, and on a drawing removes `asset` and keeps its size, so the box takes the shape back ([design 12](../architecture/designs/12-a-library-and-a-replaced-shape.md)). "Shape: <shape>." |
| **Add a lane** | A container | [Adds a lane](#the-containers) under it |
| **Replace with an asset…** | A box or a drawing, not a text, a line, a group or a container | Opens the asset drawer to [replace the box](#replace-a-box) |
| **Delete** (Delete) | Every box | Deletes the box as [the delete](#the-delete) does |

## The menu of the right button

The right button on the canvas opens a menu at the pointer (`ContextMenu` of
[the design system](design-system.md)); its commands are listed by `nodeMenu` and
`CANVAS_MENU`. On a box or a connector that is not selected, it selects it first; on one that
is, it acts on the whole selection. A line parts the groups, and a command that does not
apply is disabled. **Escape**, a click outside or a command closes it, and the focus goes back
to the canvas. The browser's own menu does not open over the canvas.

| On | Commands |
|---|---|
| A box or a connector | Cut, Copy, Duplicate, Delete, [Add to library](#the-library) (the first three and the last disabled on a connector); Edit the words (one thing), Connect to… and Add a connected box (one box that can be connected), Add a lane (one container), [Replace with an asset…](#replace-a-box) (one box); Bring to front, Send to back; Group (two things or more), Ungroup (one group); Lock; [Export image…](#export-image) |
| A locked thing | Unlock |
| The empty canvas | Paste; Select all; Add a box here and Add a text here, their middle at the pointer; Show the whole scene; Unlock all, while anything of the view is locked; Export image…; Hide the panels; View only |
| Anywhere, while [only viewing](#the-modes) | Show the whole scene; Export image…; Hide the panels; Edit again. It selects nothing |

### The style of a connector

A connector selected shows its rows in [the style panel](#the-style-panel), and in
[the inspector](#the-inspector) the part `connector`, whose keys are, in this order, the
basic ones first: **Route** (`connector`), **Line** (`line`), **End** (`head`), **Start**
(`tail`) and **Stroke** (`stroke`), then **Relation**, **Stroke width**, **Bends** (`via`),
**Start side** (`from-side`) and **End side** (`to-side`) under Advanced, which a box does not
show. It has no place, size or shape, which come from its boxes; the handles of
[its route](#the-route-of-a-connector) write the last three.

| Key | Values | When absent |
|---|---|---|
| `connector` | `straight`, `elbow`, `curved` | `straight` |
| `line` | `solid`, `dashed`, `dotted` | `solid` |
| `head` | `arrow`, `open`, `triangle`, `triangle-outline`, `bar`, `circle`, `circle-outline`, `diamond`, `diamond-outline`, `crowfoot-one`, `crowfoot-many`, `crowfoot-one-or-many`, `cross`, `none` | `arrow` |
| `tail` | the same | `none` |
| `via` | Bends, `x,y` separated by spaces, one or more; the help under the field says so | None: the route goes from box to box |
| `from-side`, `to-side` | `top`, `right`, `bottom`, `left` | The side the route chooses |

A choice of the inspector writes the key, "(not set)" removes it, and the status line says
"Changed <label> of <name> to <value>." The renderer draws `dashed` as dashes of 10 and 6
units and `dotted` as dots 9 units apart with round caps (`DOTS`), `curved` as the elbow's
turns rounded into one curve of `CURVE_PIECES` (24) pieces a turn, and `tail` with the same
tip as `head`, turned to point out of the start, both in the color of the line.

## The alignment

While the canvas has the focus, **Alt** (Option on a Mac) with a letter lines up the boxes
selected on the box around them, and with **Shift** too spaces them evenly
(`apps/studio/src/align.ts`, tested by `apps/studio/test/align.test.ts` and
`apps/studio/test/shell.test.tsx`). The keys are read from the physical key, so Option,
which changes the character a Mac types, still works, and nothing is typed.

| Keys | What lines up | Said |
|---|---|---|
| Alt A | The left edges, on the leftmost | "Aligned the left edges of <titles>." |
| Alt H | The centers across, on the middle of the box around them | "Aligned the centers of <titles> across." |
| Alt D | The right edges, on the rightmost | "Aligned the right edges of <titles>." |
| Alt W | The tops, on the highest | "Aligned the tops of <titles>." |
| Alt V | The middles down, on the middle of the box around them | "Aligned the middles of <titles> down." |
| Alt S | The bottoms, on the lowest | "Aligned the bottoms of <titles>." |
| Alt Shift H | Three boxes or more across: the first and the last, in the order of their centers, stay; the others move so that the gaps between neighbors are equal | "Spaced <titles> evenly across." |
| Alt Shift V | The same, down | "Spaced <titles> evenly down." |

An arrangement is a move of each box it shifts, written as a drag writes it: one
transaction of `set .../at`, rounded to whole units, one entry of the history, origin
`canvas`. A group moves its members, and a member selected with its group moves once.
Connectors selected are left out. Fewer than two boxes to align, or three to distribute, is
refused: "Select two boxes or more to align them.", "Select three boxes or more to space
them evenly." When every box already stands where it would go, nothing changes and the
status line adds ": they already are."

## The zoom and the pan

How the canvas looks at the scene is the studio's own: it is never written to the document
or to the history, and another view of the document opens at its whole scene
(`apps/studio/src/viewport.ts`, tested by `apps/studio/test/viewport.test.ts` and
`apps/studio/test/shell.test.tsx`). The zoom is a part of the camera of the scene: 100% shows
the whole of it, as the player does, and it goes from `ZOOM_MIN` (25%) to `ZOOM_MAX` (1600%).

| Made by | What happens | Said |
|---|---|---|
| Plus (or `=`), minus | The zoom by `ZOOM_STEP` (2), or by a half, on the middle of the canvas | "Zoom 200%." |
| Shift 1 | The whole scene, 100% | "Zoom 100%, the whole scene." |
| Shift 2 | What is selected, whole, centered, with `ZOOM_MARGIN` (a tenth of its size) of room on each side | "Zoom 400%, on what is selected."; with nothing selected, "Select a box to zoom to it." |
| The wheel, or two fingers on a trackpad | Pan by the distance scrolled; Shift turns a vertical wheel into a pan across | Nothing |
| The wheel with Ctrl or Cmd, or a pinch | Zoom under the pointer: the point of the scene under it stays there | Nothing |
| Space held, then a drag; or a drag with the middle button | Pan, the hand cursor showing; nothing is selected or moved | Nothing |

The corner at the lower left of the canvas shows while a scene is on screen
(`apps/studio/src/corner.tsx`, tested by `apps/studio/test/shell.test.tsx`). Its two groups
take the pointer; the canvas under them does not.

| Button | Its tip | What it does | Greyed when |
|---|---|---|---|
| **Zoom out** | "Zoom out", minus | As minus | The zoom is at `ZOOM_MIN` |
| The zoom, "400%" | "Zoom to the whole scene", Shift 1 | As Shift 1; its name says the zoom and the action | Never |
| **Zoom in** | "Zoom in", plus | As plus | The zoom is at `ZOOM_MAX` |
| **Undo** | "Undo", Ctrl Z | As Ctrl Z | The history has nothing to undo |
| **Redo** | "Redo", Ctrl Shift Z | As Ctrl Shift Z | The history has nothing to redo |

While the view is zoomed or moved, the minimap stands at the lower right of the canvas,
`MINIMAP_PIXELS` (200) wide, as tall as the scene's shape asks. It draws the canvas of the
scene, each box as a rectangle and each connector as a line through its points, in the
colors of the border and the canvas, and the view in sight as a frame in the color of the
focus, clipped to the scene. A press puts the middle of the view at the point pressed, and a
drag keeps doing so until the release; nothing is written. It is hidden from assistive
technology, since the zoom buttons, Shift 1 and the arrows do the same, and it is gone at the
whole scene.

Every tool follows the zoom: a drag moves by the units under the pointer, the snap keeps its
6 pixels, the handles and the ports keep their size on screen, and the field of text stands
over its box. Space does not scroll the page while the canvas has the focus.

## Find on the canvas

Ctrl F, or Cmd F on a Mac, opens the panel "Find on the canvas" over the top right of the
canvas, with the focus in its field, when the focus is anywhere but the code; in the code the
browser's own key stays (`apps/studio/src/find.ts` and `apps/studio/src/find-panel.tsx`,
tested by `apps/studio/test/find.test.ts` and `apps/studio/test/shell.test.tsx`).

| Part | What it is |
|---|---|
| What it searches | The boxes and connectors of the scene on screen, at the moment shown, by their words (the labels the canvas draws) and their key, with capitals and accents folded; not the canvas behind them, nothing the moment does not show (opacity 0), and not the ghost of a move |
| The order | Reading order: a thing whose top is within 40 units of another's is on its row, and rows go down, each left to right |
| The count | "3 found" before Enter; "1 of 3" once a thing is chosen; "Nothing on this scene holds these words." when nothing does; read aloud as it changes |
| The list | The first `FIND_LISTED` (8) things, each a button with the words found marked; the thing shown has `aria-current` |
| Enter, Shift Enter, **Next**, **Previous** | Go to the next thing or the one before, wrapping |
| Going to a thing | Selects it, brings it into sight at the same zoom if it is out of sight, and says "1 of 3: Sender." |
| Escape, **Close** | Closes the panel and gives the focus back to the canvas |

## The command palette

Ctrl K, or Cmd K on a Mac, anywhere in the studio, or **Search** in the top bar, opens the
command palette, a combobox in a dialog (design 10, decision 13;
`apps/studio/src/commands.ts`, the `CommandPalette` of [the design system](design-system.md);
tested by `apps/studio/test/commands.test.ts` and `apps/studio/test/shell.test.tsx`). The
field says "Search or run a command"; under it the count, "4 commands", and the list, each
row with the command, its group and its keys.

| Part | What it does |
|---|---|
| The groups | Edit, Arrange, Tools, View, Go to and Help |
| The commands | Undo, Redo, Save now; Copy, Cut, Paste, Duplicate, Delete, Select all, Add to library, Replace with an asset…; Group, Ungroup, the four layers; Use the tool for each tool; Zoom in, Zoom out, Zoom to the whole scene, Zoom to what is selected, Find on the canvas; Show or Hide the code, the inspector and the storyboard; Export image…, Hide or Show the panels, View only or Edit again; the light, dark and system theme; Go to the scene for each other scene of the story; Play the story, Go to all documents, Show the keys |
| Finding | With no words, every command that applies. With words, accents and capitals folded: a command whose name starts with them first, then one whose every word starts a word of its name, then one that holds them among the other words it goes by or its group |
| The order | Within a rank, the `RECENT_COUNT` (5) commands run last come first, the latest first, then the order of the list |
| A command that cannot apply | Hidden, unless its whole name is typed; then greyed, saying why, as "Select two things or more to group them." or "Nothing to undo yet." |
| Enter, a click | Closes the palette and runs the command; the focus goes where the command puts it, or back to where it was |
| Escape, a press outside | Closes the palette with nothing run |

## Export image

A dialog that makes a picture of the canvas
([design 13](../architecture/designs/13-out-of-the-studio.md), decision 1;
`apps/studio/src/export-dialog.tsx` and `apps/studio/src/exporting.ts`, tested by
`apps/studio/test/exporting.test.ts` and `apps/studio/test/shell.test.tsx`). Ctrl Shift E, the
main menu, the menus of the right button and the palette open it, in either mode too.

| Part | What it does |
|---|---|
| The picture | What the file will show, drawn by `exportSvg` of [the renderer](player.md), as **Export frame** of the player draws it, in the theme on screen |
| **Shows** | **Selection**, the first choice, or **Scene**. With nothing selected, no choice: "Shows the whole scene: nothing is selected." |
| **Background** | **Canvas**, the first choice, or **None**: the SVG has no rectangle behind its things, and the PNG is transparent there |
| **Scale of the PNG** | `EXPORT_SCALES`: **1×**, **2×**, the first choice, or **3×**, the pixels for one unit of the scene. Below it, the size: "PNG of 864 by 524 pixels." |
| **Save PNG**, **Save SVG** | Gives the file to the browser: "Made `<name>`. Your browser saves it." |
| **Copy PNG** | Writes the PNG to the clipboard: "Copied the PNG. Paste it where you want it." Offered only where the browser lets a page write a picture there |
| **Close**, Escape, a press outside | Closes the dialog; the focus goes back to where it was |

| Rule | What it says |
|---|---|
| A picture of a selection | Holds the things selected, what the groups and containers among them hold, and each connector whose two ends are both held |
| Left out | What the moment has not revealed, what it has faded to nothing, and what the eye of [the layers](#the-layers) hides |
| The region | The boxes with their turn, the points of the lines, and the words outside a drawing, with `EXPORT_PADDING` (16 units) on each side, in whole units |
| The name | The title, the scene, `selection` for one, and the scale of a PNG other than 2×, in lowercase words joined by `-`: `osi-model-transport-selection-3x.png`. The title and the scene are each cut at 60 characters, after a whole word |
| For a person who cannot see it | The SVG has the title "`<document>`: `<scene>`" and the description "Shown: 5 Session, 4 Transport." |

| It says | When |
|---|---|
| "Nothing of the scene is shown at this moment." | The moment reveals nothing yet; the buttons that make a file are greyed |
| "`<name>` was not made. The PNG would be `<w>` by `<h>` pixels, more than a browser draws on one canvas. Export it as SVG, or at a smaller scale." | The PNG would pass `MAX_PNG_PIXELS`, 16,777,216 pixels |
| "The PNG was not made. `<reason>`" | The browser refuses the clipboard |

## The modes

Two modes change what surrounds the canvas, and may hold at once (design 13, decisions 2 and 3;
`apps/studio/src/modes.ts`, tested by `apps/studio/test/exporting.test.ts` and
`apps/studio/test/shell.test.tsx`). The main menu, the menus of the right button, the palette
and a key turn each on and off, and a button at the bottom of the canvas turns it off.

| Mode | Key | Goes | Stays |
|---|---|---|---|
| Without panels | Alt Z | The top bar, the code, the inspector, the storyboard, Layers, the style panel, the first steps | The tools, the asset drawer, the pad, the main menu, the corner, the minimap, and every edit |
| Only viewing | Alt R | The tools, the panels and their buttons in the top bar, the drawer, the pad, the proposals, the selection, undo and redo, and the commands of Edit, Arrange and Tools in the palette | The top bar with the save state, the problems, Search and Play; the main menu, the zoom, Find, Export image |

| While only viewing | What happens |
|---|---|
| A drag, with any button but the right one | Moves the view |
| The arrows | Move the view by `VIEW_STEP`, a tenth of what is in sight |
| Tab, Shift Tab | Go to the next control, as in any page; nothing of the canvas is selected |
| Delete, Enter, a double click, the letters of the tools, Ctrl Z, Shift 2, Ctrl with an arrow | Nothing |
| The pointer over a box, also when the mode turns on | No port is drawn |
| A document changed on disk | Read and drawn, as while editing |

| It says | When |
|---|---|
| "The panels are hidden. Alt Z shows them.", "The panels are shown." | The mode without panels turns on, off |
| "View only: the canvas moves and zooms, and nothing edits. Alt R edits again.", "Editing again." | The mode to only view turns on, off |

When a mode hides what has the focus, the canvas takes it. A panel comes back as it was. A
mode is not kept: the studio opens editing, with its panels.

## The dialog of the keys

**?** on the canvas, **Keys** in the main menu, or Show the keys in the palette opens the
dialog **Keys** (`apps/studio/src/shortcuts.ts` and `apps/studio/src/shortcuts-dialog.tsx`,
tested by `apps/studio/test/shell.test.tsx`). It lists the keys of the canvas in four groups,
Tools, Edit, Arrange and View, each row with what it does and its keys as the computer writes
them: Ctrl on Windows and Linux, the command sign on a Mac. The list is built from the same
tables the canvas reads, so a key added to a tool is listed. It shows a column for each
group where the window has the room, and scrolls in a smaller one. **Close** or Escape closes it.

## The text

**Enter**, with one thing selected and the canvas focused, or a **double click** on a box,
puts an HTML field over it, at the size its label is drawn and aligned as its words are, on
their line when they stand at the top or the bottom, focused with its words selected. The
field has no border and no background, and the renderer leaves out the words of that box
(`setHiddenWords`) while it is open, so only the words typed and the caret show; the field of
a box of shape `text` widens as the words grow, keeping its side or its middle
(`apps/studio/src/text.ts`, tested by `apps/studio/test/text.test.ts` and
`apps/studio/test/shell.test.tsx`; [design 10, decision 18](../architecture/designs/10-the-studio.md)).
The edit changes the value that produced the words:

| What the box shows | What the edit sets | Empty words |
|---|---|---|
| A `text` its appearance writes | That `text` | Remove it, when the box shows an entity, which then shows its title; otherwise refused |
| The title of its entity, no `text` written | The entity's `title`, which every view that shows it by its name then says | Refused: "A thing of the model keeps a title." |
| Nothing: a drawing or a box with only an `id`, and no `text` | A new `text` of its appearance. "Wrote <words> on <title>." | Nothing changes |
| A connector | The `label` of its relation | Remove it |

| Keys in the field | What they do |
|---|---|
| Enter | Ends the edit: one transaction with `keepValid`, one entry of the history, origin `canvas`, unless an input method is composing, when Enter takes its candidate and edits nothing |
| Escape | Leaves the words as they were |
| Leaving the field | Ends the edit as Enter does |
| Ctrl Z, the other keys | The field's own: they never reach the canvas or the document |

The field's name is "Text of <title>", and its description says what the edit changes. The
words are trimmed, and escaped or quoted when the spelling of the document needs it. The status line says "Changed the text of
<title> to <words>.", "Renamed <title> to <words> in every view." or "Labeled <title>
<words>." A group, a box whose words come from the states of a component, a text written as
an expression and a part of a Mermaid view are refused, with the reason.

A box of shape `text` grows to hold the words kept, in the same transaction: its `size`
becomes `textWidth(words, height)` of the renderer wide, which draws them at six tenths of
its height, and its `at` moves left by half of what it gains, so it keeps its middle
(`grownText` in `apps/studio/src/text.ts`). Words that fit change neither; a text never
shrinks.

### Where the words stand

**Text align** (`text-align`) and **Text position** (`vertical-align`), basic keys of a box
under **Text**, place its words (`wordsAt` in `packages/renderer-svg/src/index.ts`, tested by
`packages/renderer-svg/test/renderer.test.ts`):

| Value | Where the words stand |
|---|---|
| `center`, `middle`, or not written | The middle of the box |
| `left`, `right` | Against that side, `max(TEXT_INSET, size / 2)` from it, `TEXT_INSET` being 8 units; anchored at their start or their end |
| `top`, `bottom` | Their middle `inset + size / 2` from that side |
| A drawing of an asset | Under it by default; `top` over it, `middle` on it; `left` and `right` against its sides with no inset |

The PDF export draws them where the SVG does.

## The inspector

The region `#studio-inspector`, named "Inspector", sits right of the canvas, with a divider
named "Resize the inspector" between them (`apps/studio/src/inspector.ts`,
`apps/studio/src/inspector-panel.tsx`, tested by `apps/studio/test/inspector.test.ts` and
`apps/studio/test/shell.test.tsx`). It shows what the compiler's
[`describe`](compiler.md#compilerdescribe) gives for what is selected, after every change of
the document or of the selection.

| Selected | Title, then the parts |
|---|---|
| Nothing | The scene on the canvas, then **This scene**: its keys, such as `title` and `view`; then **The view stack**: the keys of the view the scene shows, such as its `appearances` |
| One box, group or connector | Its name and "A box of the view stack", then **In this view**: the keys of its appearance, a connector's [style](#the-style-of-a-connector) first; then **Transport, in every view**: the keys of the entity or the relation it shows. Above the parts, **Delete**, and **Ungroup** for a group |
| Several boxes | "<n> things are selected", **Group** and **Delete** |
| An entity or a relation, from the cursor of the code | Its name, then **In every view** |
| Several things | "3 things are selected. Select one to see its properties." |
| A document that does not compile | "The document does not compile yet, so there are no properties to show. Correct it in the code." |
| A text that does not parse | "The text does not parse. Correct it in the code to change properties here." |

With nothing selected, **In this scene** follows the scene's fields: the actions of the
scene, from the steps of the plan and the `source` each names
([the plan](plan.md#a-step)), as a list box named "The actions of this scene".

| Part of a row | What it says |
|---|---|
| The action | What it does, with the names a viewer reads: "Reveal Application", "Move The message to 560, 270", "Set The message to the state bits", "Zoom out to the whole view", "Change to the view hosts, by morph" |
| The timing | When it starts and how long it lasts: "at 0.5 s · 400 ms" |

The last row, "The end of the scene", is chosen at first. A click, or the arrows, Home and
End, choose a row: the canvas draws the moment after that action and is named "The canvas:
Seven layers, after Reveal Application"; the status line says "The canvas shows the moment
after Reveal Application, at 0.9 seconds."; the code selects the action's text. Choosing a
moment writes nothing. Another scene opens at its end, and a selection hides the section
while the canvas keeps its moment. A `wait` has no row, being time, and a step that no text
wrote has none either.

The action chosen shows its own fields after "In this scene" and its buttons, under its row's
words as a heading, such as **Move The message to 560, 270**: the part
`<source>/<action>` of [`describe`](compiler.md#compilerdescribe), every key basic. They
stand below the list, so that choosing a row never moves the rows under it. With "The end of
the scene" chosen there is no such part.

| Action | Its fields |
|---|---|
| `reveal`, `hide`, `pan` | **Target**, **Duration**, **Easing** |
| `spotlight` | **Target**, **Duration** |
| `move` | **Target**, **To** with **X** and **Y**, **Duration**, **Easing** |
| `fade` | **Target**, **To**, **Duration**, **Easing** |
| `zoom` | **Target**, **Duration**, **Easing** |
| `set-state` | **Target**, **State**, **Duration** |
| `set` | **Signal**, **To**, **Duration**, **Easing** |
| `transition` | **To**, **Effect**, **Duration** |
| `checkpoint` | **Identifier**, which renames it |
| `together`, `then` | **Actions**, a [list of parts](#a-list-of-parts) of their own |

An action written short, `<reveal target="message"/>`, shows its target and empty fields for
the rest; a duration typed there writes `<reveal target="message" duration="300ms"/>`, or
in YAML `reveal: {target: message, duration: 300ms}`. The status line names the action:
"Changed duration of Move The message to 560, 270 to 1.5s."

Under the list, or alone with one box selected, a group named "Add an action" says where a
new action goes, "New actions go after <action>." or "New actions go at the end of the
scene.", and holds one button an action:

| Selected | Button | The item added to `actions` | Offered when |
|---|---|---|---|
| Nothing | Wait 1 second | `wait: 1s` | Always |
| Nothing | Zoom out to the whole view | `zoom: {}` | Always |
| Nothing | Add a choice | A scene `{id: another-way, title: Another way, next: <way on>, actions: [{wait: 1s}]}` written after the scene, and in the scene `choices: [{label: Continue, scene: <way on>}, {label: Another way, scene: another-way}]`, or one more choice when it has some; a written `next` is removed | Always; refused at the end of the story |
| One box | Show it | `reveal: <name>` | The box is not seen at the moment shown |
| One box | Hide it | `hide: <name>` | The box is seen at the moment shown |
| One box | Put it in the spotlight | `spotlight: <name>` | Always |
| One box | Move it | `move: {target: <name>, to: [x, y]}`, where it stands | A drag could move it (see [the move](#the-move)) |
| One box | Change its state | `set-state: {target: <name>, state: <next>}` | Its entity has a component of two states or more; the next state wraps around |
| One box | Zoom to it | `zoom: {target: <name>}` | Always |

`<name>` is the entity of the appearance, or its `id`. The box must be of the view on
screen at that moment, and not a connector. The action is one `add` of origin `inspector`
at `stories/<story>/scenes/<scene>/actions`, at the position after the item that holds the
moment chosen, or at the end; the edit is refused, with "Not added:" and the compiler's
reason, when it would add an error. Once added, the status line says "Added <action>." (for
Move it, followed by "Drag it to where the move takes it."), the moment shown becomes the
new action, except for a wait, and the code selects its text.

Add a choice names its scene `another-way`, then `another-way-2` and on, titled Another way,
Another way 2. The way on is where the main path goes after the scene (see
[the storyboard](#the-storyboard)). Once added it says "Added the choice <title> to <scene>:
it leads to the new scene <title>, which returns to <way on>. Change their words in the
code.", and the scene on screen becomes the new one. At the end of the story it says "<scene>
ends the story, so a choice would have nowhere to come back to. Add a scene after it first."

A scene of a generated layer, whose steps all have a null `source`, shows only "This scene
comes from a generated layer; tell the story in a scene of your own." under "In this scene",
with no button.

Each part shows its [basic keys](glossary.md) first; the others wait under **Advanced**,
folded. Every value is shown and taken in the document's own [spelling](glossary.md): the
text of its attribute in XML, `760, 490`, and its text on its line in YAML, `[760, 490]`
([the XML spelling](xml.md#the-mapping)). An edit sends what was typed as a
[`written` value](compiler.md#an-operation), which the compiler reads by the type of the
field. Each key is a field of the kind its type takes:

| Type of the key | Field | What an edit writes, in XML | In YAML |
|---|---|---|---|
| `text` | A line of text, the words without the quotes of YAML; a field of several lines for `description`, `statement` and `note`, and for any text that holds a line break | `set` with the words, escaped by the compiler: `text="A &amp; B"`; the line breaks of a description kept in its element | Quoted when they need it; a block, `\|` and its lines, shown and taken as written |
| `number`, `length` | A line of text for a number | `set` with the number; anything else is refused: "Stroke width takes a number, such as 4." | The same |
| `point`, `size`, `range` | Two lines under one name, such as **Position** with **X** and **Y**, **Size** with **Width** and **Height** | `at="700, 490"`; a value that is not a number is refused: "Y of position takes a number, such as 120." | `at: [700, 490]` |
| `targets`, a list of names such as `members` or `covers` | A line of text in the monospaced font, with help such as "What it acts on: one name, or several separated by spaces, such as application message." | `target="message application"` | `target: [message, application]`, the help saying "in brackets" |
| `choice`, `boolean` | A [choice](design-system.md) of the words of the schema, with "(not set)" first when the key is optional | `set` with the word; "(not set)" removes the key | The same |
| `identifier` | A line of text in the monospaced font | `rename` everywhere the document names it; an identifier not yet written, such as the `id` of an appearance, is a `set`. Either way the selection, and the scene on screen when it or its story is renamed, follow the new name | The same |
| A list of parts, such as `appearances`, `actions`, `choices` or `entities` | A [list of parts](#a-list-of-parts): a row an item, **Edit as text** and **Show in the code** | Each button one `move`, `add` or `remove` of the item; the text, its element: `<choices>` and one `<choice .../>` a line | The same, its lines: `- {label: Again, scene: one}` |
| One part, such as the `data` of a plugin, or an action of `then` | The key's name, "Written" or "Not written", **Edit as text** and **Show in the code** | `set` with its element, such as `<data status="draft"/>` | `set` with its lines |
| `color` | A line of text in the monospaced font, with help "A color of the theme, such as accent, or a hexadecimal color, such as #1f6feb." | `fill="#1f6feb"` | `fill: "#1f6feb"`, the help saying "a color in quotes" |
| `duration` | A line of text in the monospaced font, with help "A time with its unit, such as 400ms or 1.5s." | `duration="1.5s"` | `duration: 1.5s` |
| Any other type, such as `angle` or a value written as an expression | A line of text in the monospaced font | The text as the attribute holds it, such as `15deg` or `=width + 20, 490` | The text as LCL, such as `15deg` or `[=width + 20, 490]` |

*   **Enter or leaving the field writes it**, as one entry of the history with origin
    `inspector`, and the save follows. In a field of several lines Enter starts a new line,
    and Ctrl Enter, Cmd Enter on a Mac, writes it. **Escape** puts back the value. A field emptied
    removes its key; an empty required key is refused: "Identifier is required here, so it
    cannot be emptied."
*   **An edit that would add an error is refused** and changes nothing, the compiler's
    message under the field, as a delete on the canvas is. The message is the same in both
    spellings, and a value it gives as a hint is written in the document's: "`at` takes a
    point `x, y`, and `1, 2, 3` is not one." in XML, "`at` takes a point `[x, y]`, and this
    is a list." in YAML.
*   **An empty field says what is used instead**, in the muted color: "Transport, the name"
    for the text of a box that shows an entity, "From the theme" for its colors, "hosts, from
    before" for the **View** of a scene that names none, "Not set"
    for the others.
*   **The status line says the edit**: "Changed position of Transport to 700, 490.",
    "Removed text of Transport.", "Not changed: ..." with the compiler's reason.

Two shortcuts stand above the fields of a box when they apply:

| Shortcut | Shown when | What it does | Said |
|---|---|---|---|
| **Use the name everywhere** | The view writes its own `text` for a box whose entity has a different title: "This view says it differently: "4 Transport", where the name is "Transport"." | Removes the view's `text`, so the box says the entity's title | "This view now says the name, Transport." |
| **Return to automatic layout** | A box of a view with `layout` writes its own `at` | Removes its `at`, so the compiler places it | "Web returns to the automatic layout." |

### A list of parts

A key whose value is parts of the document, rather than one value, is a group named by the
key, with the number of its items, "9 items", or "None yet", then one row an item
(`apps/studio/src/inspector-panel.tsx`, `PartsField`). The items come from
[`describe`](compiler.md#compilerdescribe), `items` of the key; a row says the item as
"In this scene" says it when the canvas has a moment for it, such as "Move The message to
560, 270", or else by its part and its name: "Together", "Checkpoint segment-built",
"Appearance transport", "Choice Again".

| Control | What it does | The operation | Said |
|---|---|---|---|
| A row | A button with `aria-expanded`; pressed, it opens the item under it and closes the one open; pressed again, closes it | Nothing | Nothing |
| **Move up**, **Move down** | Move the item before the one above it, or after the one below; Move up is disabled at the first place, Move down at the last | `move` of `<key>/#<n>` to `<key>` at the position | "Moved Move The message to 560, 380 up in actions." |
| **Copy** | Writes the item again after itself, its text as written | `add` of the item's text at the next position | "Copied Checkpoint segment-built after itself in actions." |
| **Remove** | Takes the item out | `remove` of `<key>/#<n>` | "Removed Checkpoint segment-built from actions." |
| The fields of the item | The keys of the item, or of its action, as the other fields; a `together` or a `then` shows its own **Actions** as a list of parts | As the fields | As the fields |
| **Edit as text** | Shows the whole key in a field of several lines, from its first column, with the focus in it: its element in XML, its lines in YAML, with the comments in it, or `<actions>` and an empty line when it is not written | Ctrl Enter, Cmd Enter, or **Apply**: one `set` with what was typed, as a `written` value; **Escape** or **Cancel** leaves it. The focus goes back to Edit as text | "Changed appearances of Seven layers." |
| **Show in the code** | Selects the key's text in the code | Nothing | Nothing |

The item opened stays open in its new place after a move. Each button is one entry of the
history. An edit that would add an error is refused and changes nothing, the compiler's
message under the list, such as "The identifier `segment-built` already names a checkpoint.
Give this checkpoint another identifier." after Copy. A text that does not read as the key
is refused with its line and its column, in the reader's words:

| Typed for `choices` | Refused with |
|---|---|
| `<choices><choice label="Again" scene="one"></choices>` | "Line 1, column 44: `</choices>` does not close `<choice>`, which is open since line 1. Close `<choice>` first." |
| `<actions><reveal target="web"/></actions>` | "`choices` is written as one element `<choices>`, and this text is `<actions>`." |
| `<choices><reveal target="web"/></choices>` | "Line 1, column 11: `<choices>` holds `<choice>` elements, and this is `<reveal>`." |

In XML, the element typed takes the place of the one in the file, indented as it was, and
only that element changes, comments typed in it included; in a document laid out in a form
of its own, the edit rewrites the element that holds the change and no other
([`apply`](compiler.md#an-operation)). An item opened over a document that changed under it
says "This item is not in the document as it is now."

An action written short over several lines, such as `<spotlight` with its `target` on the
next lines, shows its target on one line, `application message`, and a key typed for it
writes the action on one line, `<spotlight target="application message" duration="300ms"/>`.
In YAML, `spotlight:` with `- web` and `- db` under it becomes
`spotlight: {target: [web, db], duration: 300ms}`; with a comment inside it, the edit is
refused: "`stories/main/scenes/one/actions/#2/reveal` is written on several lines with a
comment inside, which one line cannot keep, so `duration` is added to it in the code."

The showroom shows the list in two states of the shell, "A list of parts", with the first
`together` of Down the sender open, and "A list of parts as text", with the appearances of
the view stack as their element.

The inspector is 288 pixels wide at first, from 240 to 400; the divider moves by 8 pixels a
press of an arrow, and **Enter** folds it. Keys typed in a field stay in it, Ctrl Z
included, except F6 and Ctrl S.

## The storyboard

The region `#studio-storyboard`, named "Storyboard", sits under the canvas and the
inspector, with a divider named "Resize the storyboard" above it
(`apps/studio/src/storyboard.ts`, `apps/studio/src/storyboard-panel.tsx`, tested by
`apps/studio/test/storyboard.test.ts` and `apps/studio/test/shell.test.tsx`). It shows the
scenes of the story on screen as a list of cards across, named "Scenes of `<story>`". In a
story with no choice the row is the order the story is written in. Above the cards stand
the story's title, or a choice **Story** when the document has several, and "The arrows
choose a scene; Space picks it up to move it.", or, with lanes, "The arrows choose a scene,
down and up into the lanes of a choice; Space picks a scene of the main row up to move it."
then **Add a scene**, which [adds a scene](#add-a-box-a-text-and-a-scene) after the one on
screen.

With a choice, the storyboard branches (design 10, decision 20): the row is the main path,
from the first scene by the first `next` of each, and at a scene with `choices` by the
choice whose scene every other choice reaches, otherwise the last choice. Each other choice
is a lane, a row of its own starting under the card after the scene that offers it; it
follows the first `next` of its scenes until the main path. A scene that no path reaches
stands at the end of the row.

| Part of a card of a lane | What it says |
|---|---|
| The border | Dashed |
| Above the name, on the first card | The choice's `label`, in the accent color (5.59:1 on the light canvas, 7.63:1 on the dark) |
| Under the details, on the last card | "then: <title>", the scene of the main path the lane returns to |
| Its name for a screen reader | The card's name, then `, after the choice "<label>"` on the first card and `, then <title>` on the last |

| Part of a card | What it says | From |
|---|---|---|
| The number | Its place in the story, from 1 | The order of `scenes` |
| The name | The scene's `title`, or its identifier as words | `title`, `id` |
| The details | "view hosts · 7 steps · 3.5 s", and "2 choices" when it offers choices | The plan's `view`, the number of `steps` (a `wait` is time, not a step), `durationMs`, `choices` |
| The mark | "! 1" in the color of danger for errors, "▲ 2" in the color of warning for warnings only | The diagnostics whose path is the scene's or inside it |
| Its name for a screen reader | "Scene 4 of 6, Across the cable, view hosts · 7 steps · 3.5 s, 1 error" | All of the above |

The card chosen is outlined in the accent color, and its scene is the one the canvas, the
top bar and the inspector show. Choosing a scene lets go of the selection.

| Action | What it does | Said |
|---|---|---|
| A click on a card, or the arrows, Home and End | Chooses that scene; the arrows left and right, Home and End stay in the row or the lane | Nothing; the top bar and the canvas's name say the scene |
| The arrow down, the arrow up | From a scene that offers a choice, to the first card of its first lane; from a lane, to the next lane of the same choice, or back to the lane before and to the scene that offers it | Nothing |
| Space on a card of a lane | Nothing moves | "<title> follows a choice, so it stays in its lane. Change where the choice leads in the code." |
| Space on a card | Picks it up: it is dashed and raised | "Picked up What TCP/IP implements, scene 6 of 6. The arrows move it, Space puts it down, Escape cancels." |
| The arrows, Home, End, with a card held | Move it among the others; nothing is written | "What TCP/IP implements, now scene 4 of 6." |
| Space or Enter, with a card held | Puts it down: one `move` of `stories/<story>/scenes/<scene>`, to the place in the order written before the card of the row it lands on (after the last when it lands at the end), as one entry of the history with origin `storyboard`, refused with the compiler's reason when the document would break | "Moved What TCP/IP implements to scene 4 of 6.", or "Not moved: ..." |
| Escape, with a card held | Puts it back; nothing is written | "What TCP/IP implements stays where it was." |

With no story, the storyboard says "This document has no story yet. Add one in the code to
see its scenes here." It is 136 pixels high at first, from 112 to 320; the divider moves by 8
pixels a press of an arrow, and **Enter** folds it.

## Add a box, a text and a scene

The commands a blank canvas needs first (`apps/studio/src/adding.ts`, tested by
`apps/studio/test/adding.test.ts` and `apps/studio/test/shell.test.tsx`; design 10, build
step 11). Each is one transaction of the editor's core, so one step of undo.

| Command | Where | What it writes | What it says |
|---|---|---|---|
| Add a box | The tools **Rectangle**, **Diamond** and **Ellipse**: a press on the canvas, or Enter | An entity `box`, or `box-2`, `box-3` when the name is taken, with the title Box, Box 2; its appearance in the view on screen, `<appearance entity="box" shape="rectangle" at="x, y" size="320, 200"/>` in XML and `{entity: box, shape: rectangle, at: [x, y], size: [320, 200]}` in YAML, with the shape of the tool, `diamond` or `ellipse` for the other two, which writes no `text` so that it says the title of its thing, its middle at the press, or for Enter at the free place nearest the middle of the view, as a press in [the asset drawer](#the-asset-drawer) places a drawing; and `<reveal target="box"/>`, `reveal: box` in YAML, at the end of the scene on screen. The box is then selected | "Added Box at 800, 440. Press Enter to write its words, or A to connect it." |
| Add a text | The tool **Text**: a press on the canvas, or Enter; a double click on the empty canvas | An appearance `text`, or `text-2`, with no entity: `<appearance id="text" shape="text" at="x, y" size="320, 80" text="Text"/>`, `{id: text, shape: text, at: [x, y], size: [320, 80], text: Text}` in YAML, its middle at the press or at the free place nearest the middle, and `<reveal target="text"/>` at the end of the scene on screen. It is selected and [its field](#the-text) opens, "Text" selected so that typing replaces it | "Added a text at 800, 260. Type its words, then press Enter." |
| Add a line | The tool **Line** (`apps/studio/src/drawn.ts`, tested by `apps/studio/test/drawn.test.ts`) | An appearance `line`, or `line-2`, with no entity, from the press to the release in whole scene units: `{id: line, shape: line, from: [200, 200], to: [600, 200]}`, and its reveal at the end of the scene on screen. It is selected | "Added a line from 200, 200 to 600, 200." |
| Add a line drawn by hand | The tool **Draw** | An appearance `sketch`, or `sketch-2`, with no entity: `{id: sketch, shape: line, at: [x, y], points: [[0, 40], [40, 80], [120, 0]]}`, its `at` the top left corner of the box around the points and each point a whole number of units from it, as `points="0,40 40,80 120,0"` in XML; and its reveal. It is selected | "Added a line drawn by hand, of 3 points." |
| **Add a scene** | The storyboard's head | A scene right after the one on screen, `scene-2` titled Scene 2 for the second place, in the view on screen at the end of that scene, with no action yet, in block style. It starts where the scene before ends. When the scene on screen writes `next`, the new scene takes it over and the scene on screen leads to the new one. The canvas and the storyboard then show it | "Added Scene 2 after First scene. It starts where First scene ends; add a box, or move one, to show something new." |

| Refusal | Why |
|---|---|
| "There is no view on screen to add a box to. Add a scene that shows a canvas view first.", "... to add a text to. ...", "There is no view on screen to draw on. ..." | No scene is on screen |
| "A view of kind mermaid draws its parts from its source. Add the box in a canvas view." | The view on screen draws its boxes from a file |
| "`<scene>` ends in a choice, so its choices say where it leads. Choose a scene of one of its ways, then add a scene after it." | **Add a scene** with a scene that offers a choice on screen |

An empty `[]`, such as the `actions: []` of the blank template, becomes a block list when
the first item is added, as [the compiler's `add`](compiler.md#an-operation) writes it.

## The first steps

A checklist over the top right of the canvas, offered to a document whose views showed
nothing when the studio first opened it, such as a story started from the blank template
(`apps/studio/src/first-steps.ts`, `apps/studio/src/first-steps-panel.tsx`, tested by
`apps/studio/test/first-steps.test.ts` and `apps/studio/test/shell.test.tsx`; design 10,
decision 22). Each step is ticked from the plan, never from what was pressed, so a step done
in the code is ticked too, and an undo unticks it. The list is hidden while the document has
an error, and while no scene is on screen.

| Step | Ticked when | How, shown under the next step not done |
|---|---|---|
| Add your first thing | A canvas view shows an entity | "Choose Box in the tools over the canvas, or press R, and click where it goes. Enter names it." |
| Connect it to another | A view draws a relation | "Add a second box, select the first, press A and choose the second." |
| Make it appear in a scene | A scene after the first scene of its story reveals something | "Press Add a scene in the storyboard, then add a box: it arrives in the new scene." |

| Part | What it shows or does |
|---|---|
| The head | "First steps" and the count, such as "1 of 3 done", said politely when it changes |
| A step | A check mark when done, a circle otherwise; a screen reader hears "Done:" or "To do:" before it |
| **Fold** | While a step is left: folds the list to one button, **First steps, 1 of 3 done**, which opens it again |
| When all three are done | "Your story has a thing, a connection and a scene of its own. Press Play to watch it." and **Close**, which puts the list away for good |

## The asset drawer

The panel `#studio-drawer`, named "Assets", stands over the left of the canvas while
**Assets** is pressed, 300 pixels wide (the token `size.drawer`), and scrolls on its own
(`apps/studio/src/asset-drawer.tsx`, `apps/studio/src/drawer.ts`, tested by
`apps/studio/test/drawer.test.ts` and `apps/studio/test/shell.test.tsx`; design 10, build
step 10). It reads the catalog of the sets from the compiler's `assetCatalog` once for the
session, as soon as the pointer or the focus reaches **Assets**, so the drawer is often ready
when it opens; it asks `assetDrawings` for the drawings of the tiles on screen, and
`assetImports` after each change of the document while it is open, to know which sets the
document imports. A tile whose drawing has not come yet shows its frame empty
([the note](../verification/2026-12-14-the-asset-drawer-without-its-megabytes.md)).

| Part | What it shows or does |
|---|---|
| **Assets** and **Close the assets** | The title, and a button that closes the drawer; "Replace <words of the box>" while it is open to [replace a box](#replace-a-box) |
| **Search** | Keeps the drawings that have a word of their title, identifier, tags or set beginning with each word typed, case aside; a screen reader hears how many match |
| The hint | "Press a drawing to place it in the middle of the view, or drag it onto the canvas." Every drawing names it as its description. Open to replace a box: "Press a drawing to draw <words> with it. Its name, its words and its connections stay." |
| **Your library** | First, above the sets, except while the drawer replaces a box: [the author's library](#the-library) |
| A set | Its name and version, then its drawings in the order of its manifest. A set of more than 200 drawings shows its first 60 until a word is typed, then "And <n> more. Type a name to find one." |
| A drawing | A button with the drawing in the text color and its title under it, or for a badge only the product's name on its color, in white or black, at the drawer's size, outlined where the drawer's surface would hide it, the badges of a set wrapping as words do; pointed at, it shows the name a document writes, such as `infrastructure.server`, and its license, with ", a badge" for a badge. Pressed, or Enter, it places the drawing; dragged, it carries `application/x-lonely-chart-asset`, which only the canvas takes |
| "Reading the asset sets…" | Until the catalog comes. The first time, the worker fetches the sets the document does not import and gives them to the compiler, about 200 ms in Chrome on the same computer when the pointer rested on **Assets** first; after that the drawer opens in under 10 ms |
| "The set … did not arrive. Reload the page, and if this stays, start lonely-chart serve again." | Above the sets, when the bundle of a set did not reach the compiler, such as when `serve` stopped; that set shows no drawing |
| "No asset matches “…”. Try a shorter word." | When nothing is found |

A placement is one transaction with the origin `canvas`, kept only when the document stays
valid, and one step of undo:

| Write | When | Example |
|---|---|---|
| `add imports`, or `set imports` when the document writes no list `imports` | The document does not import the set yet | `{assets: lonely-chart/shapes, version: 0.1.0}` |
| `add views/<view>/appearances` | Always | `{id: cylinder, asset: shapes.cylinder, at: [1390, 254], size: [100, 120]}` |
| `add stories/<story>/scenes/<scene>/actions` | When a scene is on screen | `reveal: cylinder` |

*   **The view** is the one the canvas shows at the end of the scene chosen; a press in a
    Mermaid view is refused with "A view of kind mermaid draws its parts from its source.
    Place the asset in a canvas view."
*   **The place** of a press is the free place nearest the middle of the view: rings of 40
    units around the middle, nearest first, until the box and a gap of 40 cover no other box
    and stay inside the view; the middle when 24 rings find none. A drop puts the middle of
    the box where it was let go, in scene units.
*   **The name** is the asset's identifier, or the first free one of `<id>-2`, `<id>-3`.
*   **The size** keeps the proportions of the drawing's `viewBox`, its longer side 120; a
    badge is 48 high and as wide as its name needs, such as 182 by 48 for PostgreSQL.
*   **The alias** is the one the document imports the set under, otherwise the last part of
    the set's name.
*   **What is said:** "Placed `<title>` as `<name>` at `<x>`, `<y>`, and imported `<set>`.",
    without the last part when the set was imported; "Not placed:" and the compiler's
    message when the transaction would add an error. The new box is selected, and the canvas
    shows the end of the scene, where it is revealed.

The inspector shows a box drawn by an asset with **Asset** first among its basic fields and
no **Shape** or **Fill**, which its drawing decides.

## The library

The author's own boxes, kept for any document, as Excalidraw keeps a personal library
([design 12](../architecture/designs/12-a-library-and-a-replaced-shape.md);
`apps/studio/src/library.ts`, tested by `apps/studio/test/library.test.ts` and
`apps/studio/test/shell.test.tsx`). It is kept in the browser under
`lonely-chart:studio:library` ([what the studio keeps](#what-the-studio-keeps-in-the-browser)),
newest first, at most `LIBRARY_LIMIT` (50) entries: a fifty-first drops the oldest. It is the
same for every document the studio opens in that browser, and another browser has its own.

| Gesture | What it does |
|---|---|
| **Add to library**, in the menu of the right button or the command palette | Keeps the boxes selected as [the copy](#the-copy-and-the-paste) keeps them: the text of each appearance and of the entity it shows, and, for a drawing, the set it comes from. A connector, a group and a container are left out. "Kept <titles> in your library. Open Assets to place it in any document.", with ", without the connectors and groups selected" when some were left out; with none left: "Only boxes are kept in the library: a connector follows its boxes, and a group stands around its members. Select a box." When the browser refuses to keep it, as when its storage is full: "Kept <titles> for this visit only: the browser did not keep the library. Remove entries you no longer use." |
| A tile of **Your library** | Its title, the words of its boxes ("Transport and Session"; three listed, more counted: "Application, Presentation and 5 more"), and a sketch of its boxes at their places, each a rectangle, an ellipse, a diamond, a dashed rectangle for a text or a rounded square for a drawing. Pointed at, "<title>, <n> boxes" |
| A press, or Enter, on a tile | Places the entry: the middle of its boxes at the free place nearest the middle of the view, by the rule of [the asset drawer](#the-asset-drawer) |
| A drag of a tile onto the canvas | Carries `application/x-lonely-chart-library` and the entry's identifier, which only the canvas takes; the middle of its boxes lands where it is let go |
| The cross on a tile, **Remove <title> from your library** | Shown while the pointer or the focus is on the tile; removes the entry. "Removed <title> from your library." |
| **Search** | Also keeps the entries whose title holds each word typed; "No entry of your library matches." when none does |
| An empty library | "Select boxes, then choose Add to library in the menu of the right button, to keep them here for any document." |

A placement is one transaction with the origin `canvas`, kept only when the document stays
valid, one step of undo, its boxes selected and the canvas at the end of the scene:

| Write | When | Example |
|---|---|---|
| `add imports`, or `set imports` | A set of the entry's drawings that the document does not import | `{assets: lonely-chart/infrastructure, version: 0.1.0}` |
| `add model/entities`, or `set model/entities` first | An entity of the entry that the document lacks, under its own id when it is free | `{id: server, title: Server}` |
| `add views/<view>/appearances` | Each box, its place moved with the others | `{entity: server, asset: infrastructure.server, at: [1015, 505], size: [120, 140], text: Server}` |
| `set …/entity` or `set …/id` | A name the document already uses: the next free number, as a paste takes | `transport-2` |
| `add stories/<story>/scenes/<scene>/actions` | When a scene is on screen | `reveal: [server, lock]` |

An asset is written after the alias the document gives its set: an entry kept where
`lonely-chart/infrastructure` was `infrastructure` places `infra.server` in a document that
imports it `as="infra"`. "Placed <title> as <names>.", with ", and imported <set>" when it
imported one; "<title> draws from the set <set>, which this studio does not offer." when the
studio lacks the set; "<title> draws assets, and their sets are still being read. Try again
in a moment." while the catalog of the drawer has not come.

### Replace a box

**Replace with an asset…**, in the pad of one box or its menu, or in the command palette,
opens the asset drawer to replace that box (design 12, decision 5;
`apps/studio/src/replace.ts`). "Choose a drawing for <words> in the drawer. Escape keeps it
as it is." The drawer shows no library and drags nothing; a press on a drawing writes, in one
transaction and one step of undo:

| Write | When | Example |
|---|---|---|
| `add imports`, or `set imports` | The document does not import the set | `{assets: lonely-chart/shapes, version: 0.1.0}` |
| `set …/asset` | Always | `shapes.cylinder` |
| `remove …/shape` | The box writes a `shape` | |
| `set …/at` and `set …/size` | The box has a place: the drawing's size, by the rule of the drawer, around the middle the box had | A box of 120 by 140 at 680, 110 becomes a cylinder of 100 by 120 at 690, 120 |

The box keeps its name, its entity, its words, its style and every connector and action that
names it. "Replaced <words> with <drawing>. Its connections stay.", with " and imported
<set>" before the last sentence when it imported one; the drawer closes and the box stays
selected. A connector, a group, a container, a text and a line are refused: "Only a box can
take a drawing. Select one box." **Change the shape** of the pad turns a drawing back into a
rectangle, a diamond or an ellipse.

## The home page

The studio's page without `?path=` (`apps/studio/src/home.tsx`, `apps/studio/src/home.ts`,
`apps/studio/src/templates.ts`, tested by `apps/studio/test/home.test.tsx` and
`apps/studio/test/templates.test.ts`; design 10, build step 11). Its top bar names the
product and the folder `serve` serves.

| Part | What it shows or does |
|---|---|
| **Start a story** | A card a template, in the order of `libraries/templates/templates.json`: the end of the scene its manifest names, framed on what that scene draws at 16 by 9 and drawn by the renderer in the theme of the page, then its title, its pattern and number of scenes, and what it shows, which a screen reader hears as the card's description |
| The dialog **Start from `<template>`** | Opened by a card. **Title**, focused, holds the template's title, or nothing for Blank; under it "Saved as `<file>` in `<folder>`." **Create**, or Enter, makes the story; **Cancel** or Escape closes the dialog and gives the focus back to the card. Create waits while the title is empty, and a field that was typed in says why |
| **Open a bundle…** | Under the templates, with "Or open a bundle, a .lcpkg file someone sent you: it comes in as a new folder, and nothing of yours is changed." Opens the system's picker for `.lcpkg` files ([Open a bundle](#open-a-bundle)) |
| **Your documents** | The documents of the folder, the most recently changed first, at most 500: the title, or the path of one that does not compile, as a link to the studio over it; the path, when it changed in words such as "changed 5 minutes ago" inside a `<time>` with the exact time, said again every minute, and its count of errors or "cannot be read"; **Play** when it compiles |

| State | Shown when | What it says |
|---|---|---|
| Reading the list | The list takes more than 300 milliseconds | "Reading the documents of the folder…" |
| The list failed | `serve` answers with an error or cannot be reached | "The documents could not be listed.", the reason, and **Try again** |
| No document yet | The folder holds no document, `.lcl.xml` or `.lcl` | "No document in `<folder>` yet. Start from a template above." |
| One file served | `serve` was given a file, not a folder | No card, and "lonely-chart serve was given one file, so the studio makes no new document here. Serve a folder to start a story in it." |

The list is read again when the page comes back into view.

**Create** makes the story in three steps:

1.  The compiler opens the template and sets `document/title` to the title, `document/id`
    to its name, and the `title` of each story that has one to the title, so the text stays
    in the canonical form and the template's comments are kept. A title the compiler
    refuses is said in the dialog.
2.  The studio writes the text with `PUT /<secret>/api/documents/<file>` and
    `If-None-Match: *`. `serve` writes a new document only where no file, folder or link is,
    so a `412` means a file appeared there since the list was read: the studio tries
    `<name>-2.lcl`, `<name>-3.lcl`, up to 20 names. Any other refusal is said in the dialog,
    which stays open.
3.  The page opens `/<secret>/studio/?path=<file>`.

The name of the file is the title's letters without their accents and its digits, in
lowercase, joined by hyphens, cut at a hyphen to at most 60 characters, with `story-` before
a name that does not start with a letter and `story` for a title with neither; then the first
of `<name>.lcl`, `<name>-2.lcl` that no document of the folder has. A title has at most 120
characters.

## Open a bundle

**Open a bundle…** of the home page imports a bundle, `.lcpkg`, the way
`lonely-chart unpack` does, into a folder of the served folder that `serve` makes for it
(`apps/studio/src/home.ts` `importBundle`, `apps/cli/src/api.rs` `import`, tested by
`apps/studio/test/home.test.tsx` and the tests of `apps/cli/src/api.rs`; design 2, contract
1).

1.  The page sends the file's bytes with `POST /<secret>/api/bundles/?name=<name>`,
    `<name>` being the file's name without `.lcpkg`, made as a title names a file
    ([the home page](#the-home-page)). A file of more than 8 MiB is not sent.
2.  `serve` reads the bundle whole with the checks of `lcl-package`, `LCL-R020` to
    `LCL-R031`, and refuses it with `422` before it writes anything, as it refuses the
    bundle of a library.
3.  It makes a new folder named `<name>`, or `<name>-2` to `<name>-100` when the name is
    taken, never one that exists, keeping only lowercase letters, digits and hyphens of the
    name; and writes each file of the bundle as a new file in it, the document under the name
    of its spelling, `document.lcl.xml` for XML, as `unpack` does. When a write fails, it
    removes the folder.
4.  It compiles the document, as the list does, and answers the report.

| The report | What it says |
|---|---|
| The title | "Imported `<title>`", or "Imported `<file>`" when the story does not compile here; "Nothing was imported from `<file>`" for a refusal |
| **What came in** | "`<count>` files, into the new folder `<folder>`:" and each file's path |
| **What did not** | "Nothing was left out: every file the bundle lists came in, checked against its SHA-256.", or each warning with its code |
| The errors | "The story has `<count>` errors as this version of lonely-chart reads it. Open it to see them in the code.", when it has some |
| The program | "Written by `<program>`.", from the bundle's manifest |
| A refusal | "The bundle was checked whole before anything was written, and refused, so the folder is as it was:" and each refusal with its code and entry |
| **Open in the studio** | Opens the studio over the document, after an import |
| **Close** | Closes the report; the list already shows the new document |

## The templates

The library `lonely-chart/templates` 0.1.0, in `libraries/templates/` under CC0 1.0
(decision 22 of design 10). The studio carries the text of each; `make content` validates
them, and `apps/studio/test/templates.test.ts` checks each against its entry of
`templates.json`: no diagnostic at all, its title, its number of scenes and the scene of its
picture.

| Template | Pattern | Scenes | Picture | What it shows |
|---|---|---|---|---|
| `blank` | An empty canvas | 1 | `first-scene` | One canvas view, one story and one scene, with nothing in them |
| `an-order-on-the-web` | A flow | 3 | `how-they-talk` | A customer, a web shop and an orders database drawn by `shapes.cylinder`; how they talk; an order that travels to the database |
| `parts-of-a-whole` | Layers and a zoom | 3 | `three-layers` | A computer in three layers; a zoom into the hardware and a morph into a view of its parts |
| `a-process-with-a-decision` | A choice that returns | 4 | `to-an-expert` | A request to a help desk, a choice between two ways, each with `next` to the same last scene |

## The proposals of an agent

What an agent proposes for the open document through `lonely-chart mcp`, shown under the
top bar and accepted in a dialog (`apps/studio/src/proposals.ts`,
`apps/studio/src/proposals-panel.tsx`, tested by `apps/studio/test/proposals.test.tsx`;
design 29, Decision 7;
[decision record 49](../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md)).
The studio lists the files of `proposals/` in the folder `serve` serves that name the open
document, and shows those whose state is not `applied`.

| Part | What it shows or does |
|---|---|
| The banner | Tone info, under the top bar: "An agent proposes a change to this document.", "An agent proposes 2 changes to this document, and 1 no longer applies.", or "A proposal of an agent no longer applies to this document.", with **Review**. Said as a status |
| The dialog | "Proposals of an agent", then "An agent wrote these through lonely-chart mcp. Nothing changes in the document until you accept one." |
| A proposal | The agent's sentence as its heading; "1 operation, in `proposals/<name>`"; the difference, its lines of file names left out, each line removed or added on a tint of the danger or success color with a bar at its left, its sign, and the word "Removed:" or "Added:" said to a screen reader; long lines wrap |
| **Accept** | On each proposal that is `ready`, while the save state is "Saved". "Accepting…" while `serve` answers, the others disabled. Then the sentence `serve` gives, such as "Applied the proposal to `document.lcl.xml`. Checked 1 file: no problems.", said politely, or its refusal in strong weight |
| While an edit is not saved | "Accept is offered once your edits are saved, since a proposal applies to the file on disk." and no **Accept** |
| A proposal that no longer applies | Its reason in place of the difference, such as "… changed since the proposal was written … Ask the agent for a new proposal over the document as it is now.", and no **Accept** |
| A proposal that holds a secret | "The proposal holds, in operation 1, text that looks like … Nothing was written …" in place of the difference, by the check of `apply`, and no **Accept** |
| **Close** | Closes the dialog and forgets the last sentence; Escape does the same |

After **Accept**, the next read of the document finds the new text and the studio takes it as
any change on disk: one entry of the history, origin `disk`. The list is read again at once,
so the accepted proposal leaves it and the banner goes when none is left.

## The save states

The studio writes the document 1 second after the last edit (`SAVE_DELAY_MS`), or at once
with Ctrl S (`apps/studio/src/save.ts`, tested by `apps/studio/test/save.test.ts`).

| State | Shown as | When | What follows |
|---|---|---|---|
| Saved | "Saved" | The file holds the studio's text | A change on disk is taken in, as one entry of the history, origin `disk` |
| Pending | "Saving" | An edit waits for its second | The write |
| Saving | "Saving" | The write runs | A read that comes back meanwhile is read again after it, so the studio's own write is not taken for a change on disk |
| Failed | "Not saved", **Retry**, and a banner "Not saved:" with the reason | `serve` refused the write or did not answer | Retry, Ctrl S or the next edit writes again |
| Conflict | "Not saved", and a banner "The file changed on disk since the studio read it. Nothing is written until you choose." | `serve` answered `412`, or a read found the file changed while the studio had text it had not saved | **Keep my version** writes the studio's text over the file; **Take the file's version** puts the file's text in the code as one entry of the history |

While the state is not "Saved", leaving or reloading the page asks the browser to confirm.

## What the studio keeps in the browser

| Key of `localStorage` | Value | What it does |
|---|---|---|
| `lonely-chart:studio:code` | `{"open": <boolean>, "width": <pixels>}` | The width of the code, for the next document, and whether it was shown when the page was left; a document opens with the code hidden whatever `open` says. When it cannot be read, the code shows at 480 pixels |
| `lonely-chart:studio:inspector` | `{"open": <boolean>, "width": <pixels>}` | Whether the inspector is shown and its width; when it cannot be read, it is folded, at 288 pixels when unfolded |
| `lonely-chart.studio.theme` | `"system"`, `"light"` or `"dark"` | The theme chosen in [the main menu](#the-main-menu); when it cannot be read, the system's |
| `lonely-chart:studio:first-steps` | `{"<path>": "open" \| "folded" \| "closed"}` | How [the first steps](#the-first-steps) show for each document, by its path, the 50 most recent; a document not listed, and not blank when first opened, is offered none |
| `lonely-chart:studio:storyboard` | `{"open": <boolean>, "width": <pixels>}` | Whether the storyboard is shown and its height, kept under `width` as the other regions keep their size; when it cannot be read, it is shown at 136 pixels |
| `lonely-chart:studio:library` | `[{"id", "title", "clip": {"items": [...]}, "sets": [{"alias", "name"}], "sketch": [{"x", "y", "width", "height", "shape"}], "added"}]` | [The library](#the-library), newest first, at most 50; an entry that cannot be read is left out, and a value that cannot be read gives an empty library |

## The keys

| Keys | Where | What they do |
|---|---|---|
| F6 | Anywhere | Moves the focus to the next region, wrapping: the top bar, the code, the canvas, the inspector, then the storyboard, skipping a region while it is folded |
| Shift F6 | Anywhere | Moves the focus to the region before |
| Tab, Shift Tab | Anywhere | Move between the controls, as in any page |
| Ctrl Z, Cmd Z on a Mac | Anywhere | Undoes the last entry of the history, whichever part made it |
| Ctrl Shift Z, Ctrl Y | Anywhere | Redoes |
| Ctrl S, Cmd S | Anywhere | Saves at once |
| Ctrl K, Cmd K | Anywhere | Opens [the command palette](#the-command-palette) |
| Ctrl F, Cmd F | Anywhere but the code | Opens [Find on the canvas](#find-on-the-canvas) |
| Enter, Shift Enter, Escape | In Find on the canvas | Go to the next thing found, or the one before; close it |
| ? | On the canvas | Opens [the dialog of the keys](#the-dialog-of-the-keys) |
| The arrows, Enter | On the divider "Resize the code" | Resize the code by 8 pixels; fold it |
| The arrows, Enter | On the divider "Resize the inspector" | Resize the inspector by 8 pixels; fold it |
| The arrows, Enter | On the divider "Resize the storyboard" | Resize the storyboard by 8 pixels; fold it |
| The arrows, Home, End | On a card of the storyboard | Choose the scene before or after, the first or the last, in the row or the lane |
| The arrows down and up | On a card of the storyboard | Go into the lanes of a choice and back |
| Space, then the arrows, then Space or Enter; Escape | On a card of the storyboard | Pick the card up, move it, put it down; put it back |
| The arrows up and down, Home, End | On a row of "In this scene" | Choose the action before or after, the first action, or the end of the scene |
| Enter, Escape | In a field of the inspector | Write the field; put back its value |
| Enter, Ctrl Enter, Cmd Enter on a Mac | In a field of several lines of the inspector, and in Edit as text | Start a new line; write the field, or apply the text |
| Enter, Space | On a row of a list of parts | Open the item, or close it |
| The arrows, Enter, a letter | On a choice of the inspector | Open the list, choose a word, go to the word that starts with the letter |
| Tab, Shift Tab | On the canvas | Select the next object of the canvas, or the one before |
| The arrows, Shift and the arrows | On the canvas, with a selection | Move it by 1 scene unit, or by 10 |
| Escape | On the canvas | Lets go of what is selected; with nothing selected, lets the next Tab leave the canvas |
| Delete, Backspace | On the canvas, with a selection | Delete it, with the connectors that join a box |
| Ctrl C, Ctrl X, Ctrl D, Cmd on a Mac | On the canvas, with a selection | Copy it, cut it, duplicate it |
| Ctrl V, Cmd V | On the canvas | Paste the last copy |
| Ctrl G, Ctrl Shift G, Cmd on a Mac | On the canvas, with a selection | Group it; take the group apart |
| Ctrl Shift L, Cmd Shift L | On the canvas, with a selection | [Lock](#the-lock) it, or unlock it when all of it is locked |
| A | On the canvas, one box selected | Open the list "Connect ... to" |
| Ctrl or Cmd with an arrow | On the canvas, one box that can be connected selected | Add [a connected copy](#the-connected-copy) on that side, and select it. macOS keeps Control with an arrow for itself |
| Ctrl A, Cmd A | On the canvas | Select every box and connector of the scene on screen |
| The right button | On the canvas | Open [the menu](#the-menu-of-the-right-button) of what is under the pointer, or of the canvas |
| H; V or 1, R or 2, D or 3, O or 4, A or 5, L or 6, P or 7, T or 8, F, E or 0, S | On the canvas | Choose [the tool](#the-tools) Hand; Selection, Rectangle, Diamond, Ellipse, Arrow, Line, Draw, Text, Frame, Eraser or Space |
| Escape | In the panel of the layers | Closes it and gives the focus to the canvas |
| Q | On the canvas | Turn the lock on or off: the tool in use stays after it is used |
| Enter | On the canvas, with Rectangle, Diamond, Ellipse or Text chosen | Add a box or a text at the free place nearest the middle |
| Shift held while a box, a text or a line is drawn | On the canvas | A square, a circle, an even diamond; a line at a step of 15 degrees |
| Shift held during a drag; Alt when it starts | On the canvas, with a selection | Keep the move on one axis; copy instead of moving |
| Escape | On the canvas, with a tool chosen | Go back to Selection |
| Enter, a double click | On the canvas, one thing selected; on a box | Edit its words in place |
| A double click | On the empty canvas | [Add a text](#add-a-box-a-text-and-a-scene) there |
| Alt with A, H, D, W, V or S | On the canvas, two boxes or more selected | Align their left edges, centers across, right edges, tops, middles down or bottoms |
| Alt Shift with H or V | On the canvas, three boxes or more selected | Space them evenly across or down |
| Ctrl ], Ctrl [, Cmd on a Mac | On the canvas, with a selection | Bring it forward, send it backward |
| Ctrl Shift ], Ctrl Shift [ | On the canvas, with a selection | Bring it to the front, send it to the back |
| Plus, minus | On the canvas | Zoom in or out by two on the middle of the canvas |
| Ctrl Shift E, Cmd Shift E | Anywhere but a field or the code | Open [Export image](#export-image) |
| Alt Z | Anywhere but a field or the code | Hide [the panels](#the-modes), or show them |
| Alt R | Anywhere but a field or the code | [Only view](#the-modes), or edit again |
| The arrows | On the canvas, while only viewing | Move the view by a tenth of what is in sight |
| Shift 1, Shift 2 | On the canvas; Shift 2 with a box selected | Show the whole scene; zoom to what is selected |
| Space held with a drag, the middle button, a drag with Hand | On the canvas | Pan |
| The wheel; with Ctrl, or a pinch | On the canvas | Pan; zoom under the pointer |
| Escape | In the dialog **Problems** | Closes it |
| Escape | In the asset drawer | Closes it and gives the focus back to **Assets** |
| Enter, Space | On a drawing of the asset drawer | Place it at the free place nearest the middle of the view |

The other keys of design 10, decision 12, arrive with the parts they act on.

## The build commands

| Command | What it does |
|---|---|
| `pnpm studio` | Builds the studio and the compiler's module and writes the five files of `apps/cli/assets/studio/`, printing their number and their bytes |
| `pnpm studio:check` | Builds them and writes nothing; fails, naming the files, when the committed ones differ. For the module it compares the fingerprint of its sources instead of its bytes, which differ from one platform to another, and does not build it. `make check` runs it, so a change of the studio, the design system, the editor's core, the runtime, the renderer or the compiler is committed with its rebuilt studio |

## Limits

*   The canvas selects, moves with snapping, resizes, turns, deletes, copies, pastes,
    duplicates, groups, connects, aligns, distributes, edits text, pans and zooms: the tools
    of build step 7, with the tools of the toolbar.
*   A container holds the members its document lists: a member a `move` of the scene takes
    out of its frame stays a member, and a container is not resized to its members. The eye
    of the panel of the layers hides a part for the session only. Space moves what has `at`
    written, not what automatic layout placed.
*   A line drawn by hand has one width; it does not follow the speed or the pressure of the
    pointer. A copy with Alt moves a box by its `at`; a straight line, written by `from` and
    `to`, is copied where it was.
*   Align and distribute have keys only until the command palette shows them.
*   The inspector shows one thing at a time; with several selected it says so and shows no
    field, only **Group** and **Delete**. It does not name the action that placed a box ("Position set by Move in ..."),
    does not lock a value written as an expression, and its "In this scene" adds actions
    without removing or changing one, and offers nothing for several boxes (design 10,
    decisions 15 and 21). A list of parts moves an item one place a press, with no drag,
    and has no button that adds an empty item; an item is added in its text. In YAML, a
    short action over several lines with a comment inside takes no new key.
*   A lane follows the first `next` of its scenes, so a choice inside a lane has no lane of
    its own; a card of a lane is not moved by the keyboard. A card moves by the keyboard
    only, and the storyboard adds, removes and renames no scene.
*   A color is typed as LCL; there is no color picker.
*   The home page makes a story in the folder `serve` serves, never in a folder under it, and
    neither renames, moves nor deletes a document. It starts a story from a template, a
    blank canvas or a bundle; a prompt, the fourth way of design 2, contract 1, is not
    built. It imports a bundle of at most 8 MiB, and not the bundle of a library.
*   The asset drawer offers the official sets only, covers the left of the canvas while it
    is open, places one drawing or one entry at a time, and puts its reveal at the end of
    the scene. In a view with no free place for what a press places, it goes in the middle,
    over what is there.
*   The library is kept in one browser: another browser, or a private window, has its own.
    An entry keeps no connector between its boxes, is not renamed, and is not exported to a
    file.
*   Export image makes a PNG of at most 16,777,216 pixels, in the theme on screen, and no PDF,
    which the player makes. A picture does not hold the source of the document.
*   Only viewing guards against the author's own edits in the studio; another program can
    still change the file.
*   A resize does not snap to other boxes or to the grid.
*   A connector made on the canvas is an elbow; its route comes from its boxes, and its bends
    are not dragged. Its label is edited with Enter once it is selected.
*   The field edits one line; a label of several lines is written in the code.
*   An ungroup keeps the `reveal` that a group added: it then reveals the members again,
    which changes nothing a viewer sees.
*   A paste reads only the studio's own copy, not text put on the system's clipboard by
    another program, and copies no connector between the boxes it copies.
*   Delete removes appearances, never entities: an entity no view shows stays in the model
    until it is removed in the code.
*   A turned box is not resized from the canvas.
*   The cursor of the code selects one thing; Shift and a drag over the empty canvas select
    more.
*   The canvas shows the end of one scene. A node a `move` places, in that scene or in one a
    viewer passes through to reach it, is not moved by a drag yet: the plan does not say
    which action of the text wrote the step. The refusal names the scene of that `move`.
*   A change of a file the document reads opens the document again, and the history starts
    over.
*   The proposals have no **Reject**: a proposal is rejected by deleting its file. The
    studio lists at most 200 files of `proposals/`, by name, and reads them again every 1.5
    seconds while a document is open.
*   It runs only under `serve`.

## History

| Date | What changed |
|---|---|
| 2026-12-15 | The rows Fill, Sloppiness and Font family of the style panel ([design 14](../architecture/designs/14-the-drawn-look.md)). |
| 2026-12-15 | "The modes": only viewing takes away the ports of the box under the pointer. |
| 2026-12-15 | "The connection": a box pulls a connector from 24 pixels, the middle of a side fixes it, the line drawn is its route, and a drop on no box adds a connected copy, as Ctrl with an arrow does; the end of a route is pulled the same way ([the note](../verification/2026-12-15-the-magnet-of-a-connector.md)). |
| 2026-12-15 | "Export image" and "The modes", with their keys, menus, commands and messages; `blob:` in the policy of the page; the dialog of the keys in four columns ([design 13](../architecture/designs/13-out-of-the-studio.md)). |
| 2026-12-15 | "The library" and "Replace a box": Add to library, Your library in the asset drawer, an entry placed by a press or a drag, Replace with an asset…, and Change the shape on a drawing, with their keys and messages ([design 12](../architecture/designs/12-a-library-and-a-replaced-shape.md)). |
| 2026-12-15 | "The containers", "The lock" and "The layers": the tools Frame and Space, the drop into a container, Add a lane, the room made, Ctrl Shift L and Unlock, and **Layers** in the top bar, with their keys and messages ([design 11](../architecture/designs/11-structure-on-the-canvas.md)). |
| 2026-12-15 | The style panel: the color picker, with the colors the document uses, the grid and its keys, the five shades and the hex code; the rows **Edges** and **Opacity** ([the note](../verification/2026-12-15-the-color-picker-of-the-style-panel.md)). |
| 2026-12-14 | "The zoom and the pan": the corner of the zoom and the history and the minimap, in place of the readout; "Find on the canvas", "The command palette" and "The dialog of the keys"; **Search** in the top bar, **Keys** in the main menu, and their keys. |
| 2026-12-14 | "The route of a connector": the handles of its ends, bends and inserts, their gestures, edits and messages; the style of a connector gains **Bends**, **Start side** and **End side** under Advanced. |
| 2026-12-14 | The proposals of an agent: one that holds text that looks like a secret is refused, its difference not shown ([the note](../verification/2026-12-14-the-traps-of-the-sample-reach-no-file.md)). |
| 2026-12-14 | "The tools": the lock, Hand, Rectangle, Diamond, Ellipse, Line, Draw and the Eraser in Excalidraw's order and keys; Add a line and Add a line drawn by hand; Shift and Alt on a drag; the pad changes a box into a diamond too ([the note](../verification/2026-12-14-the-tools-of-drawing.md)). |
| 2026-12-14 | "The connected copy", "The pad" and "The menu of the right button"; a port of 16 pixels holds an arrow, and a click on it adds a connected copy; Ctrl A selects all ([the note](../verification/2026-12-14-making-from-what-is-selected.md)). |
| 2026-12-14 | "The main menu" and "The style panel", with the keys of the layers; a connector `curved` and fourteen arrowheads; the inspector folded when nothing is kept; a press near a connector selects it ([the note](../verification/2026-12-14-the-style-panel-and-the-main-menu.md)). |
| 2026-12-14 | The proposals of an agent: the banner, the dialog with the difference, and **Accept** through `/<secret>/api/proposals/<path>`; a dialog covers the floating tools of the canvas ([the note](../verification/2026-12-14-accept-in-the-studio.md)). |
| 2026-12-14 | The asset drawer reads its catalog once, from the pointer on **Assets**, and the drawings of the tiles on screen; no longer every drawing after each edit ([the note](../verification/2026-12-14-the-asset-drawer-without-its-megabytes.md)). |
| 2026-12-13 | A drag of **Box** or **Text** draws the size of what it makes; the field of "The text" has no border or background, and the canvas leaves out the words it holds ([the note](../verification/2026-12-13-drawing-the-size-of-a-box.md)). |
| 2026-12-13 | "The tools": Selection, Box, Arrow and Text over the canvas, with their keys, and **Assets** among them; **Add a box** leaves the top bar; Add a text, by the tool and by a double click on the empty canvas; a text grows to hold its words; "Where the words stand" ([the note](../verification/2026-12-13-the-tools-of-the-canvas.md)). |
| 2026-12-13 | A selection by area; nodes not shown yet drawn at 0.3 and selected; the target of a drawing; the handles beside the ports and the round handle at the corner; Delete changes the groups and the actions that named what goes, and the inspector's Delete, Group and Ungroup; the ports of the box selected; any box connects, by an elbow; "The style of a connector"; text written on a box with no thing; the code hidden at first ([the note](../verification/2026-12-13-usability-of-the-canvas.md)). |
| 2026-12-13 | A list of parts: its rows, Move up, Move down, Copy, Remove, Edit as text; the view under the scene; fields of several lines; an action written over several lines ([the note](../verification/2026-12-13-the-inspector-edits-lists-of-parts.md)). |
| 2026-12-13 | **Add a box** in XML; an imported bundle writes its document as `document.lcl.xml` when it is in XML, and the report's `path` names that file. |
| 2026-12-13 | The inspector shows and takes each value in the document's own spelling, and the action chosen in "In this scene" shows its fields ([the note](../verification/2026-12-13-the-inspector-in-the-spelling-of-the-document.md)). |
| 2026-12-12 | The address `sets/<folder>.json`, which gives the worker the bundle of an asset set, the drawer's line for a set that did not arrive, and the sizes of the files without the drawings ([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)). |
| 2026-12-12 | The asset drawer draws a badge as the canvas does, places it 48 high, and shows the first 60 drawings of a set of more than 200 until a word is typed ([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). |
| 2026-12-12 | The code is highlighted as XML or as YAML, by the spelling of the document; the templates and the goldens it opens are in XML ([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | Open a bundle on the home page, with the import report and `/<secret>/api/bundles/` ([the note](../verification/2026-12-12-a-bundle-opened-in-the-studio.md)). |
| 2026-12-12 | **Add a box** writes no `text`, so the words written on the box name its thing; the canvas takes the focus after it. |
| 2026-12-12 | The selection and the scene on screen follow an identifier changed in the inspector, also one written for the first time. |
| 2026-12-12 | The first steps of a blank canvas, a checklist that ticks itself ([the note](../verification/2026-12-12-the-first-steps.md)). |
| 2026-12-12 | **Add a box**, in the top bar and with R, and **Add a scene**, in the storyboard ([the note](../verification/2026-12-12-add-a-box-and-a-scene.md)). |
| 2026-12-12 | The home page and the templates; **All documents** leads to the home page ([the note](../verification/2026-12-12-the-home-page.md)). |
| 2026-12-12 | The asset drawer: **Assets** in the top bar, the panel, what a placement writes and says, its keys, and the inspector of a box drawn by an asset ([the note](../verification/2026-12-12-the-asset-drawer.md)). |
| 2026-12-12 | "Add a choice", and the words for a scene of a generated layer ([the note](../verification/2026-12-12-adding-a-choice.md)). |
| 2026-12-12 | The lanes of a choice in the storyboard, with the arrows down and up ([the note](../verification/2026-12-12-the-lanes-of-a-choice.md)). |
| 2026-12-12 | "In this scene" adds an action at the moment shown, for the scene or the box selected ([the note](../verification/2026-12-12-adding-an-action.md)). |
| 2026-12-12 | A drag of a node a `move` places changes that move's `to`, at the moment shown; the note and "Show the move" in the inspector ([the note](../verification/2026-12-12-the-drag-of-a-moved-box.md)). |
| 2026-12-12 | The inspector's "In this scene": the actions of the scene, and the moment after the one chosen on the canvas ([the note](../verification/2026-12-12-the-moments-of-a-scene.md)). |
| 2026-12-12 | The storyboard: the cards of a story, the scene chosen for the canvas, the move of a scene by the keyboard, its place kept; a scene's empty **View** says the view it starts in ([the note](../verification/2026-12-12-the-storyboard.md)). |
| 2026-12-12 | The inspector: what `describe` gives for the selection or the scene, its fields, its shortcuts, its place kept ([the note](../verification/2026-12-12-the-inspector.md)). |
| 2026-12-12 | The zoom and the pan of the canvas ([the note](../verification/2026-12-12-pan-and-zoom-on-the-canvas.md)). |
| 2026-12-12 | The alignment: Alt with a letter aligns, Alt Shift distributes ([the note](../verification/2026-12-12-align-and-distribute-on-the-canvas.md)). |
| 2026-12-12 | The snap: a drag snaps to edges, centers, equal gaps and the grid, with guides ([the note](../verification/2026-12-12-snapping-on-the-canvas.md)). |
| 2026-12-12 | The text: Enter or a double click edits the words of a box in place ([the note](../verification/2026-12-12-editing-text-on-the-canvas.md)). |
| 2026-12-12 | The connection: ports, the drag that connects and the list of A ([the note](../verification/2026-12-12-the-connection-on-the-canvas.md)). |
| 2026-12-12 | The group: Ctrl G and Ctrl Shift G |
| 2026-12-12 | The copy and the paste: Ctrl C, X, V and D on the canvas |
| 2026-12-12 | The delete: Delete and Backspace remove appearances and the connectors that join them, refused with the compiler's reason when the document would break |
| 2026-12-12 | The turn: a round handle turns one box selected, Shift snapping to 15 degrees |
| 2026-12-12 | The resize: eight handles on one box selected, Shift keeping its proportions |
| 2026-12-12 | A drag on the canvas no longer selects the text of the labels it passes over |
| 2026-12-12 | A drag on the frame of a group moves its members |
| 2026-12-12 | The move: a drag or an arrow moves what is selected, Shift adds to the selection, Tab goes from object to object, and a move that cannot be made says why |
| 2026-12-12 | A change of the system's theme keeps the document, its history and its selection, where it read the file again and dropped them |
| 2026-12-12 | The selection: what makes it, what it selects, the outline and what is said; Escape on the canvas ([the note](../verification/2026-12-12-the-selection-in-the-studio.md)). |
| 2026-12-12 | The code, the save states, the write through `serve`, the keys of the history and of saving, and the preference kept in the browser ([the note](../verification/2026-12-12-the-code-editor-of-the-studio.md)). |
| 2026-12-12 | The studio reads the texts of the files a document reads, draws a Mermaid view from its file, and follows that file ([the note](../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | The module carries the fingerprint of its sources, and `pnpm studio:check` compares it instead of the module's bytes ([the note](../verification/2026-12-12-the-module-across-platforms.md)). |
| 2026-12-12 | First written, with the shell of the studio ([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). |
