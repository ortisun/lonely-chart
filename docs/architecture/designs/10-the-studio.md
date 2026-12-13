---
title: "Design 10: The studio"
type: design
area: architecture
number: 10
status: drafted
date: 2026-12-12
summary: "How the studio of milestone 2 is built: a React shell over a functional editor core, CodeMirror, the compiler in a worker, autosave through serve, and the canvas rules."
---

# Design 10: The studio

*   **Status:** Drafted and decided on 2026-12-12 by an agent under the owner's delegation,
    after two independent expert reviews, one of front-end and editor architecture and one
    of interaction and visual design ([decision record 16](../decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md)).
    It specifies build steps 3 to 10 of [design 2](02-the-studio-and-the-player.md), which
    stays the design of the experience; this page is how it is built. Nothing is built yet.
*   **What works:** nothing of the studio. `lonely-chart serve` plays the documents of a
    folder and reads only.
*   **Owner's request:** [the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md):
    "Seguir e nao parar até ter implementado tudo. Nao me perguntar mais nada. Decida com os
    experts."
*   **The page for a user:** written with build step 6, under `docs/guide/studio/`.

## 1. Goals

*   **Goal 1.** The goals of design 2: a first three-scene story from a template without the
    code editor, the same story in code with the canvas following, what the canvas shows is
    what the player shows, and the whole studio by keyboard.
*   **Goal 2.** Every edit, from the canvas, the code editor, the inspector, the storyboard
    or later an agent, is one transaction on the LCL text, applied by the compiler, and one
    step of one history.
*   **Goal 3.** The document on disk is the truth. Autosave writes it as the author left it,
    comments and layout included, and a change made on disk by another program comes back
    into the studio.
*   **Goal 4.** A drag draws at the frame rate of the screen, and the canvas catches up with
    the compiler within the budget of 16 milliseconds a transaction.
*   **Out of scope:** the assistant (Phase 2), collaboration (Phase 4), a phone, freehand
    drawing and the rest design 2, decision 3 leaves out.

## 2. Decisions

### The build

*   **Decision 1. The studio is a React application; the player stays plain TypeScript.**
    `apps/studio` and `packages/design-system` use React 19 with React Aria Components for
    menus, dialogs, listboxes, the combobox of the palette and drag with a keyboard
    alternative. The studio is forms, menus, panels and roving focus that contracts 3 to 5
    of design 2 ask to be accessible; the player's 860 lines of hand-written controls do
    not scale to ten times that. The budget of 500 kilobytes and the offline file concern
    the player, which never loads the studio. Refused: a studio in plain TypeScript, for the
    cost of its accessibility; Lit, whose shadow roots hide ARIA and focus; Solid, Svelte and
    Preact, whose sets of accessible parts are thinner. Tailwind is not adopted: the tokens
    already become CSS variables.
*   **Decision 2. The renderer stays outside React.** The canvas is a `div` React never
    renders into; the runtime and the renderer draw there from an effect, and a drag never
    goes through React's state. React reads coarse state (selection, diagnostics, mode, the
    save state) from the editor's store through `useSyncExternalStore`.
*   **Decision 3. The editor's core is plain TypeScript, apart from React.**
    `packages/editor` holds the history, the selection by path, the tools as pure functions
    from pointer and key events to transactions, and the application of a patch. It is
    tested without a browser.
*   **Decision 4. The compiler runs in a worker and keeps the document.** A WebAssembly
    session holds the source, its tree and its plan, so a transaction does not parse and
    compile the document before it again. The main thread keeps a mirror of the text,
    changed only by the splices the worker returns, the last plan that compiled, the
    diagnostics, the selection and the camera. Offsets at the boundary are UTF-16 units,
    the unit of JavaScript strings.
*   **Decision 5. The code editor is CodeMirror 6.** Its edits are changes of one text, the
    shape of LCL's splices; it has a YAML mode and a lint layer, under MIT, and runs under a
    strict content security policy without workers. Its own history is not loaded: each of
    its changes becomes a `Splice` of the studio's one history, and the splices the worker
    returns for a canvas edit enter it marked so they do not come back. Refused: Monaco,
    megabytes with its own model and undo stack.
*   **Decision 6. Text that does not parse is accepted from the code editor.** Typing goes
    through states that do not parse. A `Splice` sent with `accept_unparsed` changes the
    text, returns its diagnostics and no patch; the canvas keeps the last plan that
    compiled, read only, with a banner that names the line. Operations by path are refused
    while the text does not parse, and the canvas tools say why. This widens design 5,
    decision 4 for splices only.
*   **Decision 7. Autosave writes through `lonely-chart serve`.** The studio is served by
    `serve`, which gains one way to write: `PUT` of a whole document, with `If-Match` of the
    digest last read, written by a temporary file and a rename. It is refused without the
    session's token, from another host or origin, without the header `X-Lonely-Chart: 1`
    and a JSON body (so a page elsewhere needs a preflight that never succeeds), to a path
    that is not a document of the folder or a new `.lcl` name inside it, past 8 MiB, or to
    a link. The studio polls the digest of its document every 1.5 seconds and takes a
    change on disk in as a splice of the history. It writes 1 second after the last edit,
    even when the text does not parse. Refused: the File System Access API, Chromium only;
    server-sent events, which would hold the single loop of `serve`.
*   **Decision 8. The studio travels inside the binary.** `pnpm studio` builds the studio
    into `apps/cli/assets/studio/`, which the binary embeds, and `pnpm studio:check` in
    `make check` refuses an embedded studio that differs from its sources, as
    `pnpm offline:check` does for the player
    ([decision record 11](../decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md)).
    Its page has the policy `default-src 'none'; script-src 'self' 'wasm-unsafe-eval';
    worker-src 'self'; connect-src 'self'; style-src 'self'; img-src 'self' data:;
    frame-ancestors 'none'; base-uri 'none'; form-action 'none'`.

### The look

