---
title: "Design 2: The studio and the player"
type: design
area: architecture
number: 2
status: partly-built
date: 2026-12-10
summary: "The specification of the experience: the three surfaces, the flows an author and an audience follow, the first version of the editor, the modes, the design system and accessibility."
---

# Design 2: The studio and the player

*   **Status:** Drafted on 2026-12-10. Built in part on 2026-12-11: build step 2, the
    player, with exploring of entities, and build step 1, the prototype for the sessions.
*   **What works:** The player plays a plan from the repository with the list of scenes,
    pause, seek, choices, reduced motion, the outline, the keyboard, and exploring an entity
    with a return to the moment left ([Play a story](../../guide/player/play-a-story.md)),
    and presents it in full screen as a slide show ([Present a story](../../guide/player/present-a-story.md)).
*   **Owner's request:** Section 2 and section 3 of
    [the master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md):
    "a modern, welcoming, polished web application" that is "approachable for
    non-programmers."
*   **The page for a user:** [Play a story](../../guide/player/play-a-story.md) for the
    player. The page of the studio is written with milestone 2 of
    [the roadmap](../../project/roadmap.md).

The product has three surfaces: the home, the studio where a story is made, and the player
where it is watched and explored. This design gives the flows through them, what the first
editor does and does not do, and how the modes, the themes and accessibility are built.

## 1. Goals

*   **Goal 1.** A person who has never seen LCL makes a three-scene story from a template and
    presents it, without opening the code editor.
*   **Goal 2.** A person who prefers text writes the same story in the code editor and sees
    the canvas follow.
*   **Goal 3.** An audience member leaves the presenter's path, explores, and returns to the
    exact point they left.
*   **Goal 4.** Whatever the canvas shows while editing is what the player shows.
*   **Goal 5.** The player meets WCAG 2.2 AA, and the studio is fully usable from the
    keyboard.

Out of scope for this design: authoring on a phone, real-time collaboration, comments.

## 2. Decisions

**Decision 1. The studio and the player are one application.** The player is the studio with
the editing panels removed and the playback controls shown. This follows from
[decision record 5](../decisions/0005-the-editor-is-built-on-the-product-scene-graph.md) and
gives Goal 4 without extra work. The player is also built alone, as a small bundle for
exported stories.

**Decision 2. Modes are lenses on one document.** A mode chooses which panels are open, which
tools the rail shows and how the canvas behaves. It never converts the document. Selection,
camera and identity survive a change of mode because nothing is reloaded.

| Mode | Panels and tools | Phase |
|---|---|---|
| Whiteboard | Tool rail, asset drawer, free canvas | 1 |
| Presentation | Storyboard, scene actions, presenter notes, play | 1 |
| Architecture | Model tree, relations, notation palettes, automatic layout | 1 and 2 |
| Documentation | Text column with embedded scenes | 3 |
| Learning | Objectives, questions, checkpoints, linter findings | 3 |
| Simulation and replay | Clock controls, signals, datasets | 3 |

**Decision 3. The first editor does a short list well.** Milestone 2 ships: select, multiple
selection, move, resize, rotate, delete, duplicate, copy and paste, group, connect two
objects through ports, edit text in place, snap to grid and to other objects, align and
distribute, undo and redo, pan and zoom, drag from the asset drawer, edit properties in the
inspector, reorder scenes, add an action to a scene from a menu. It does not ship: freehand
drawing, a pen tool for paths, connector routing around obstacles, rulers, layers panel.
Each of those enters when a golden presentation or a usability session asks for it.

**Decision 4. The inspector shows the few properties that matter first.** A component
declares which of its properties are basic. The inspector shows those, and an "Advanced"
section holds the rest. The same declaration tells an agent which properties to set first.

**Decision 5. An agent proposes and the author accepts.** The assistant produces a
transaction. The studio previews its effect on the canvas with the changed objects marked,
and the author accepts, edits or discards it. An accepted proposal is one step of undo. The
assistant never changes the document without this step.

