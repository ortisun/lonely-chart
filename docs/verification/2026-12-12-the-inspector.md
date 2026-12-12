---
title: "The inspector"
type: record
area: verification
date: 2026-12-12
---

# The inspector

**Date:** 2026-12-12.

**What was measured:** whether the inspector shows the properties of the selection and of
the scene as the compiler's `describe` gives them; whether a field's edit, a refusal, a
shortcut and a choice by the keyboard write what they should, as one step of undo each; how
fast a field shows its new value; and what the inspector adds to the studio.

**What was run:** the tests of `apps/studio` (143 tests: five of the inspector's module on
the answers of the compiler, four of the shell that show, edit, refuse, use a shortcut,
fold and keep its place, and the showroom's states), `packages/design-system` (the choice
field) and `packages/player` (the showroom's state "Inspector, advanced"). Then a script of
Playwright 1.58.0 drove Chrome 158 through the studio served by a debug build of
`lonely-chart` from the branch `feature/studio-inspector`, with the studio built from the
same tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light theme, and again in the dark theme for the reading. An Apple M3 Max.

**The result:** with nothing selected the inspector showed "Seven layers" and "This scene";
a click on 4 Transport showed "Transport" with "In this view" and "Transport, in every view".
X of Position set to 700 with Enter showed in the field 13 to 19 milliseconds later, over two
runs; the status line said "Changed position of Transport to 700, 490.", and the file read
`at: [700, 490]` 1.5 seconds later. "far" in Y was refused under the field with "Y of position
takes a number, such as 120." and the file kept its line. "Use the name everywhere" removed
`text: 4 Transport` and said "This view now says the name, Transport."; the Text field then
said "Transport, the name" in the muted color. On the choice Shape, the arrow down opened the
list "(not set)", "rectangle", "ellipse", "text", "line"; ellipse wrote `shape: ellipse`. Five
Cmd Z from the canvas gave back the golden file. The inspector measured 288 pixels, its
region was named "Inspector" and the field X was labelled "X" inside the group "Position". The
console stayed empty in both themes.

**What it adds:** the compiler's module grew by 5,834 bytes, 1,763 with gzip, for `describe`.
The studio's script grew by 67,091 bytes, 19,945 with gzip, and its style sheet by 2,592
bytes, 395 with gzip. Most of the script is React Aria's `Select`, with its list box, its
collections and its popover: the first control of the studio built on a collection. The
command palette of decision 13 is a combobox over the same collections, so it adds little
of them again.

**What it does not cover:** a screen reader, which hears the fields by their labels and the
status line by its live region but was not run; a person at the keyboard choosing among the
words of a choice with a letter; several things selected, which the inspector declines to
show; a value written as an expression, shown as text.

## The figures

| Measure | Result |
|---|---|
| Enter in a field to the new value in the field | 13 ms and 19 ms, two runs |
| An edit to the file on disk | Within 1.5 seconds: the autosave's 1 second after the last edit, then the write |
| Width of the inspector | 288 pixels, from 240 to 400 |
| The studio's script | +67,091 bytes, +19,945 with gzip |
| The studio's style sheet | +2,592 bytes, +395 with gzip |
| The compiler's module | +5,834 bytes, +1,763 with gzip |

## How it was done

The script opened the studio in a context of each color scheme, read the inspector's title
and headings, clicked Transport, filled X and pressed Enter while timing until the field
held 700, read the status line and the file, filled Y with a word and read the refusal,
pressed Escape, pressed "Use the name everywhere", opened "Advanced", focused the choice
Shape and pressed the arrow down, chose ellipse, then focused the canvas and pressed Cmd Z
five times and compared the file with the golden file. The sizes compare the files of
`apps/cli/assets/studio/` with those of `develop`, with gzip at level 9.

## What follows

The inspector is built; step 9 of design 10 is the storyboard and the menu of actions, which
gives the inspector its "In this scene".
[Change properties in the inspector](../guide/studio/change-properties-in-the-inspector.md)
and [the studio](../reference/studio.md#the-inspector) state these figures.
