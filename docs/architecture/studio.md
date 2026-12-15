---
title: "The shell of the studio"
type: concept
area: architecture
date: 2026-12-12
summary: "How the studio is put together: a React page over the editor's core, the code in CodeMirror, the compiler in a worker, the canvas, and the autosave through serve, all carried in the binary."
---

# The shell of the studio

The studio is a page that `lonely-chart serve` carries inside the binary. Its shell is the
frame every later part of the studio goes into: the regions, the keys between them, the
states of each surface, and the way a document reaches the page and comes back. This page
explains its parts, the rules they keep and why, as they are after
[design 10](designs/10-the-studio.md), build step 6, the code editor.

## The idea

One document is open at a time. The page reads it from `serve`, gives it to the compiler in a
worker, and shows the answer: the plan on the canvas, the diagnostics in the count of
problems. The editor's core keeps the text, the last plan and the history between them, so
the interface only shows its state. The text changes in two places: in the studio's code,
whose changes go to the core and are written through `serve` a second later, and on disk,
saved by another editor, which the page reads again every 1.5 seconds. When the canvas tools
arrive, they will change the same state through the same core.

## The parts

```mermaid
flowchart LR
    subgraph binary["lonely-chart serve (the binary)"]
        files["apps/cli/assets/studio/<br/>page, script, style, worker, module"]
        api["/api/documents/"]
        bundles["/api/bundles/"]
        proposals["/api/proposals/"]
    end
    home["the home page<br/>apps/studio, without ?path="]
    templates["libraries/templates/<br/>carried in the script"]
    subgraph page["the studio's page"]
        shell["React shell<br/>apps/studio"]
        code["the code<br/>CodeMirror"]
        core["the editor's core<br/>packages/editor"]
        canvas["the canvas<br/>runtime + renderer"]
        inspector["the inspector"]
        storyboard["the storyboard"]
        review["the proposals"]
    end
    worker["the worker<br/>crates/lcl-wasm"]
    disk[("the folder")]
    files -- "served under the secret" --> page
    files -- "served under the secret" --> home
    templates -- "texts" --> home
    api -- "the list of documents" --> home
    home -- "PUT a new document,<br/>If-None-Match: *" --> api
    home -- "open, apply:<br/>the title into the template" --> worker
    home -- "opens the new document" --> page
    home -- "POST a bundle" --> bundles
    bundles -- "checked whole, then<br/>written into a new folder" --> disk
    api -- "text, version, files, texts" --> core
    shell -- "PUT the text, If-Match" --> api
    disk <-- "read and written" --> api
    code -- "splices, origin code" --> core
    core -- "splices of other origins,<br/>diagnostics" --> code
    core -- "open, apply, locate,<br/>pathAt, describe" --> worker
    worker -- "diagnostics, plan, splices" --> core
    core -- "state" --> shell
    shell -- "plan, scene, tokens" --> canvas
    shell -- "the parts of the selection,<br/>what describe gave" --> inspector
    inspector -- "an edit, origin inspector" --> core
    shell -- "the plan, the diagnostics" --> storyboard
    storyboard -- "the scene chosen" --> shell
    storyboard -- "a move of a scene,<br/>origin storyboard" --> core
    disk -- "proposals/ an agent wrote" --> proposals
    proposals -- "each with its state<br/>and difference" --> review
    review -- "POST Accept, by name" --> proposals
    proposals -- "the document written,<br/>read again by the core" --> disk
```

Key: a box is a part, the box around parts is where they run, the cylinder is the folder on
disk, and an arrow says what goes from one part to another. The diagram shows that the page
talks only to the `serve` it came from, and that the compiler talks only to the editor's core
and, before a document is open, to the home page, which retitles a template with it. A
proposal of an agent never passes through the core: `serve` writes the file when the person
accepts it, and the core takes the new text in as any change on disk.