**Decision 6. A diagnostic appears where the problem is.** The canvas marks the object, the
storyboard marks the scene, the code editor underlines the span, and a problems panel lists
all of them. Selecting one in any place selects it in the others.

**Decision 7. Motion has a reduced form in the plan.** The compiler emits, for each
transition, a reduced-motion alternative (a cut or a short crossfade with a highlight on the
target). The player uses it when the system setting asks for reduced motion or the viewer
chooses it.

**Decision 8. A story has an outline that a screen reader reads.** For each scene the
compiler emits what is visible, what was just revealed or changed, the relations between
the visible entities, and the narration. The player exposes it as structured text beside the
canvas. The semantic model makes this possible without an author writing alternative text
for every frame, and an author can override any line.

**Decision 9. The design system starts from tokens.** Color, type, spacing, elevation,
geometry, semantic states, diagram styles and motion are tokens. A theme is a set of token
values with a version. The first themes are light and dark. A brand kit is a theme layer
with a logo, header and footer chrome and a confidentiality label.

## 3. Contracts

**Contract 1. The flow of a first story.**

```mermaid
flowchart LR
    home["Home"] --> choice{"Start from"}
    choice -- "template" --> studio["Studio, with a filled story"]
    choice -- "blank" --> empty["Studio, empty canvas with three suggested first steps"]
    choice -- "prompt" --> proposal["Proposed storyboard to review"]
    choice -- "package" --> import["Import report: what came in, what did not"]
    proposal --> studio
    import --> studio
    empty --> studio
    studio --> edit["Edit on the canvas or in the code"]
    edit --> preview["Play from the current scene"]
    preview --> edit
    preview --> present["Present in full screen"]
    present --> export["Export: offline HTML or package"]
```

The diagram shows the four ways into the studio and the loop an author repeats: edit, play
from the current scene, edit again, then present or export. Starting from a repository joins
the list in Phase 2.

**Contract 2. The flow of a presentation.**

```mermaid
stateDiagram-v2
    [*] --> Following
    Following --> Following: next, previous, jump to chapter
    Following --> Exploring: viewer selects an entity or a branch
    Exploring --> Exploring: drill down, change view, go back
    Exploring --> Following: return to checkpoint
    Following --> Paused: pause
    Paused --> Following: resume
    Following --> [*]: end
```

The diagram shows the three states of a viewer. A viewer follows the story, may leave it to
explore, and returns to the checkpoint they left. In a shared session of Phase 4 "follow the
presenter" sets every viewer back to Following.

**Contract 3. The regions of the studio.**

| Region | Place | Holds |
|---|---|---|
| Top bar | Top | Breadcrumbs of the document and the current view, mode switch, play, command palette |
| Tool rail | Left edge | Tools of the current mode |
| Asset drawer | Left, opens over the canvas edge | Search over assets, components, templates |
| Canvas | Center | The scene, the minimap, the zoom control |
| Inspector | Right | Properties of the selection, or of the scene when nothing is selected |
| Storyboard | Bottom, collapsible | Chapters, scenes, the actions of the selected scene, the timeline |
| Code editor | A split of the canvas area | The LCL of the document, scrolled to the selection |
| Assistant | A panel that opens from the top bar | Prompt, proposals, their previews |

**Contract 4. States of every surface.** Each list, panel and canvas has a designed empty
state that names the next action, a loading state that appears only after 300 milliseconds,
and an error state that says what failed and what to do. No control is shown that does
nothing.

**Contract 5. The keyboard.** Every tool, panel and playback control has a shortcut, listed
in the command palette. Focus is visible and moves in reading order. The canvas is
navigable: arrow keys move between objects by position, and a key opens the outline of the
scene.

## 4. Build steps

*   **Build step 1.** A clickable prototype of the home, the studio and the player with real
    tokens, for the usability sessions of Phase 0.
*   **Build step 2.** The player: canvas, playback controls, chapter list, outline, reduced
    motion.
*   **Build step 3.** Tokens and the light and dark themes. The first components of the
    design system: buttons, inputs, panels, menus, the command palette.
