---
title: "Finding the way: the corner, the minimap, Find, the palette and the keys"
type: record
area: verification
date: 2026-12-14
---

# Finding the way: the corner, the minimap, Find, the palette and the keys

The fifth wave of [the brief of 2026-12-13](../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md)
gives the studio the ways to find something that Excalidraw, draw.io and the BPMN modelers have:
the zoom and the history as buttons in a corner, a minimap while the view is zoomed, Find on
the canvas, a dialog of every key, and the command palette of
[design 10, decision 13](../architecture/designs/10-the-studio.md). This note records how long
each takes to show, and a session that used each one in a browser.

## What was run

**The session.** The studio built from the branch `feature/finding-the-way`, served by
`lonely-chart serve` on an Apple M3 Max with macOS 26.7, in Google Chrome without a window
at 1440 by 900 pixels, driven by real pointer and keyboard events of the Chrome DevTools
Protocol, on 2026-12-14. The document was a copy of the golden presentation of the OSI Model,
on its first scene, Seven layers.

**The time to show.** In the same page, a listener in the capture phase noted the time of each
Ctrl K and Ctrl F, and a `MutationObserver` noted when the list of the palette, or the panel of
Find, entered the page; the time was taken in the next animation frame, so it counts the
frame drawn. Each opened 20 times, with Escape between.

**The time to rank and to find.** A script under Vitest, in Node.js 26.13.1 on the same
computer, ran `findCommands` with "zo" over the 63 commands of a story of 30 scenes, rebuilding
the list each time as the palette does, and `findThings` with "e" over the scene of the golden
presentations with the most things, Two hosts of the OSI Model, 19 things; 200 runs each.

## What was found

| Step | What the studio said or showed | What the file then held |
|---|---|---|
| The document opened | The corner at the lower left: minus, 100%, plus, then Undo and Redo, both greyed; no minimap | The golden text |
| Two clicks on **Zoom in** | "Zoom 400%."; the corner said 400%, the view 480 by 270 units around Transport, and the minimap framed Transport | Unchanged |
| A press near the lower right of the minimap | The view moved to 1302, 736, at the same zoom | Unchanged |
| Ctrl F, then "trans" | Find over the top right with the focus in its field; "1 found", and 4 Transport listed with Trans marked | Unchanged |
| Enter | "1 of 1: 4 Transport."; Transport selected, and the view back on it, at 720, 405 | Unchanged |
| Escape | Find closed, the focus on the canvas | Unchanged |
| ? | The dialog Keys, with Tools, Edit, Arrange and View | Unchanged |
| Ctrl K, then "zoom" | The palette with the focus in its field: "4 commands", Zoom in, Zoom out, Zoom to the whole scene and Zoom to what is selected, each in View with its key | Unchanged |
| " to the whole", then Enter | The palette closed; "Zoom 100%, the whole scene."; the minimap gone | Unchanged |
| Ctrl K, "find", Enter | Find open, the focus in its field | Unchanged |
| Ctrl K, "group", with nothing selected | Group greyed, "Select two things or more to group them.", in Arrange with Cmd G | Unchanged |

The page reported no error. The screenshots of the guide come from this session
([Zoom and pan](../guide/studio/select-and-move-on-the-canvas.md#zoom-and-pan),
[Find on the canvas](../guide/studio/select-and-move-on-the-canvas.md#find-on-the-canvas),
[Run a command from the palette](../guide/studio/select-and-move-on-the-canvas.md#run-a-command-from-the-palette)).

The first screenshots showed two faults, corrected before the ones of the guide were taken:
the dialog of the keys, in two columns, hid Arrange and View past its right edge, and the
style panel reached down onto the corner. The dialog now lays the groups in as many columns
as fit, and the style panel stops above the corner.

| Measure | Median | Slowest |
|---|---|---|
| Ctrl K to the palette drawn (20) | 12.4 ms | 25.6 ms |
| Ctrl F to Find drawn (20) | 2.9 ms | 6.1 ms |
| Ranking 63 commands for "zo" (200) | 0.083 ms | 0.72 ms |
| Finding "e" among 19 things (200) | 0.018 ms | 0.27 ms |

Both panels show within one frame of 16.7 milliseconds at the median; the slowest palette took
two. Ranking and finding cost nothing a person could notice, so the palette ranks again on each
key with no wait.

## What was not covered

*   **A person.** No one but the session's script used the corner, the minimap, Find or the
    palette. Whether a person finds Search in the top bar, or tries Ctrl F in the code and
    expects the canvas, was not tried.
*   **A screen reader.** The count of Find is a live region and the palette is a combobox
    of React Aria Components; neither was heard through VoiceOver or NVDA.
*   **The dark theme in a browser.** The showroom shows Find, the palette and the keys in both
    themes; the session ran in the light theme only.
*   **A large scene.** Find was timed over 19 things; a scene of hundreds of boxes was not
    searched in a browser.
*   **Windows and Linux.** The session ran on macOS, where the keys show the command sign;
    Ctrl was sent as the key, and the dialog of the keys was not seen as it shows on Windows.