| Part | What it is responsible for |
|---|---|
| The React shell, `apps/studio` | The regions, the states of contract 4 of [design 2](designs/02-the-studio-and-the-player.md), the keys F6 and Shift F6, the command palette, whose commands `apps/studio/src/commands.ts` lists and ranks from what the shell and the canvas can do now, and the controls, all from [the design system](design-system.md) |
| The code, `apps/studio/src/code.ts` | CodeMirror 6 with no history of its own: it sends what is typed and where the cursor is to the core, and shows what the core says, the text, the diagnostics and the selection |
| The autosave, `apps/studio/src/save.ts` | When to write, what to do with a change on disk, and the conflict between the two; it writes through `serve` with the digest it last saw |
| [The editor's core](editor.md), `packages/editor` | The text, the last plan that compiled, the diagnostics, the history; typing enters it with origin `code`, a change on disk as one entry with origin `disk` |
| The worker | The compiler in WebAssembly, holding the open document ([compile in the browser](../guide/language/compile-in-the-browser.md)) |
| The inspector, `apps/studio/src/inspector.ts`, `inspector-panel.tsx`, `moments.ts` and `scene-actions.ts` | The properties of what is selected, or of the scene and the action chosen in it, as the compiler's `describe` gives them in the document's spelling, the basic keys first; each field's edit is a transaction of origin `inspector`; with nothing selected, "In this scene" lists the actions of the scene from the steps of the plan and their `source`, and chooses the moment the canvas shows, and adds an action after that moment ([Change properties in the inspector](../guide/studio/change-properties-in-the-inspector.md)) |
| The storyboard, `apps/studio/src/storyboard.ts` and `storyboard-panel.tsx` | The scenes of the story as cards read from the plan, the problems of each, the scene the canvas shows, and a scene moved by the keyboard as a transaction of origin `storyboard` ([Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md)) |
| The canvas | The runtime computes the frame at the end of the scene the storyboard chose, after the scenes a viewer passes through to reach it, and the renderer draws it into an SVG that React never renders into, with a thin outline around what is selected; a click names the node under it. The runtime routes each connector, through its bends and around the boxes in its way (`packages/visual-runtime/src/route.ts`), so the player and the studio draw the same line |
| The proposals, `apps/studio/src/proposals.ts` and `proposals-panel.tsx` | What an agent proposed for the open document, read every 1.5 seconds: a banner, a dialog with each difference, and **Accept** while nothing is unsaved ([Work with an agent](../guide/repository/work-with-an-agent.md#in-the-studio)) |
| `serve` | The five files of the studio, under their policy, and the document's text, digest, version, folder and the texts of the files it reads, such as a Mermaid file, and the proposals of a document, accepted by the checks of `lonely-chart apply` ([Commands, `serve`](../reference/commands.md#serve)) |

## The rules

*   **React stays out of the canvas** ([design 10](designs/10-the-studio.md), decision 2).
    The canvas is a `div` React renders once; the renderer owns the SVG inside it. The scene
    graph changes many times a second while dragging, and React's reconciliation would add
    nothing but work. React also stays out of the runtime, the renderer, the player and the
    compiler's package, which a test of the player checks.
*   **The compiler runs in a worker, and only the session's methods cross**
    (decision 4). A request names `open`, `apply`, `locate`, `pathAt` or `describe`; any other name is
    answered with an error, so a message cannot reach the rest of the module. The page never
    waits on a compilation.
*   **One text, one history** (design 10, contract 2). The core holds the text; the code
    holds a copy that it keeps equal. CodeMirror's own history is not loaded, so Ctrl Z
    always undoes the last change of the document, made in the code, on disk or on the
    canvas. Each change of the code goes to the core as splices; each change of another
    origin comes back as splices and is put in the code, marked so that it is not sent back.
    While typing waits for the compiler, a change that comes back is held, and the code is
    brought equal to the core when the typing has drained; an undo or a change from disk
    waits for the typing too, and the code takes no key meanwhile.
*   **One selection, kept as paths** (design 2, decision 6). The editor's core keeps what is
    selected as paths of the document, such as `views/stack/appearances/transport`, so the
    selection outlives a redraw and enters the history with each edit. The code and the
    canvas only translate: the cursor's place becomes the innermost path through the
    compiler's `pathAt`, cut to the appearance, entity or relation that holds it; a node of
    the canvas becomes the path of the appearance that draws it, looked for in the view on
    screen first; and a path becomes the keys the renderer outlines and, through `locate`,
    the span the code selects (`apps/studio/src/selection.ts`). A selection the studio
    shows in the code is marked so that it does not come back as a move of the cursor.
*   **A story starts from a template the compiler retitles** (design 10, decision 22 and
    build step 11). The home page, the studio's page without a document, carries the texts
    of `libraries/templates/`. Create asks the compiler to set the title, the identifier and
    the story's title in the template, so the new file is in the canonical form with the
    template's comments, and writes it through `serve` with `If-None-Match: *`; `serve` gives
    the name by a hard link, so a file that appeared at it is never replaced, and the page
    tries the next name. Its pictures are the end of a scene of each template, drawn by the
    canvas's own renderer, so they follow the theme and cannot drift from the template.
*   **A bundle comes in whole, into a folder of its own** (design 2, contract 1). The home
    page sends the bytes of a `.lcpkg` to `serve`, which checks the archive with the checks
    `unpack` uses before it writes a byte and writes only into a folder it has just made,
    so an import never changes a file that was there. The report answers what came in and
    what did not, as contract 1 asks; the compiler in the page is not used, since the
    checks are in `lcl-package`, which the page does not carry.
*   **A drag edits the value that produced what is seen** (decision 14). A box on the canvas
    stands at the `at` of its appearance, or where automatic layout put it, so a move writes
    that `at`, which a box laid out gains; when a `move` of the story placed it by the
    moment shown, the drag writes the `to` of that move instead, found through the step's
    `source`, and the appearance keeps its `at`. A drag edits nothing while it goes on: the canvas
    draws, at each frame, a copy of the plan with the moved appearances placed again, which
    costs the runtime and the renderer a fraction of a millisecond, and the release is one
    transaction, so one step of undo and one save. A group has no place of its own, so a
    drag of its frame moves its members. A handle follows the same rule for the size: it
    writes `size`, and `at` when the left or the top side moves; the round handle writes
    `rotate`, and removes it at 0 degrees, so a box turned back reads as it did. A handle of
    the route of a connector writes what draws the route: a bend its `via`, an end the
    relation's `from` or `to` and the fixed side, so the elbow the player draws and the one
    the canvas shows are one, computed by the same `connect` of the runtime
    (`apps/studio/src/route.ts`). What a drag cannot honestly change is refused with its
    reason, never moved for show: a connector dragged by its line, which follows its boxes;
    a part of a view drawn from a Mermaid file; a box in the middle
    of a `move`, or carried by a move of several targets; and a place written as an
    expression (`apps/studio/src/move.ts`).
*   **The inspector asks the compiler, and knows no key by heart** (design 2, decision 4).
    Which keys a part may hold, their types, which are basic and their values come from
    `describe`, which reads the schema that checks the document, so a key added to the
    language shows in the inspector with no change to the studio. A field shows the value
    as the text writes it, in the text's own spelling, `760, 490` in XML and `[760, 490]`
    in YAML, not as the plan computed it, so the inspector and the code always agree, and
    it sends what was typed back as a `written` value in the same spelling; an empty field
    says what is used instead, the name or the theme. An edit is a
    `set`, a `remove` or a `rename`, sent with `keepValid`, so a value that would add an
    error is refused with the compiler's words and changes nothing. A key that holds parts
    is a list of the items `describe` gives: a button moves, copies or removes one item by
    its path, an item opened shows its own fields, and **Edit as text** sends the whole key
    as its element of XML or its lines of YAML, a `written` value the compiler reads as the
    reader of a document does.
*   **The canvas never leaves the document broken, and the compiler says what broken is.**
    Delete removes a drawing, the appearances and the connectors that would join nothing,
    never a fact of the model. It does not guess which references would break: it applies
    the removal with the editor's `keepValid`, which undoes an edit that adds an error and
    gives the compiler's message, so the canvas and the compiler can never disagree on what
    is whole (`apps/studio/src/delete.ts`).
*   **What is put on the canvas is seen on the canvas.** A view draws one node for one
    entity, because the runtime keys a node by its entity so that a morph can follow it; a
    copy that would be a second node of the same entity in one view is a new entity instead.
    A scene shows only what it reveals, so a paste ends the scene on screen with a `reveal`
    of the copies; the storyboard is where the moment of an entrance is chosen
    (`apps/studio/src/clipboard.ts`).
*   **The library is the author's, and a copy is what it keeps.** Add to library keeps the
    text a copy takes in the browser's storage, the same for every document, and a placed
    entry is a paste that fits the document it lands in: an entity it lacks comes with its
    box, a set it does not import is imported, and a name it uses is numbered. Replace with an
    asset… changes the drawing of a box and keeps its name, so every connector and action that
    names it still holds (`apps/studio/src/library.ts`, `apps/studio/src/replace.ts`,
    [design 12](designs/12-a-library-and-a-replaced-shape.md)).
*   **A picture is drawn by the renderer, and a mode takes the means away.** Export image
    gives the frame on the canvas, cut to the things it shows, to the same export the player
    uses, so a part saved from the studio looks as it plays. While only viewing, the shell
    passes the canvas a selection without any of its edits, so a gesture has nothing to call,
    and undo waits; a check in each gesture would miss the next one added
    (`apps/studio/src/exporting.ts`, `apps/studio/src/modes.ts`,
    [design 13](designs/13-out-of-the-studio.md)).

    ```mermaid
    flowchart LR
        press["press on a node"] -- "3 pixels or more" --> drag["drag:<br/>the moved plan drawn<br/>at each frame"]
        press -- "less than 3 pixels" --> click["click:<br/>selects"]
        drag -- "release" --> tx["one transaction:<br/>set at, a node"]
        tx --> core["the editor's core:<br/>one entry of undo"]
        core --> code["the code"]
        core --> save["the save, 1 s later"]
    ```

    The diagram follows a press of the pointer from the canvas to the file; each box is a
    step, and each arrow is labeled with what leads to the next.
*   **The scene on screen is the studio's, never the document's.** Which scene the canvas
    shows, and which moment of it, is a choice of the person, kept in the page, like the zoom: choosing a card writes
    nothing, and a document never records where it was looked at. Only a card put down after
    Space writes, one `move` of the scene. The canvas draws a later scene at the end of the
    path a viewer takes to it (`pathTo` of the runtime), so a box a `move` placed in an
    earlier scene stands where the player shows it, and the drag of that box is refused with
    the scene of the `move`.
*   **Nothing is written over a change it did not see** (contract 3). Every write names the
    digest the studio last read, and `serve` answers `412` when the file has another. A
    change on disk is taken in only while the studio has nothing unsaved; otherwise the
    person chooses whose text to keep, and nothing is written until they do. A read that
    comes back during the studio's own write is read again, so its own write is not taken
    for someone else's.
*   **A change on disk is read, not pushed** (decision 7). The page asks every 1.5 seconds,
    naming the last digest, and `serve` answers `304` when nothing changed. Server-sent
    events would hold the single loop of `serve`.
*   **Every surface says what to do.** An empty state names the next action, a loading state
    appears only after 300 milliseconds so a quick open does not flash, and an error state
    says what failed and how to go on (design 2, contract 4).
*   **No control that does nothing.** The handles of a selection are drawn only on a box a
    handle can resize. Only the regions that work are shown, the top bar, the
    code, the canvas, the inspector and the storyboard; Play is shown only while the file compiles, because the player
    compiles the same file, and Retry only after a failed write.
*   **The studio is built from its sources alone** (decision 8). `pnpm studio` builds it with
    fixed file names and the compiler's module with the paths of the machine rewritten, so no
    folder or user name of the machine that built it is inside it, and
    `pnpm studio:check` refuses a committed studio that differs from its sources. The page,
    the scripts and the style sheet are the same bytes on every machine. The module is the
    same bytes only on machines of one platform, because cargo hashes the platform that
    compiles into the names of its symbols, so it carries the SHA-256 of the sources it was
    built from, and the check compares that
    ([the note](../verification/2026-12-12-the-module-across-platforms.md)).
*   **Nothing inline.** The page's policy allows no inline script or style. React Aria's
    one inserted style is carried by the design system's style sheet instead
    ([Design system](../reference/design-system.md#run-under-a-strict-policy)). CodeMirror
    writes its rules through style-mod, which would insert a `<style>` element; the studio
    makes style-mod put the same rules, in the same order, into a style sheet built from
    script and adopted by the document, which the policy allows. Its look is a theme of
    CodeMirror read from the tokens, so one theme serves light and dark.

## What it is not

*   **Not the player.** The player plays a story from its plan, with no compiler; the studio
    holds a document and its compiler. Play leaves the studio for the player of `serve`.
*   **Not the offline file.** The studio runs only under `serve`, which gives it the document
    and saves it; the offline file is one page that needs nothing.
*   **Not yet a full editor of the canvas.** The canvas selects, moves, resizes, turns,
    deletes, copies, pastes, groups, connects, aligns, distributes, edits text, pans and
    zooms, and a move snaps with guides; the style panel over the left of the canvas styles
    what is selected and orders its layers, and the main menu at its top left chooses the
    theme and the background of the canvas; a click on a port adds a connected copy of the
    box, the pad beside the box selected makes from it, and the right button opens a menu of
    what is under the pointer; the corner at the lower left of the canvas zooms, undoes and
    redoes, a minimap shows where the view is while it is zoomed, Ctrl F finds things of the
    scene by their words, Ctrl K opens a palette of every command of the studio, and **?**
    lists every key; the tool Frame draws a container that holds the boxes inside it, a box
    dropped in a container joins it, a container adds a lane under it, the tool Space makes
    room, Ctrl Shift L locks what the canvas should pass by, and **Layers** lists the parts of
    the view; Add to library keeps boxes for any document, and Replace with an asset… draws a
    box with a drawing while its connections stay; **Export image** saves what is selected as a
    PNG or an SVG, Alt Z hides the panels and Alt R only views; the inspector, folded at first, changes every
    property of one thing;
    the storyboard chooses and orders the scenes and shows the lanes of a choice; "In this
    scene" adds actions and choices; the asset drawer, over the left of the canvas, places the
    drawings of the asset sets; the tools over the canvas, in Excalidraw's order and keys,
    with a lock that keeps one in use, add rectangles, diamonds, ellipses, connections,
    straight lines, lines drawn by hand and texts where the canvas is pressed, pan the view
    and erase, and **Add a scene** adds a scene; the home page starts a story from a template,
    and a blank canvas lists its first steps. A line drawn by hand is written as `points`
    from its `at`, so the document keeps the shape and the player draws it as any line, and a
    box or a text places its words by `text-align` and `vertical-align`.

## Related pages

*   [Start a story from the home page](../guide/studio/start-a-story-from-the-home-page.md),
    [Open a document in the studio](../guide/studio/open-a-document-in-the-studio.md),
    [Edit a document in code](../guide/studio/edit-a-document-in-code.md) and
    [Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md)
*   [The studio](../reference/studio.md), the reference of its addresses, files, policy,
    states and keys
*   [The editor's core](editor.md) and [the design system](design-system.md)
*   [Design 10, the studio](designs/10-the-studio.md)

## History

| Date | What changed |
|---|---|
| 2026-12-15 | Export image, the mode without panels and the mode to only view ([design 13](designs/13-out-of-the-studio.md)). |
| 2026-12-15 | The author's library in the browser and a box replaced by a drawing in place, as transactions built from the copy ([design 12](designs/12-a-library-and-a-replaced-shape.md)). |
| 2026-12-15 | Containers and lanes, the tools Frame and Space, the lock and the panel of the layers; the structure is computed from the plan by `apps/studio/src/structure.ts` and written as transactions ([design 11](designs/11-structure-on-the-canvas.md)). |
| 2026-12-14 | The corner of the zoom and the history, the minimap, Find on the canvas, the command palette, built on the palette of the design system, and the dialog of the keys, read from the same tables as the canvas. |
| 2026-12-14 | The handles of the route of a connector write its `via`, its relation's ends and its fixed sides; the runtime routes a connector through its bends and around the boxes in its way. |
| 2026-12-14 | The tools of drawing: Hand, Diamond, Ellipse, Line, Draw, the Eraser and the lock; a copy with Alt and a move kept on one axis with Shift. |
| 2026-12-14 | The connected copy, the pad and the menu of the right button. |
| 2026-12-14 | The style panel and the main menu over the canvas; the inspector folded at first. |
| 2026-12-14 | The proposals of an agent: read from `serve`, reviewed and accepted in a dialog, written by `serve`. |
| 2026-12-13 | The tools over the canvas, Selection, Box, Arrow and Text, in place of **Add a box**; the words of a box placed by `text-align` and `vertical-align`. |
| 2026-12-13 | A key that holds parts is a list of its items, each moved, copied, removed or opened, or the whole edited as text ([the note](../verification/2026-12-13-the-inspector-edits-lists-of-parts.md)). |
| 2026-12-13 | The inspector shows and sends each value in the document's spelling, and the fields of the action chosen ([the note](../verification/2026-12-13-the-inspector-in-the-spelling-of-the-document.md)). |
| 2026-12-12 | A bundle opened on the home page comes in whole, into a folder of its own. |
| 2026-12-12 | The first steps of a blank canvas. |
| 2026-12-12 | **Add a box** and **Add a scene**. |
| 2026-12-12 | The home page, which starts a story from a template the compiler retitles ([Start a story from the home page](../guide/studio/start-a-story-from-the-home-page.md)). |
| 2026-12-12 | The asset drawer, a panel over the canvas opened from the top bar ([Place an asset from the drawer](../guide/studio/place-an-asset-from-the-drawer.md)). |
| 2026-12-12 | "Add a choice" ([the note](../verification/2026-12-12-adding-a-choice.md)). |
| 2026-12-12 | The lanes of a choice in the storyboard ([the note](../verification/2026-12-12-the-lanes-of-a-choice.md)). |
| 2026-12-12 | "In this scene" adds actions ([the note](../verification/2026-12-12-adding-an-action.md)). |
| 2026-12-12 | A drag of a box a move places changes that move's `to` ([the note](../verification/2026-12-12-the-drag-of-a-moved-box.md)). |
| 2026-12-12 | "In this scene" and the moment of a scene ([the note](../verification/2026-12-12-the-moments-of-a-scene.md)). |
| 2026-12-12 | The storyboard, and the rule that the scene on screen is the studio's ([the note](../verification/2026-12-12-the-storyboard.md)). |
| 2026-12-12 | The inspector, and `describe` crossing to the worker ([the note](../verification/2026-12-12-the-inspector.md)). |
| 2026-12-12 | The canvas pans and zooms. |
| 2026-12-12 | The canvas aligns and distributes. |
| 2026-12-12 | A move snaps with guides. |
| 2026-12-12 | The rule that what is put on the canvas is seen on the canvas |
| 2026-12-12 | The rule that the canvas never leaves the document broken, with `keepValid` |
| 2026-12-12 | The round handle writes `rotate`, and removes it at 0 degrees |
| 2026-12-12 | A handle writes the size by the same rule as a drag, and is drawn only where it can resize |
| 2026-12-12 | A drag of the frame of a group moves its members |
| 2026-12-12 | The rule that a drag edits the value that produced what is seen, with its diagram: the canvas moves what is selected |
| 2026-12-12 | One selection, kept as paths, shown by the code and the canvas ([the note](../verification/2026-12-12-the-selection-in-the-studio.md)). |
| 2026-12-12 | The code, in CodeMirror without a history of its own, and the autosave through `serve`, with the rules of one history and of nothing written over an unseen change ([the note](../verification/2026-12-12-the-code-editor-of-the-studio.md)). |
| 2026-12-12 | `serve` gives the studio the texts of the files a document reads ([the note](../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | The module carries the fingerprint of its sources, since its bytes differ from one platform to another ([the note](../verification/2026-12-12-the-module-across-platforms.md)). |
| 2026-12-12 | First written, with the shell of the studio ([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). |