*   **Build step 4.** The studio shell: regions, resizing, mode switch.
*   **Build step 5.** Canvas editing, in the order of Decision 3.
*   **Build step 6.** The inspector, driven by component declarations.
*   **Build step 7.** The storyboard and the action menu.
*   **Build step 8.** The code editor with diagnostics and selection in both directions.
*   **Build step 9.** The asset drawer over the library index.
*   **Build step 10.** The home: recent projects, templates, import.
*   **Build step 11.** The assistant and the review of proposals. Phase 2.

Build step 2 belongs to milestone 1, steps 3 to 10 to milestone 2.

## 5. Verifications

*   **Verification 1.** Usability sessions with five people who have not seen the product:
    time to a first three-scene story from a template, and which steps stopped them.
*   **Verification 2.** The same story made on the canvas and in the code editor produces
    documents that compile to the same plan.
*   **Verification 3.** A viewer who leaves at any checkpoint and returns sees the same frame
    as one who never left.
*   **Verification 4.** Automated accessibility checks pass on every surface, and a manual
    pass with a screen reader completes a golden presentation through its outline.
*   **Verification 5.** Every flow of Contract 1 completes with the keyboard alone.

## 6. Open questions

*   **Question 1.** What is the product's visual identity? The owner decides. The prototype
    of Build step 1 proposes one.
*   **Question 2.** Is the storyboard a filmstrip of scenes, a graph of the narrative, or
    both? The usability sessions answer it. Branching suggests a graph, and beginners read a
    strip more readily.
*   **Question 3.** How does an author bind a region of a screenshot to an entity without
    code: by drawing a rectangle and choosing from the model tree, or by dragging the entity
    onto the image? Answered in Phase 2.
*   **Question 4.** Does the player on a phone show the canvas and the outline together or
    one at a time? Answered with the first export in milestone 1.

## 7. What the build changed

*   **2026-12-12.** The step "Present in full screen" of contract 1 is built in the player,
    at the owner's request, after PowerPoint's Slide Show: **Present** (F5) and **From this
    scene** (Shift+F5) give the stage the whole screen on black, or the whole window when the
    browser refuses full screen, with the keys of a slide show and a toolbar. In a show each
    scene waits at its end for Next, and a click on the stage is Next, so exploring an
    entity (contract 2) is left for outside the show. The presenter notes of the mode
    Presentation are not built, since a plan has no speaker notes
    ([the brief](../../project/briefs/2026-12-12-the-owner-asks-for-a-presentation-mode.md),
    [the note](../../verification/2026-12-12-the-slide-show.md)).
*   **2026-12-12.** How build steps 3 to 10 are built is specified in
    [design 10](10-the-studio.md), decided under the owner's delegation after two expert
    reviews ([decision record 16](../decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md)).
    It answers question 1, the visual identity, with chrome that steps back and one accent,
    and question 2, for the first build, with a filmstrip that branches; the usability
    sessions are run on the built studio and may correct both
    ([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)).

