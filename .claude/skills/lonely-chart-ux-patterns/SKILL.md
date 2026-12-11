---
name: lonely-chart-ux-patterns
description: The interaction and experience patterns of lonely-chart for the studio, the canvas editor, the inspector, the storyboard, the command palette, the player, errors and diagnostics, empty states, onboarding, keyboard and screen reader access, and the way a story teaches. Use when designing or building a flow, a control, a panel, a shortcut, an error message, a first-run experience, a player control, or the didactic rules of a story, and when planning a usability session. Triggers on "UX", "usability", "flow", "interaction", "shortcut", "canvas", "inspector", "player", "onboarding", "empty state", "error message", "accessibility", "keyboard", "screen reader", "learning".
---

# Experience patterns for lonely-chart

The product has two audiences: an author who builds a story in the studio, and a viewer who
watches and explores it in the player. Design 2 (`docs/architecture/designs/02-the-studio-and-the-player.md`)
fixes the surfaces, the modes, the first editor and the accessibility decisions. This skill
gives the patterns that usability, accessibility and learning research recommend, and how
each applies here.

## The ten heuristics, applied

Nielsen's ten usability heuristics are the checklist of a review. What each means here:

| Heuristic | In lonely-chart |
|---|---|
| 1. Visibility of system status | Autosave state, validation state, the current mode, the current scene and checkpoint, the progress of a long import or export are always visible |
| 2. Match between the system and the real world | The words of the glossary (`docs/reference/glossary.md`), the words of the notation a reader knows, never internal type names |
| 3. User control and freedom | Undo and redo cover every edit, an agent's proposal is previewed and can be discarded, Escape leaves any tool or dialog |
| 4. Consistency and standards | Canvas gestures and shortcuts follow what people know from common drawing and slide tools (below) |
| 5. Error prevention | Constrain input by type (a duration field takes a unit), snap, show where a drop will land, disable what cannot apply and say why |
| 6. Recognition rather than recall | The asset drawer, the command palette with search, recent items, the inspector showing the current values |
| 7. Flexibility and efficiency of use | Shortcuts for every frequent command, shown in the palette and in tooltips; the code editor beside the canvas |
| 8. Aesthetic and minimalist design | The inspector shows basic properties first (design 2, decision 4); panels close when the mode does not need them |
| 9. Help users recognize, diagnose and recover from errors | A diagnostic says what is wrong and what to do, where the problem is, with a fix when certain (design 2, decision 6) |
| 10. Help and documentation | Help is searchable from the palette and opens the guide page of the part in use |

## Direct manipulation on the canvas

Shneiderman's direct manipulation asks for a visible object, actions done on it, and changes
that are rapid, incremental, reversible and shown at once. On the canvas:

*   **Feedback within 100 milliseconds** for a drag, a resize or a selection (Miller, 1968;
    Nielsen, *Usability Engineering*, 1993). Within one second, a person stays in the flow;
    past ten seconds, show progress with an estimate and a way to cancel. The budget of 16
    milliseconds for a transaction in the architecture page exists for this.
*   **Signifiers and feedback** (Norman, *The Design of Everyday Things*). Handles appear on
    selection, ports appear when a connector is dragged near, the cursor says what a drag
    will do, and a drop target highlights before the drop.
