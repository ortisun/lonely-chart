---
title: "Editing text on the canvas"
type: record
area: verification
date: 2026-12-12
---

# Editing text on the canvas

**Date:** 2026-12-12.

**The question of the spike** ([decision record 5](../architecture/decisions/0005-the-editor-is-built-on-the-product-scene-graph.md),
[risk 18](../project/risks.md)): can the studio, which draws its own scene in SVG, edit the
words of a box in place with an input method that composes characters and with a screen
reader, through an HTML field over the shape ([design 10, decision 18](../architecture/designs/10-the-studio.md))?

**What was run:** the tests of `apps/studio` (118 tests, two of them on the field: the edit
kept as one step of undo, and Enter during a composition). Then a script of Playwright 1.58.0
drove Chrome 158 through the studio served by a debug build of `lonely-chart` from the branch
`feature/studio-edit-text`, with the studio built from the same tree, and spoke to Chrome
through its DevTools protocol for the input method and the accessibility tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light theme. An Apple M3 Max.

**The answer: yes.** Enter on 4 Transport put an HTML input over the box within a pixel,
165.0 by 41.2 pixels over 165.8 by 42.1, at the size its label is drawn, 15.7 pixels, focused
with its words selected. Chrome's accessibility tree, what a screen reader receives, gives a
focused textbox named "Text of Transport" with its value and a description of what the edit
changes. An input method composed `t`, `と`, `とら`: Enter during the composition reached the
field with `isComposing` true, took nothing and edited nothing, the field stayed open, and the
code did not change until the candidate `トランスポート` was taken and Enter pressed again.
That Enter wrote `text: トランスポート 4` into the code 16.8 ms after the key, timed in the
page, and into the file. Escape left the words as they were, and undo gave back the golden
file byte for byte. The console stayed empty. The studio's script grew by 5,408 bytes, 1,581
with gzip; the offline player's template by 80 bytes, the size of a label moved into a
function the studio shares.

**What it does not cover:** a person with a screen reader. VoiceOver, NVDA and JAWS were not
run; the accessibility tree is what they read, but how each announces the field is a question
for the session with real people that the owner holds. A real input method: the composition
came from the DevTools protocol, which drives Chrome's own composition events, not from the
Japanese input method of macOS. A browser other than Chrome.

## The figures

| Measure | Result |
|---|---|
| The field over the box, on screen | 801.5, 403.9, 165.0 by 41.2 pixels over 801.1, 403.5, 165.8 by 42.1 |
| Its font size and the label's | 15.7 pixels, the label's 38 scene units at 2.4 units a pixel |
| Enter to the new text in the code, timed in the page | 16.8 ms |
| Keys the field saw while composing | One, Enter, with `isComposing` true |

| What the run did | What it saw |
|---|---|
| Clicked 4 Transport and pressed Enter | The field, focused, its 11 characters selected |
| Read the accessibility tree | Role textbox, name "Text of Transport", description "Changes the text this view writes for the box. Enter keeps it, Escape leaves it as it was.", focused, value "4 Transport" |
| Composed `とら` and pressed Enter | The field open with `とら`; the code unchanged |
| Took the candidate `トランスポート`, typed " 4", pressed Enter | "Changed the text of Transport to トランスポート 4."; the code and the file; the focus back on the canvas |
| Double clicked the box, typed, pressed Escape | The field over the box while typing; nothing changed after Escape. The first run found that a double click never opened the field in Chrome, which aims it at the stage after the press captured the pointer; the branch finds the box under the point, and a test of the shell holds it |
| Cmd Z | The golden file again |

## How it was done

The script, `text-run.py`, read the box of a layer and the field's box, the computed font
size, the selection of the field, and the textbox of `Accessibility.getFullAXTree`. It sent
`Input.imeSetComposition` three times, a raw Enter with the key code 229 an input method
gives, then `Input.insertText` to take the candidate, listening in the page to each keydown
of the field, and timed the last Enter to the change of the code with a `MutationObserver`.

## What follows

The spike's code is the tool: it is promoted into the studio on the same branch, and
[risk 18](../project/risks.md) is lowered.
[Select, move, resize, turn, delete, copy and type on the canvas](../guide/studio/select-and-move-on-the-canvas.md)
and [the studio](../reference/studio.md#the-text) state these figures.