*   **Decision 9. The chrome steps back so the story leads.** The system fonts of the
    tokens; a type scale of 12, 14, 16, 20 and 24 pixels, controls at 14, help at 16,
    tabular figures for durations; controls 32 pixels high with targets of 24 or more;
    flat panels with a light divider, shadows only on what floats; in the dark theme a
    lighter surface instead of a shadow. One accent, the existing blue, for the main button,
    the selection, focus and the current item; red, amber and green only for diagnostics and
    the save state. Icons are Lucide (ISC), inlined, 20 pixels in the rail and 16 inline,
    each with a tooltip of its label and key; the main actions are words ("Play", "Add
    scene"). This answers design 2, question 1.
*   **Decision 10. Selection never looks like a spotlight.** Both were the same blue
    (`color.focus` and `color.accent`). A selection is a 1-pixel outline 4 pixels outside
    the shape with eight square handles, in a new token `color.selection`; a spotlight keeps
    its thick border in `color.spotlight`. Weight and shape tell them apart, not only hue.
    New tokens: `color.selection`, `color.spotlight`, `color.guide`, `color.divider`,
    `color.status.danger`, `.warning`, `.success`, with the type scale, spacing, radius,
    elevation and motion, each pair in the contrast tables.

### The regions and the keyboard

*   **Decision 11. The regions of design 2, contract 3, sized for 1280 by 800.** Top bar 48
    pixels: all stories, the story and the view, the modes that are built, the save state
    ("Saved", "Saving", "Not saved" with Retry), the number of problems, "Search or run a
    command", and a split Play (this scene, or present from the start). Tool rail 48. The
    inspector 288, resizable from 240 to 400. The storyboard 136, with the row of actions on
    demand; 216 at 1920 by 1080. The asset drawer 300 over the canvas. The code editor
    splits the canvas. Each divider is a WAI window splitter: arrows resize, Enter folds,
    and sizes are kept.
*   **Decision 12. Three layers of keys.** Everywhere: Ctrl or Cmd with K (palette), Z, Shift
    Z and Y, S (says "Saved"), Enter (play from this scene), Shift Enter (present), `\`
    (panels), D, G and Shift G; F6 and Shift F6 move between regions. Single keys only while
    the canvas or the storyboard has the focus, with a setting to turn them off (WCAG
    2.1.4): V, H or Space, A, T, Shift I, `?`, the arrows to nudge by 1 and with Shift by 10,
    Tab to the next object, Enter into a group or a text, Shift Enter to the parent, Escape
    to deselect and a second Escape to let Tab leave the canvas. Never taken: Ctrl or Cmd
    with T, N, W, L, the digits, Tab, plus and minus, and Alt Left.
*   **Decision 13. The command palette is a combobox in a dialog.** It finds commands as
    verbs with their keys, objects, scenes, assets and help; recent first; a command that
    cannot apply is hidden, and when typed exactly says why.

### The canvas

*   **Decision 14. A drag edits the value that produced what is seen.** The place an object
    has in the view, or the `to` of the earlier `move` that put it there; the inspector
    names the source ("Position set by Move in You ask for three Pods"). Dragging a box the
    compiler laid out writes its `at`, and the inspector offers "Return to automatic
    layout". A new object added while a scene is selected is revealed in that scene.
*   **Decision 15. A property bound to an expression is locked on its axis.** The drag
    moves only along a free axis, a tooltip says which expression computes the other, and
    the inspector shows it with "Edit the expression" and "Replace with a value". Solving an
    expression from a drag waits.
*   **Decision 16. Snapping and guides.** A grid of 20 scene units shown only while
    dragging; edges and centers snap to other objects within 6 screen pixels, with guides and
    equal gaps in `color.guide`; Ctrl or Cmd held drags without snapping.
*   **Decision 17. Connecting through the whole target.** Four ports appear on hover or
    with A, the whole target highlights as the place to drop, and the drop makes the
    relation and its connector and opens its label. By keyboard: A, then a list "Connect
    Service to", then Enter.
*   **Decision 18. Text is edited in an HTML field over the shape.** No transaction while an
    input method composes; the edit commits at the end of the composition. If the box shows
    the entity's title, the edit changes the title in every view; if the view writes its own
    `text`, the inspector says "This view says it differently" and offers "Use the name
    everywhere". A spike measures input methods and a screen reader before the tool
    ([decision record 5](../decisions/0005-the-editor-is-built-on-the-product-scene-graph.md)).
*   **Decision 19. A diagnostic shows where it is.** A badge on the object, a circle with "!"
    for an error and a triangle for a warning; a count on the storyboard's card; the
    underline in the code; the problems panel. Selecting one selects it everywhere (design 2,
    decision 6). Marks wait 500 milliseconds after typing.

### The story

*   **Decision 20. The storyboard is a filmstrip that branches.** The main path is a row of
    cards; the scenes of a choice sit in a lane under the scene that offers them, and a
    return shows as "then: Every part is a loop". A full graph waits for a session that asks
    for it. This answers design 2, question 2, for the first build; the sessions check it
    with a reading task on Kubernetes Internals.
*   **Decision 21. Actions are added from the object or the scene.** With an object
    selected, the inspector's "In this scene" offers Show it, Put it in the spotlight, Hide
    it, Move it, Change its state and Zoom to it; with nothing selected, it lists the scene's
    actions with their durations and "Add an action" or "Add a choice". Selecting an action
    moves the canvas to the moment after it. A scene is reordered by Space, the arrows and
    Space, each step said aloud.
*   **Decision 22. Three templates and three first steps.** "An order on the web" (a flow),
    "Parts of a whole" (layers and a zoom) and "A process with a decision" (a choice that
    returns), with the golden presentations as examples to copy. A blank canvas shows a
    checklist that ticks itself: add your first thing, connect it to another, make it appear
    in a scene.

## 3. Contracts

*   **Contract 1. The compiler in a worker.** `crates/lcl-wasm` exports a session:
    `open(source, files)` gives the diagnostics and the plan; `apply(transaction)` gives
    the forward splices, the inverse, the diagnostics and the patch, or a refusal;
    `locate(path)` gives a span; `path_at(offset)` gives the innermost path; `describe(path)`
    gives the keys allowed there with their types and which are basic. A diagnostic carries
    the innermost path that holds it. `Transaction`, `Operation`, `Value`, `Refusal`,
    `Patch` and `Change` are in the schema of the compiler's answers, and their TypeScript
    types are generated.
*   **Contract 2. The history.** An entry is `{inverse, selectionBefore, selectionAfter,
    origin}`, `origin` being `canvas`, `code`, `inspector`, `storyboard`, `disk` or later
    `agent`. Typing within 500 milliseconds is one entry; a drag is one entry; undo sends
    the inverse, and the inverse it returns is the redo.
*   **Contract 3. The write of `serve`.** `GET /<token>/api/documents/<path>` gives the text
    and its digest; `PUT` with `If-Match` writes it, answering 412 to a stale digest; the
    refusals of decision 7 each answer 403, 404, 413 or 421 with a message.
*   **Contract 4. The patch in the runtime.** `applyPatch(plan, patch)` replaces the parts
    of a plan by identifier and gives a new plan.

## 4. Build steps

Each is one branch, with its test or fixture first.

1.  **The session of the compiler in WebAssembly** (contract 1, decision 6). Test first:
    the native and the WebAssembly answers are equal for every operation on every fixture,
    and a text with an emoji keeps its UTF-16 offsets.
2.  **The editor's core** (contracts 2 and 4). Test first: random mixes of code splices and
    canvas operations, all undone, give back the original bytes, and redo gives the edit.
3.  **The write of `serve`** (contract 3). Test first: one refusal a defense, a stale
    digest, and fixture 2 saved byte for byte. The threat model's row of the local server
    changes with it.
4.  **The design system** (design 2, build step 3): the tokens of decision 10, the
    components with their states in both themes, in the showroom.
5.  **The shell** (design 2, build step 4): the regions, F6, the states of contract 4, the
    studio served and embedded (decision 8).
6.  **The code editor** (design 2, build step 8, moved forward): CodeMirror, diagnostics,
    selection both ways, autosave, the guide `docs/guide/studio/`.
7.  **The canvas tools** (design 2, build step 5), one branch a group in the order of
    design 2, decision 3; move carries the measure of the drag; text waits for its spike.
8.  **The inspector** (design 2, build step 6), from a fixture of basic properties.
9.  **The storyboard and the action menu** (design 2, build step 7).
10. **The asset drawer** (design 2, build step 9).
11. **The home and the templates** (design 2, build step 10), with `libraries/templates/`.
12. **The same story twice** (design 2, verification 2), and
    [Run the usability sessions](../../operations/run-the-usability-sessions.md) rewritten
    for the built studio.

## 5. Verifications

1.  Native and WebAssembly answers equal for every transaction of every fixture.
2.  The undo property: any history undone gives back the bytes it started from.
3.  A drag at 1,000 entities: the canvas at the frame rate, the transaction within 16
    milliseconds, measured in Chrome, Firefox and Safari where they are available.
4.  One refusal test a defense of the write, run against the binary.
5.  The checks of the studio's page in every state, as the player's are.
6.  A check that `react` and the studio's packages never enter the runtime, the renderer,
    the player or the compiler's package, and that the offline file does not grow.
7.  The same story made on the canvas and in code compiles to the same plan.
8.  The usability sessions, on the built studio, with the measures of the rewritten guide.

## 6. Open questions

*   **Question 1.** Whether a font of the product's own enters, for text measured the same
    on every machine. Answered when a golden presentation shows the gap.
*   **Question 2.** Whether the storyboard becomes a graph. The usability sessions answer.
*   **Question 3.** How a drag solves an expression. Answered with milestone 5, when
    expressions are evaluated.

## 7. What the build changed

*   **2026-12-12.** Step 1 is built
    ([the session](../../verification/2026-12-12-the-session-of-the-compiler-in-webassembly.md)).
    The session gives `open`, `apply`, `locate`, `pathAt` and `source`; `apply` takes
    `acceptUnparsed`, and its answer gives the forward `splices`, the `inverse`, the
    diagnostics and the patch, or a refusal. Three things the contract did not say were
    decided while building: an undo is sent with `acceptUnparsed`, because an inverse is
    made of splices and may put back a text that did not parse; the patch compares with the
    last plan that compiled, so the first transaction that parses again after typing gives
    every change since; and `describe` waits for the inspector of step 8, which is its first
    user. The module grew by 186,910 bytes, 56,216 with gzip.
*   **2026-12-12.** Step 2 is built ([the editor's core](../editor.md)): `packages/editor`
    and `applyPatch` in the runtime. Decided while building: an entry joins the one before
    only when both have the same origin and group, typing being one group with the window of
    500 milliseconds and a gesture another without a window; an edit whose inverse is empty
    adds no entry; and a change on disk enters as the one splice between the two texts. The
    test runs 24 random histories of 25 edits on the real compiler.
*   **2026-12-12.** Step 3 is built
    ([the write of `serve`](../../verification/2026-12-12-the-write-of-serve.md)). Decided
    while building: the digest is the length and the 64-bit FNV-1a hash of the text, with no
    new dependency, because it detects a change and protects nothing; a new document is made
    with `If-None-Match: *`; a body that is not `{"text"}` answers 400; a `GET` of a document
    with `If-None-Match` of its digest answers 304, which the polling of every 1.5 seconds
    uses; and the studio's header is asked of every request of the documents, reads
    included.
*   **2026-12-12.** Step 4 is built ([the design system](../design-system.md)): eleven
    controls on React Aria Components, the tokens of decision 10 in both themes, and the
    controls in the showroom. Decided while building: the tokens become CSS variables named
    by their path, written by `pnpm tokens` and compared by `make check`; tokens the decision
    did not list were needed so that no control writes a raw value, the accent under
    the pointer and pressed, the backgrounds of a quiet control under the pointer, pressed
    and chosen, the floating surface and the veil behind a dialog, and the widths of a menu
    and a dialog with the time of one turn of the saving icon; `color.selection` and
    `color.spotlight` keep the value of the accent in both themes, told apart by weight and
    shape, and the renderer now draws a spotlight in `color.spotlight`; the controls take the
    class prefix `ds-`, apart from the player's `lc-`; and the showroom shows the controls as
    markup rendered in Node when it is built, with a hovered, pressed or focused state shown
    by the attribute React Aria sets, so the showroom loads no React.
*   **2026-12-12.** Step 5 is built ([the shell of the studio](../studio.md),
    [the note](../../verification/2026-12-12-the-shell-of-the-studio.md)): `apps/studio`,
    served by `serve` at `/<secret>/studio/` from the binary, with the top bar and the
    canvas, F6 and Shift F6 between them, and the states of contract 4. Decided while
    building: only the regions that work are shown, so the tool rail, the inspector and the
    storyboard wait for their steps and their splitters with them; the studio follows the
    file and does not write until the code editor of step 6; Play is offered only while the
    file compiles, because the player of `serve` compiles the same file; the read of a
    document gives the files of its folder, at most 10,000, so the compiler in the page
    reports a missing file as the command line does; the compiler's module is built with the
    paths of the machine rewritten, the same bytes from any folder, and is committed with the
    rest of the studio, 697,317 of its 1,147,443 bytes, so a change of the compiler is
    committed with its rebuilt studio, which `make check` asks for; a worker answers only
    the session's four methods; and the one style React Aria inserts is carried by the
    design system's style sheet, its element named in the page, so the policy of decision 8
    stays without `'unsafe-inline'`. The showroom shows the shell in its six states.
*   **2026-12-12.** Step 6 is split in two branches, and its first is built
    ([Edit a document in code](../../guide/studio/edit-a-document-in-code.md),
    [the note](../../verification/2026-12-12-the-code-editor-of-the-studio.md)): CodeMirror
    beside the canvas, the diagnostics underlined, the autosave through `serve` and the
    guide; the selection both ways is the second branch. Decided while building: CodeMirror's
    history is not loaded, and its changes enter the core as splices of origin `code`, so one
    Ctrl Z serves every part of the studio; a change of another origin is held while typing
    waits for the compiler, and an undo or a change from disk waits for the typing, with the
    code read only for that instant; the autosave writes one second after the last edit, or
    at once with Ctrl S, takes a change on disk only while nothing waits to be saved, and
    otherwise holds a conflict that writes nothing until the person keeps their version or
    takes the file's, each a step of undo; a read that comes back during the studio's own
    write is read again; a text that does not parse is saved too, as a text editor would;
    the code opens at 480 pixels, from 280 to 960, and whether it is shown and its width are
    kept in the browser; Tab is left to move the focus, so the code takes no Tab and F6
    leaves it; CodeMirror's rules go to a style sheet adopted by the document, because the
    `<style>` element it inserts is refused by the policy of decision 8; its look is a theme
    of CodeMirror read from the tokens; a long line wraps under its content; and the showroom
    shows the code in a read-only view of the same CodeMirror, nine states of the shell in
    all. The script grew by 120,650 bytes with gzip.
*   **2026-12-12.** Step 6 is built, with its second branch, the selection both ways
    ([the note](../../verification/2026-12-12-the-selection-in-the-studio.md)): the cursor of
    the code selects the appearance, entity or relation it is in, a click on the canvas
    selects the appearance that draws the node and selects its text in the code, and the
    renderer outlines the selection. Decided while building: the selection holds one path,
    and a path of an entity or a relation outlines its node in every view, since such a node
    is keyed by the entity or the relation; a node is looked for in the view on screen first;
    the outline of decision 10 is drawn now, and its eight handles arrive with the resize
    tool of step 7, because a handle that resizes nothing would be a control that does
    nothing; Tab from one object of the canvas to the next arrives with the select tool of
    step 7 as well, and until then the code is the keyboard's way to select; Escape on the
    canvas, or a click on its empty part, lets go; the code selects the span of a selection
    made on the canvas without taking the focus, centered, and is not told it back as a move
    of the cursor; a screen reader hears a selection made on the canvas, and not each move
    of the cursor, which the code already reads; and the active line of the code is
    translucent, since CodeMirror draws a selection under the lines. The showroom shows the
    state "A selection", ten states of the shell in all.
*   **2026-12-12.** The first branch of step 7 is built, select, multiple selection and move
    ([the note](../../verification/2026-12-12-the-move-on-the-canvas.md)): a click selects,
    Shift adds or takes out, Tab and Shift Tab go from object to object in reading order,
    Escape lets go and a second Escape lets Tab leave, a drag moves what is selected, and
    the arrows nudge it by 1 unit, by 10 with Shift. Decided while building: a press becomes
    a drag after 3 pixels on screen, so a click that trembles selects; the drag edits nothing
    until the release, drawing at each frame a copy of the plan with the moved appearances
    placed again, so one drag is one transaction, one step of undo and one save, which
    makes "move carries the measure of the drag" hold by construction; each nudge is a step
    of undo of its own; the place written is rounded to whole scene units; a move with one
    node that cannot move moves nothing, and says why; the second half of decision 14, a
    drag of a box that a `move` of the scene places changing that move's `to`, waits until
    the plan says which action of the text wrote each step, which the storyboard of step 9
    needs as well, and until then such a drag is refused with the way to do it in the code;
    and the selection of the code stays one path, while the canvas selects several. The
    showroom shows the state "Moved", eleven states of the shell in all. The run found that a
    change of the system's theme opened the document again and lost its history, and the
    branch corrects it.
*   **2026-12-12.** The second branch of step 7 is built, resize
    ([the note](../../verification/2026-12-12-the-handles-on-the-canvas.md)): one box
    selected carries the eight handles of decision 10, a handle drags its side or corner
    with the opposite one fixed, Shift on a corner keeps the proportions, and the release
    writes `size`, with `at` when the left or the top side moved. Decided while building: a
    handle is a square of 8 pixels answering the pointer in 24 (WCAG 2.5.8), filled with the
    canvas and stroked in `color.selection`, with the cursor of its direction; the handles
    are drawn only where a handle can resize, so never on several boxes, a group, a line, a
    connector or a turned box, which keeps "no control that does nothing"; a side stops 10
    units from the other; a box automatic layout placed gets its `at` with its `size`, so it
    stays where it stood; the handles have no key, the code and then the inspector of step 8
    being the keyboard's way to a size; and rotation, which the language has (`rotate`),
    waits for its own branch, since its handle and a turned outline are a design of their
    own. The run found that a drag selected the text of the labels, and the branch corrects
    it.
*   **2026-12-12.** The third branch of step 7 is built, rotate
    ([the note](../../verification/2026-12-12-the-turn-on-the-canvas.md)): one box selected
    carries a round handle on a stem 24 pixels above its outline, round where the eight others
    are square so its shape says it does something else; a drag turns the box around its
    center by the angle the pointer turns around it, Shift snaps to 15 degrees, and the
    release writes `rotate` in whole degrees from -179 to 180, or removes it at 0, so a box
    turned back reads as it did. Decided while building: the outline and the handles turn
    with the box; a turned box gets no square handles, a resize along turned axes waiting
    for a story that needs it; a box a scene moves can be turned, since its angle is its own;
    and the round handle has no key, like the square ones.
*   **2026-12-12.** The fourth branch of step 7 is built, delete: Delete or Backspace on the
    canvas removes the appearances selected and the connectors of their view that join a
    box removed. Decided while building, with the reasons: the model's entities and
    relations stay, since another view or an action may name them and a delete on a canvas
    removes a drawing, not a fact; the studio does not guess which references would break,
    it applies the removal with the editor's new `keepValid` and gives the compiler's own
    message when it would add an error, so one rule, the compiler's, says what is whole; and
    the selection empties after it.
*   **2026-12-12.** The fifth branch of step 7 is built, duplicate, copy and paste: Ctrl or
    Cmd with D, C, X and V on the canvas. Decided while building, with the reasons: the
    runtime keys a node by its entity, so a view shows one node for one entity, and a second
    appearance of the same entity would never be drawn; a duplicate therefore copies the
    entity with a fresh id, as IcePanel and Structurizr make a new model element, while a
    paste into a view that does not show the entity yet shows the same one, so cut and paste
    carries a box between views; a scene starts empty and shows what it reveals, so a paste
    ends the scene on screen with one `reveal` of the copies, the storyboard of step 9 being
    where the moment is chosen; a copy holds the text the document writes, comments of the
    item aside, so the copy keeps every key; and connectors and groups are not copied alone.
*   **2026-12-12.** The sixth branch of step 7 is built, group: Ctrl G and Ctrl Shift G.
    Decided while building, with the reasons: a group is written before its first member,
    since design 6 draws each node at its place in the list and the frame belongs under its
    members; it is revealed at the end of the scene, since a frame is drawn only once
    revealed; an ungroup asks the compiler, through `pathAt`, which path holds each place
    the text names the group, and rewrites only targets of actions that stand for a group
    and its members alike and the `members` of an outer group, never a word in a comment or
    a text; and a `move` of the group is refused, since its `to` places the members' bounds
    and would mean something else for each member.
*   **2026-12-12.** The seventh branch of step 7 is built, connect
    ([the note](../../verification/2026-12-12-the-connection-on-the-canvas.md)). Decided while
    building, with the reasons: the ports stand 14 pixels outside the outline, beyond the
    handles, and a box showing its ports hides its handles, so no two targets overlap; the
    ports stay while the pointer is on one, even where it stands over a neighbor, which a run
    in Chrome found when 30 units separated two layers; a connection draws a relation of the
    model the view does not draw yet before it makes a new one, as a paste shows an entity
    the view does not show; the connector is revealed at the end of the scene, as a paste
    is; the list of A is a menu of the design system over the canvas, the first box focused;
    and the label opens nowhere yet, since text is edited on the canvas with decision 18.
*   **2026-12-12.** The eighth branch of step 7 is built, edit text, after its spike
    ([the note](../../verification/2026-12-12-editing-text-on-the-canvas.md)), whose code is
    the tool. Decided while building, with the reasons: the field is a single-line HTML
    input, the platform's own, so input methods and screen readers work as in any page; it
    takes the box's place at the size of its label, which the renderer now gives as a
    function both share; the edit is one transaction at its end, never while composing,
    which keeps one step of undo; the field keeps its keys, so Ctrl Z undoes typing and not
    the document; the words of a connector are its relation's label; and a double click
    finds the box under its point, since the press captured the pointer. The inspector's
    "This view says it differently" waits for the inspector of step 8.
*   **2026-12-12.** The ninth branch of step 7 is built, snapping and guides
    ([the note](../../verification/2026-12-12-snapping-on-the-canvas.md)). Decided while
    building, with the reasons: each axis snaps on its own, so a box can align across and
    keep the grid down; the nearest of all edges, centers and equal gaps wins, and the
    guides then show every edge and center the box shares, joined into one line across the
    boxes on it, since several coincidences at once are what a stack is; a gap counts only
    between neighbors, after a run in Chrome drew a guide for every pair of a stack of seven
    layers; the grid is dots, light behind the boxes, since lines every 8 pixels compete with
    the content; Ctrl or Cmd hides grid and guides with the snap; the ports of the box under
    the pointer hide during a move. A resize does not snap yet.
*   **2026-12-12.** The tenth branch of step 7 is built, align and distribute
    ([the note](../../verification/2026-12-12-align-and-distribute-on-the-canvas.md)).
    Decided while building, as decision 12 leaves their keys open: Alt with A, H, D, W, V
    and S aligns, and Alt Shift with H and V distributes, the keys Figma and Penpot give
    them, so a person who knows a design tool finds them; they are read from the physical
    key, since Option on a Mac changes the character, and are taken only while the canvas
    has the focus. Alignment is on the box around the selection, the default of those
    tools; distribution keeps the two boxes at the ends and equalizes the gaps. The command
    palette and the inspector show these commands when they are built.
*   **2026-12-12.** The eleventh branch of step 7 is built, pan and zoom, and with it step
    7 ([the note](../../verification/2026-12-12-pan-and-zoom-on-the-canvas.md)). Decided
    while building, with the reasons: the zoom and the pan are the studio's, never the
    document's or the history's, since they change what a person sees and not the story;
    100% is the whole camera of the scene, as the player shows it, so the number reads the
    same on every screen; plus and minus and Shift 1 and Shift 2 are the keys Figma and
    Penpot give these, and decision 12 leaves plus and minus free without Ctrl; the wheel
    pans and Ctrl or a pinch zooms under the pointer, as a trackpad expects; Space held or
    the middle button drags the view; the zoom stays between 25% and 1600%; a readout shows
    only while the scene is zoomed or moved, with the key that takes it back, and the
    status line speaks only the keys, not every step of a wheel. H and V as tools wait for
    the tool rail.
*   **2026-12-12.** Step 8 starts with `describe` in the compiler, its first branch
    ([the reference](../../reference/compiler.md#compilerdescribe)). Decided while
    building, with the reasons: the mark `basic` lives on each key of the schema of the
    language, beside its type, so validation, completion and the inspector read one
    definition; the basic keys of an appearance are the six a person sets on a canvas
    (`shape`, `at`, `size`, `text`, `fill`, `stroke`), those of an entity its `title` and
    `description`, and a part with no basic key shows its keys in the canonical order; the
    value is the text the document writes, not a value compiled, so an inspector shows what
    the code shows; and a group answers with the keys of a group only. The module grew by
    5,834 bytes, 1,763 with gzip.
*   **2026-12-12.** The inspector of step 8 is built
    ([the note](../../verification/2026-12-12-the-inspector.md)). Decided while building,
    with the reasons: with nothing selected it shows the scene, as design 2 says, and with
    several things it says so and shows no field, since one field cannot hold several
    values; a box shows its appearance under "In this view" and its entity or relation under
    "Transport, in every view", so a person sees which edit reaches every view; a field
    writes on Enter or when the focus leaves it, never on each key, so the history holds one
    entry an edit, and Escape puts back the value; an edit goes with `keepValid`, so the
    compiler's refusal stays under the field and nothing changes; a choice is React Aria's
    `Select`, a new control of the design system, with "(not set)" for an optional key; an
    identifier's edit is a `rename` everywhere and the selection follows it; a list or a
    mapping is changed in the code, which **Show in the code** opens; an empty field says
    what is used instead, the name or the theme; "Use the name everywhere" (decision 18) and
    "Return to automatic layout" (decision 14) are built as shortcuts above the fields. The
    source of a position, the lock of an expression (decision 15) and "In this scene"
    (decision 21) wait for the storyboard. The studio's script grew by 67,091 bytes, 19,945
    with gzip, mostly for the collections of the `Select`, which the palette shares.
*   **2026-12-12.** The first part of step 9, the storyboard, is built
    ([the note](../../verification/2026-12-12-the-storyboard.md)). Decided while building,
    with the reasons: the cards follow the order the story is written in, the order the
    player plays when no choice is made, and the lanes of a choice (decision 20) come in their
    own branch, since the OSI Model, the first golden presentation, has none; a card counts
    the plan's steps, not the text's actions, because a `wait` shows nothing; the scene on
    screen is the studio's state, like the zoom, so choosing a card writes nothing and a
    document never records where it was looked at; the canvas draws a later scene at the end
    of the path a viewer takes to it, the runtime's `pathTo`, so a box an earlier `move`
    placed stands where the player shows it, and the drag of such a box is refused naming the
    scene of the `move`; choosing a scene lets go of the selection, whose boxes may not be in
    the new scene; a card is a WAI-ARIA option of a list box across, the arrows choosing as
    they do in a list, Space picking up and putting down as decision 21 says, with Escape to
    cancel, nothing written until the card is put down, and the drop one `move` transaction
    of origin `storyboard` sent with `keepValid`; the inspector's empty **View** of a scene
    says the view the scene starts in. "In this scene" (decision 21) waits for the plan to say
    which action of the text wrote each step. The studio's script grew by 7,691 bytes, 2,314
    with gzip.
*   **2026-12-12.** The plan says which action of the text wrote each step: a step's
    `source` is the path of its action, as a transaction names it, the same path `locate`
    finds, so the studio needs no second walk of the text. The path follows the way a group
    is written, `together/#1` for the list alone and `together/actions/#1` with the key, since
    a transaction must name what the text holds. It is optional in the schema because the
    animation engine stages steps that no text wrote; the compiler always writes it. A test
    locates the source of every step of every valid fixture and golden presentation, 232
    steps, and finds there the action of the step's name. This opens "In this scene"
    (decision 21) and the second half of decision 14, a drag that changes the `to` of the
    `move` that placed a box.
*   **2026-12-12.** The first half of decision 21 is built
    ([the note](../../verification/2026-12-12-the-moments-of-a-scene.md)): with nothing
    selected, "In this scene" lists the actions of the scene, one row a step with a `source`,
    in the order of the timeline, said with the names a viewer reads, and "The end of the
    scene" last, chosen at first. Decided while building, with the reasons: a moment is the
    end of an action, the time after it, since "the moment after it" is what decision 21
    says and the end of a step is a state the runtime draws exactly; a `wait` has no row,
    being time; choosing a moment selects the action's text in the code without moving the
    focus, so the arrows keep stepping; the moment is the studio's state, like the scene and
    the zoom, so it writes nothing, goes back to the end with another scene, and stays when
    a box is selected; the list box follows the selection with the focus, as the storyboard
    does. "Add an action", "Add a choice" and the actions offered for a selected box are the
    second half.
*   **2026-12-12.** The second half of decision 14 is built
    ([the note](../../verification/2026-12-12-the-drag-of-a-moved-box.md)): a drag of a box
    that a `move` places changes that move's `to`, found by the step's `source`. Decided
    while building, with the reasons: the move that counts is the last one that places the
    box by the moment shown, in the scene on screen among the steps started before it, or
    in the scenes on the way there, the latest first, because that is the value that
    produced the place seen; a moment that falls inside a move refuses the drag, since a
    place in the middle of a motion is no value of the document; a move of several targets
    or of a group is refused, since changing its `to` would carry the others; the resize of
    such a box is refused at that moment, since its size is the appearance's but its place
    is the move's, and a resize from the left or the top writes both; the inspector keeps
    the appearance's Position and says above the fields where the move puts the box, with a
    working "Show the move", rather than showing a place it would not write; after the drop
    the code selects the move that changed.
*   **2026-12-12.** The actions of decision 21 are added from the inspector
    ([the note](../../verification/2026-12-12-adding-an-action.md)): with one box selected,
    "In this scene" offers Show it or Hide it, Put it in the spotlight, Move it, Change its
    state and Zoom to it; with nothing selected, Wait 1 second and Zoom out to the whole
    view. Decided while building, with the reasons: a new action goes after the item that
    holds the moment shown, a group counting as one, so it plays where the person is
    looking and a group is never split; Show it and Hide it are one button that follows what
    is seen at that moment, so no button adds what changes nothing; Move it ends where the
    box stands, so it changes nothing until a drag gives it its `to`, which decision 14 now
    writes; Change its state goes to the next state of the component, the change people
    make most, and wraps around; the moment then becomes the new action, so its effect is
    on screen; the edit keeps the document valid or is refused with the reason. "Add a
    choice" waits for the lanes of a choice (decision 20), and with several boxes nothing is
    offered.
*   **2026-12-12.** Decision 20 is built
    ([the note](../../verification/2026-12-12-the-lanes-of-a-choice.md)): the row of the
    storyboard is the main path, and each other way of a choice is a lane under the scene
    that offers it, ending with "then: <scene>". Decided while building, with the reasons:
    the main path goes on at a choice to the scene every other choice reaches, the "Continue"
    of Kubernetes Internals, otherwise to the last choice, because the way the others come
    back to is the spine of the story; a lane follows the first `next` of its scenes, one
    level deep, since the goldens need no more and a full graph waits for a session that
    asks for it; the cards stay one list box, the lanes placed on a grid, so a screen reader
    meets every scene in one list and its name says the choice and the return; the arrows
    down and up go between the row and the lanes, as the arrows left and right go along
    them; a card keeps its number in the order written, and a scene of the row moves to its
    place in that order, while a scene of a lane follows its choice and is not moved by the
    keyboard; the choice's words use the accent color, measured at 5.59:1 and 7.63:1, with
    the dashed border so the lane never rests on color alone. "Add a choice" is the next
    step.
*   **2026-12-12.** "Add a choice" completes decision 21
    ([the note](../../verification/2026-12-12-adding-a-choice.md)). Decided while building,
    with the reasons: a choice needs a place to lead, so it adds a new scene, Another way,
    written right after the scene, that returns to the scene's way on, which keeps the main
    path whole and shows at once as a lane; a scene with no choice gains Continue beside it,
    since a single choice would replace the way on rather than add one; the words are fixed,
    Continue and Another way, and changed in the code, because a form in the inspector for
    two labels would ask before showing; a written `next` is removed, since choices say
    where the scene leads; the end of the story refuses, having no way on; a scene of a
    generated layer, whose steps no text of the file wrote, offers no action and says to
    tell the story in a scene of the author's own, as the session building layers
    suggested.
*   **2026-12-12.** The first half of build step 10: a document can place an asset
    ([decision record 35](../decisions/0035-a-document-places-an-asset-of-an-imported-set.md),
    [the note](../../verification/2026-12-12-assets-on-a-canvas.md)). The drawer needs something to write, and the
    language had no key for an asset, so the key came first, decided after an independent
    review: a document imports a set with `assets:` and draws a box with `asset:
    <alias>.<id>`, the official sets are compiled into the compiler, and the plan carries each
    drawing once as paths of `M`, `L`, `C` and `Z`, which the renderer fits into the box in the
    color of the stroke or the theme. The drawer itself, which searches the sets and writes
    the import and the appearance, is the second half.
*   **2026-12-12.** The second half of build step 10: the asset drawer
    ([Place an asset from the drawer](../../guide/studio/place-an-asset-from-the-drawer.md),
    [the note](../../verification/2026-12-12-the-asset-drawer.md)). Decided by an agent under
    the owner's instruction, each a two-way door, as the independent review of the first half
    recommended: **Assets** in the top bar opens a panel of 300 pixels over the left of the
    canvas rather than a fourth region, so the canvas keeps its size while it is closed; a
    search keeps the drawings that have a word beginning with each word typed; a press places
    a drawing at the free place nearest the middle of the view, so it covers no box, and a
    drag at the point where it is let go; a placement is one transaction that adds the import
    when the set is not imported, the box named after the drawing with its proportions kept,
    and its reveal at the end of the scene, as a paste does. The compiler answers the sets with
    `assetSets`, so the drawer shows the drawings the compiler reads, under the alias the
    document uses. The inspector of a box drawn by an asset shows **Asset** first and no shape
    or fill. Building it showed that a patch did not carry the plan's tables, so a drawing
    placed for the first time was drawn as a plain box: a change of the repositories, the
    evidence or the assets now sends the whole plan.
*   **2026-12-12.** The first part of build step 11: the home page and the templates
    ([Start a story from the home page](../../guide/studio/start-a-story-from-the-home-page.md),
    [the note](../../verification/2026-12-12-the-home-page.md)). Decided by an agent under the
    owner's instruction, after an independent review that compared Figma, Miro, Keynote,
    tldraw and Excalidraw, each a two-way door: the home page is the studio's page without
    `?path=`, not the list of `serve`, so creating needs no second page in Rust; `serve`
    prints its address and its list links to it. Creation keeps a dialog with one field,
    the title, focused, the file it names shown under it and Enter to create, because the
    studio renames no file, so the title is the only moment to choose the name. A card shows
    the end of a scene its manifest names, drawn by the canvas's renderer and framed on what
    it draws, so a newcomer recognizes a template by its picture. The four templates are
    `libraries/templates/`, the blank one first, retitled by the compiler; `serve` makes a new
    document by a hard link so that a file that appeared at the name is kept, and the page
    tries the next name. Left for the second part, with the review's reasons: a general
    command that adds a box, which the blank canvas needs before the first steps of decision
    22 can be ticked, and the checklist itself; import of a package and a prompt stay out.
*   **2026-12-12.** The second part of build step 11 begins: **Add a box** and **Add a
    scene** ([the note](../../verification/2026-12-12-add-a-box-and-a-scene.md)). Decided by an agent under the
    owner's instruction, each a two-way door. A box is an entity of the model with a
    rectangle in the view, so it can be connected and renamed everywhere, put at the free
    place nearest the middle and revealed at the end of the scene, as a placement from the
    drawer is. Its key is R, the rectangle of Figma, Excalidraw and tldraw, a single key that
    acts only while the canvas has the focus, as A does; decision 12 named no key for a box.
    The top bar offers **Add a box** whenever a scene is on screen, so it is not hidden
    behind a key. A scene goes after the scene on screen, in block style, and takes over a
    `next` it writes; after a choice it is refused, since the choice says where the story
    goes. The run found two faults, corrected in the same branch: an `add` into an empty `[]`
    wrote a pair that does not parse inside brackets, so a placement on the blank template
    was refused, and `serve` refused an empty folder, so the home page could not start a
    first story. The first steps of decision 22 are the next part: their third step, "make
    it appear in a scene", is now something a person can do on the canvas, with **Add a
    scene** then **Add a box**.
*   **2026-12-12.** Build step 11 is complete with the first steps of decision 22
    ([the note](../../verification/2026-12-12-the-first-steps.md)). Decided by an agent under the owner's
    instruction, each a two-way door. The checklist is ticked from the plan alone, so the code
    and an undo tick and untick it as the canvas does. It is offered only to a document whose
    views showed nothing when first opened, so an author opening a finished story, or a
    template without a connection, is not told what to do. The third step counts a reveal in
    a scene after the first, since every box added to the first scene is revealed there: it
    teaches that a story moves from scene to scene. The list stands over the top right of the
    canvas, clear of the drawer on the left and the zoom at the bottom right, folds to one
    button rather than vanishing, is hidden while the document has an error, and is kept by
    document in the browser, the 50 most recent.
*   **2026-12-12.** Build step 12 is done
    ([the note](../../verification/2026-12-12-the-same-story-twice.md)): How tea is made, made on the canvas and
    written in code, compiles to the same plan, and
    [Run the usability sessions](../../operations/run-the-usability-sessions.md) is
    rewritten for the built studio, with six tasks and a folder and a browser profile for
    each person. Decided by an agent under the owner's instruction, each a two-way door.
    **Add a box** writes no `text`, so the box says its thing's title and the words typed
    on it name the thing, by decision 18; a box that said its own words kept the thing as
    Box 2 in the player and in the list of A. The canvas takes the focus after **Add a
    box**, so the Enter and the A of its message work. The selection and the scene on
    screen follow a new identifier. The sessions keep the filmstrip of decision 20 for every
    person and check it with a reading task on Kubernetes Internals, task 6, rather than
    half the people on a graph, which is not built. Every build step of this design is
    done; what the sessions find enters as corrections.
*   **2026-12-12.** The home page opens a bundle, the way "package" of design 2, contract 1
    ([the note](../../verification/2026-12-12-a-bundle-opened-in-the-studio.md)). Decided by an agent under the owner's
    instruction, each a two-way door. `serve` imports it, not the page: the checks of
    `lcl-package` stay in one place, in Rust, and the page does not carry the reader of
    archives. The bundle goes into a folder `serve` makes new, named after the file, the
    next free `-2` when it is taken, because a bundle's `document.lcl` would collide with any
    other bundle's; an import never writes over anything. The limit is 8 MiB, the body
    `serve` reads, which holds every bundle of the goldens many times over; a larger one is
    unpacked by the command. The bundle of a library is refused here, since it goes into the
    folder of a story, which the home page does not choose. The report is a dialog with
    "What came in" and "What did not", the words of contract 1, and **Open in the studio**.
*   **2026-12-13.** The inspector shows and takes each value in the document's own spelling
    ([the note](../../verification/2026-12-13-the-inspector-in-the-spelling-of-the-document.md)),
    the last piece of [decision record 43](../decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)
    left to the studio. Decided by an agent under the owner's instruction, each a two-way
    door. Contract 1's `describe` gives a value as the document writes it, the text of the
    attribute in XML with its references replaced, since that is what the author reads in
    the code beside it; it adds the spelling and an example of the type in it, from the same
    function that writes the hints of the schema's diagnostics, so the help and the errors
    cannot disagree. A new kind of value, `written`, carries back what was typed, read by
    the type of the field at the path; `source` keeps meaning YAML, so the other edits of
    the studio did not change. The action chosen in "In this scene" (decision 21) shows its
    own fields, every key basic since an action has few, below the list so that choosing a
    row never moves the rows under it: its targets, its point and its duration had no other
    field. Setting a key of an action written short makes it the full form. A list of names
    is one field, as XML writes it in one attribute; a list of parts stays in the code.
