---
title: "0005: The editor is built on the product's own scene graph, not on a canvas kit"
type: decision
area: architecture
number: 5
status: accepted
date: 2026-12-10
---

# 0005: The editor is built on the product's own scene graph, not on a canvas kit

Status: proposed on 2026-12-10 and accepted on 2026-12-11 with the changes below, by the
owner's delegation of the pending decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)).

**Context.** [The master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md)
asks for one scene graph and one state engine, and allows tldraw only if its license and its
integration fit. A canvas kit such as tldraw keeps its own document store and draws its own
shapes. Excalidraw does the same.

**Problem.** An editor built on such a kit edits the kit's document. The product would then
translate between that document and LCL on every change, in both directions, and the kit's
model would decide what the language can express.

**Decision.** The studio's canvas draws the same scene graph the player draws, through the
same SVG renderer. Editing tools (select, move, resize, connect, type, group) produce
transactions on the LCL document, and the compiler answers with a patch for the scene. D3
modules are used as libraries for math (scales, shapes, interpolation, easing, hierarchy,
spatial indexing). The renderer applies patches itself inside one element of the page
that the interface's framework mounts and never renders into; the framework is chosen when
the studio is built, and none exists in the repository yet. Excalidraw and Draw.io remain available as hosted adapters
for people who bring drawings from them.

**Alternatives.**

*   *tldraw.* Years of editor ergonomics for free, and a second state engine. Its terms
    were not read at the source and are not judged under
    [decision record 9](0009-the-product-is-open-source-under-the-mit-license.md); they would
    be before any use.
*   *Excalidraw as the main canvas.* MIT license, the same second state engine, and no path
    to transitions that keep identity.

**Consequences.**

*   The editor is the most expensive part of Phase 1. Its first version does little: the list
    is in [design 2](../designs/02-the-studio-and-the-player.md).
*   Whatever plays can be edited, and whatever is edited plays, because there is one
    renderer.
*   Snapping, alignment guides, connector routing and text editing are written by the
    project. Each is scheduled when a golden presentation needs it.
*   Editing text in the canvas, with input methods for languages that compose characters
    and with screen readers, is the largest risk of writing the editor: it gets a spike of
    its own before the studio's text tool.