*   **2026-12-11.** The compiler's side of decision 7 is built: the lowering stage gives
    every transition a reduced form, a cut for a cut and a crossfade of 200 milliseconds
    that highlights the matched entities otherwise
    ([the compiler](../compiler.md#what-the-lowering-gives-the-player)). The player that
    plays it is not built.
*   **2026-12-11.** Build step 2 is built: the player, as three packages over one runtime
    ([the runtime and the player](../runtime-and-player.md)). It follows contract 2 for the
    states Following and Paused; Exploring is not built. Contract 4 holds for the player: an
    empty state that names its next action, a loading state after 300 milliseconds, and an
    error state that says what to do. Contract 5 holds for the playback controls, each with
    a key; the canvas is not navigable by the keyboard, and the outline gives its content in
    words instead. Question 4 is answered for narrow screens: below 800 pixels the outline
    goes under the canvas, and the export of milestone 1 may still change it. Build step 1,
    the prototype for the usability sessions, is not built; the player was built on the
    real runtime and tokens, and no usability session has been run on it
    ([the note](../../verification/2026-12-11-the-player-plays-the-osi-model.md)).
*   **2026-12-11.** The step "Export" of the flow of section 3 is built for the offline HTML file:
    `lonely-chart build --html` writes the player and a plan in one page that plays with no
    network ([decision record 11](../decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md),
    proposed). It changes nothing of the player's layout, so the answer to question 4 stays
    the one above. Exporting from the studio and the bundle are not built
    ([the note](../../verification/2026-12-11-the-offline-file-plays-without-a-network.md)).
*   **2026-12-11.** The player gains speed and reverse, which milestone 1 of the roadmap asks
    for and this design does not detail: a switch **Reverse** (key R) and a menu of 0.5×, 1×,
    1.5× and 2× (keys `<` and `>`), each with a key as contract 5 asks. Backward, the clock
    goes back along the path, so a scene reached by a choice returns to the scene the viewer
    chose it from ([the note](../../verification/2026-12-11-speed-and-reverse.md)).
*   **2026-12-11.** `lonely-chart serve` plays the documents of a project folder in the
    player, each compiled when its page is opened; it serves no studio yet. Its pages follow
    contract 4: the list says what to do when the folder holds no document, and a document
    with an error shows its diagnostics and what to do instead of the player
    ([the note](../../verification/2026-12-11-serve.md)).
*   **2026-12-11.** Build step 3 is built for the themes, not for the components: the light
    and the dark themes are token files of `libraries/themes/` with the same tokens, and the
    player takes the dark one when the system asks for a dark appearance, following a change
    at once. No control chooses a theme, and the components of the design system wait for
    the studio ([the note](../../verification/2026-12-11-the-dark-theme.md)).
*   **2026-12-11.** The content of build step 9 starts before the drawer: the asset sets
    `shapes` and `annotations` exist under `libraries/assets/`, with manifests that
    `make assets` checks. The drawer, its search and the library index are not built
    ([the note](../../verification/2026-12-11-the-first-asset-sets.md)).
*   **2026-12-11.** Contract 5 holds for the canvas of the player: it is in the order of Tab,
    the arrow keys move a dashed ring to the nearest object by position, preferring the same
    row or column, a status line says each object to a screen reader, and O opens the
    outline. Off the canvas the arrows still move between scenes
    ([the note](../../verification/2026-12-11-the-canvas-by-keyboard.md)).
*   **2026-12-11.** The player opens a plan dropped on its page, with a dashed invitation
    while the file is over it and a message that names a file that is not a plan; **Open a
    plan** remains the keyboard's way, and the offline file takes no other plan
    ([the note](../../verification/2026-12-11-a-plan-dropped-on-the-page.md)).
*   **2026-12-11.** Contract 2 is built for the state Exploring when the viewer selects an
    entity: a click or Enter selects it, a panel gives its description, state, relations and
    views, a relation drills down to its other end and changes the view when needed, Back
    retraces the steps, and Escape returns to the position left. Selecting a branch is not
    built. Verification 3 is checked by a test of the runtime at every scene of the OSI
    Model; Goal 3 holds for one viewer, since there is no presenter until Phase 4
    ([the note](../../verification/2026-12-11-exploring.md)).
*   **2026-12-11.** Verification 4 holds in part for the player: the criteria of WCAG 2.2
    that a machine can judge on the DOM are checked on every state of its page in every run,
    with checks written in the test since axe-core waits for the license review. The manual
    pass with a screen reader through a golden presentation is not done
    ([the note](../../verification/2026-12-11-the-accessibility-checks.md)).
*   **2026-12-11.** Build step 1 is built: a clickable prototype of the home, the studio and
    the player with the light and dark tokens, as a private artifact of the owner, with a
    tweak that shows the storyboard as a strip or as a graph so that the sessions can answer
    question 2. Its tasks follow goals 1 to 3; it proposes no visual
    identity beyond the tokens, so question 1 stays open
    ([Run the usability sessions](../../operations/run-the-usability-sessions.md),
    [the note](../../verification/2026-12-11-the-prototype-for-the-sessions.md)).