*   **Familiar conventions** (Jakob's law: people spend most of their time in other tools).
    `V` select, `H` or holding Space to pan, Ctrl or Cmd with the wheel or a pinch to zoom,
    Shift to constrain or add to a selection, Alt or Option while dragging to duplicate,
    arrows to nudge by 1 and Shift with arrows by 10, Enter to edit text, Escape to leave,
    Ctrl or Cmd with Z to undo and with Shift and Z to redo, Ctrl or Cmd with K for the
    command palette.
*   **Every drag has an alternative** (WCAG 2.2, success criterion 2.5.7). Move, resize and
    connect are also possible with the keyboard and with values in the inspector.
*   **Targets of 24 by 24 CSS pixels at least** (WCAG 2.2, 2.5.8), and 44 on touch screens
    (Apple Human Interface Guidelines). Frequent targets are larger and closer (Fitts's law).
*   **Few choices at a time** (Hick's law). The tool rail holds the few tools of the current
    mode, and everything else is one search away in the palette.

## Undo over confirmation

A confirmation dialog teaches people to click through it (Raskin, *The Humane Interface*).
Make actions reversible instead, and confirm only what cannot be undone and leaves the
machine: publishing, sending data to a model provider, deleting a package from a registry.
Such a confirmation names the action and its effect in its button ("Send 3 files to the
provider"), never "OK".

## Modes stay visible

A hidden mode causes errors that the person cannot explain (Raskin; Tesler). The modes of
design 2 are lenses on one document, and the current one is always named on screen. A
temporary mode held by a key, such as Space for panning, is preferred to a mode that stays
on.

## Errors and diagnostics

*   Say what happened, why, and what to do, in the words of the person, never a code alone.
    The diagnostic contract of design 3 (code, message, span, related spans, fix) is the
    same on the canvas, in the storyboard, in the code editor and in the problems panel.
*   Put the error where the problem is, and keep what the person typed.
*   Do not blame the person, and do not use alarming words for a recoverable state.
*   A state in the middle of an edit is not an error to shout about: a transaction that
    leaves a semantic error is accepted with its diagnostic (design 1, contract 3).

## First run and empty states

*   An empty state teaches the first action and offers a template or a sample story, rather
    than showing an empty canvas.
*   People learn by doing. A guided first story beats a tour of the interface, and a tour is
    never forced.
*   A person who prefers text finds the code editor without leaving the first flow.

## Access for every person

*   **WCAG 2.2 level AA** for the studio and the player. Check it on every surface a change
    touches, as each milestone requires.
*   **Use the patterns of the WAI-ARIA Authoring Practices Guide** for toolbar, tree view,
    tabs, listbox, menu, dialog and slider, with their keyboard behavior. A toolbar uses a
    roving tab index, so Tab enters it once and the arrows move within it.
*   **Focus is always visible and never hidden** under a panel (2.4.7, 2.4.11). A dialog
    traps focus while open and returns it to where it came from.
*   **The canvas has a text twin.** The outline of a story (design 2, decision 8) lists what
    is visible and what changed for a screen reader. Announce changes in a polite live region,
    once, without repeating the whole scene.
*   **Motion follows the system setting** for reduced motion (design 2, decision 7).

## A story that teaches

The player is a teaching tool. Mayer's principles of multimedia learning, from controlled
experiments, give the rules the didactic linter and the templates apply:

| Principle | What a story does |
|---|---|
| Coherence | Leave out what does not serve the objective of the scene |
| Signaling | Highlight what matters now: the spotlight, a color, an arrow |
| Redundancy | Do not show the same words as on-screen text and as narration at once |
| Spatial contiguity | Put a label next to what it names, not in a key far away |
| Temporal contiguity | Narration and the animation it describes happen together |
| Segmenting | Scenes are short, and the viewer moves to the next one when ready |
| Pre-training | Name the parts and what each is before showing how they work together |
| Modality | Pictures with spoken words explain better than pictures with printed words |

*   **Limit what is new in one scene** (Sweller, cognitive load theory). The didactic linter
    of milestone 3 counts the new elements of a scene and warns past a set number.
*   **Every scene covers a stated objective**, and the linter reports an objective that no
    scene covers.
*   **The viewer controls the pace.** Pause, seek, reverse, speed and chapters, with the
    same frame at every checkpoint.
*   **Let the viewer explore** (Victor, "Explorable Explanations", 2011). Where a signal
    drives a scene, a slider lets the viewer change it and see the result at once.

## Usability sessions

*   **Five people a round** find most problems for one kind of user (Nielsen and Landauer,
    1993). Run several small rounds rather than one large one, and fix between rounds.
*   **Tasks, not opinions.** Give a goal ("make a three-scene story about a request"), ask
    the person to think aloud, and do not help. Record where they hesitate, err or give up.
*   **Record the findings** as a dated note in `docs/verification/`, as the roadmap requires
    for milestone 2. A finding states what was seen, how many of the five met it, and its
    severity.

## Words on screen

Labels are short and say the action as a verb ("Add scene", not "Scene addition"), in
sentence case. Follow the `design:ux-copy` and `antislop:antislop-copywriting` skills.

## Before you finish

*   The ten heuristics were walked through for the flow you changed.
*   Every action is reversible, or it is confirmed with a button that names it.
*   Every drag has a keyboard and an inspector alternative, and every control is reachable
    and visible with the keyboard.
*   Feedback arrives within 100 milliseconds, and anything over a second shows progress.
*   An error says what, why and what to do, where the problem is.
*   A story template respects the learning principles above.

## Related skills

`lonely-chart-visual-design` for the look, `design:user-research` and
`design:accessibility-review` for sessions and audits, `frontend-ui-engineering` for the
build.

## Sources

*   Apple. Human Interface Guidelines, developer.apple.com/design.
*   Mayer. *Multimedia Learning*, 3rd edition, 2020.
*   Miller. "Response Time in Man-Computer Conversational Transactions", 1968.
*   Nielsen. "10 Usability Heuristics for User Interface Design", nngroup.com, 1994, revised
    since. *Usability Engineering*, 1993.
*   Nielsen, Landauer. "A Mathematical Model of the Finding of Usability Problems", 1993.
*   Norman. *The Design of Everyday Things*, revised edition, 2013.
*   Raskin. *The Humane Interface*, 2000.
*   Shneiderman. "Direct Manipulation: A Step Beyond Programming Languages", 1983, and
    *Designing the User Interface*.
*   Sweller. "Cognitive Load During Problem Solving", *Cognitive Science*, 1988.
*   Victor. "Explorable Explanations", worrydream.com, 2011.
*   W3C. Web Content Accessibility Guidelines 2.2, 2023. WAI-ARIA Authoring Practices Guide.
*   Yablonski. *Laws of UX*, 2020, and lawsofux.com (Fitts, Hick, Jakob).
