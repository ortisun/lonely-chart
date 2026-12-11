---
title: "Design 6: Groups and pan"
type: design
area: architecture
number: 6
status: drafted
date: 2026-12-11
summary: "A proposal, waiting for the owner, for the two things milestone 1 names that the language lacks: a group of appearances that actions take as one, and a pan of the camera at the same scale."
---

# Design 6: Groups and pan

*   **Status:** Drafted on 2026-12-11 by an agent, as a proposal. Not built, and not to be
    built before the owner approves the shape of the language it adds
    ([the roadmap, "How the work is done"](../../project/roadmap.md#how-the-work-is-done)).
*   **What works:** nothing of this design. Today a `zoom` from one target to another of the
    same size moves the camera as a pan would, and an action takes a list of targets.
*   **Owner's request:** [the roadmap, milestone 1](../../project/roadmap.md#milestone-1-a-story-plays-from-text):
    "The player shows native shapes, text, connectors and groups, with reveal, fade, move,
    zoom, pan, spotlight and morph."
*   **The page for a user:** not written. It would be a section of
    [Build a plan](../../guide/language/build-a-plan.md).

## 1. Goals

*   **Goal 1.** An author names a set of appearances once and acts on it as one thing: reveal
    it, fade it, spotlight it, zoom to it, move it, and see it framed when the story needs a
    frame.
*   **Goal 2.** An author moves the camera across a view without changing its scale, so a
    viewer follows something that travels, such as the message across the cable of the OSI
    Model, without losing the size of what is read.
*   **Goal 3.** Neither adds a way to write the same thing twice, a coordinate system, or a
    cost to transactions.

Out of scope: groups in the model (an entity that has parts), nested coordinates, a free
camera that the viewer drives, and a pan in a view that is not a canvas.

## 2. Decisions

The decisions below are proposals. Each says the choice recommended and the alternatives,
so that the owner can choose another.

**Decision 1. A group is an appearance that names other appearances of its view.** It has an
`id` and a list `group` of the names a reference gives appearances of the same view. It has
no place of its own: its bounds are the bounds of its members.

```yaml
appearances:
  - entity: application
    at: [460, 160]
  - entity: transport
    at: [460, 380]
  - id: sender-stack
    group: [application, transport]
    shape: rectangle        # optional: a frame drawn around the members
    stroke: muted
```

*Why:* the list is flat, so a member keeps its own `at` and every reference that works today
still works; the group is one more name for the resolution to bind; a transaction that moves
a member changes one line, as now; and a morph matches members by their entity, as now.
*Refused:* nested `appearances` inside an appearance, which would make positions relative to
a parent, give each member a path through its parent for transactions and the code editor,
and make a morph match across depths; and a group in the model, which describes the thing
explained rather than how a view arranges it.

**Decision 2. An action on a group acts on its members.** `reveal`, `hide`, `fade` and
`spotlight` of a group act on each member, and on the frame when it has one. `move` of a
group moves every member by the same offset, which takes the group's middle to `to`. `zoom`
to a group frames its bounds. A group may hold a group; a group that holds itself, directly
or through another, is an error. *Why:* one rule for every action, which the runtime already
applies to a list of targets. *Refused:* a group as a separate layer drawn above its members,
which would change the order of drawing that the list of appearances gives today.

**Decision 3. `pan` moves the camera to a target at the scale it has.** Its short form names
the target: `pan: message`. The long form adds `duration` and `easing`, as `zoom` does. The
camera keeps its width and height and takes its middle to the middle of the target's bounds,
kept inside the view. With no camera yet (the whole view shown), a pan does nothing. Under
reduced motion it behaves as `zoom` does.

```yaml
- zoom: [message]
- together:
    - move: {target: message, to: [820, 930], duration: 1s, easing: linear}
    - pan: {target: message, duration: 1s, easing: linear}
```

*Why:* a pan is the camera's move that keeps the scale, and the name a person writing a story
looks for. *Refused:* `zoom` with a key such as `keep-scale`, which hides a different motion
behind the name of another; a `camera` action with a middle and a scale in numbers, which asks
an author for what the runtime can compute from a target.

**Decision 4. The OSI Model is the presentation that needs both** (decision record 7). Its
scenes would use a group for each host's stack, so that "two hosts" reveals each stack as one
thing and frames it, and `across-the-cable` would zoom to the message and pan with it from one
host to the other.

## 3. Contracts

*   **Contract 1.** The appearance of a canvas gains the key `group`, a list of references to
    appearances of the same view, after `id` in the canonical order. An appearance with
    `group` has an `id`, and has no `entity`, `relation`, `at`, `from` or `to`.
*   **Contract 2.** The actions gain `pan`, with the short field `target`, and the optional
    `duration` and `easing`.
*   **Contract 3.** The plan writes a group as an appearance with a field `members`, the names
    of its members in the order written, and `pan` as a step with `targets`, like `zoom`. The
    form of the plan stays at its version, since both only add.
*   **Contract 4.** New diagnostics, numbered when they are built: a member that is not an
    appearance of the view (resolution), a group that holds itself (semantic), and a group
    with a key it may not have (schema).

## 4. Build steps

*   **Build step 1.** The fixtures first: a valid fixture with a group, a group in a group and
    a pan; an invalid fixture for each diagnostic of contract 4.
*   **Build step 2.** The schema, the resolution, the semantic check and the lowering of
    groups, then of `pan`.
*   **Build step 3.** The runtime: an action on a group expands to its members, the bounds of
    a group, the frame, and `pan`. The outline says "Pans to …".
*   **Build step 4.** The OSI Model uses both, and its frames at every checkpoint are written
    again on purpose ([the golden playthrough](../runtime-and-player.md#the-golden-playthrough)).

## 5. Verifications

*   **Verification 1.** The fixtures of build step 1 give their diagnostics, and the
    formatter and the fuzzer pass on them.
*   **Verification 2.** At every time of a pan, the camera keeps the width and height it had
    before the pan.
*   **Verification 3.** Moving a group by `to` gives each member the same offset, and moving
    it back gives each its place again.

## 6. Open questions

*   **Question 1.** Is a flat group, by reference, the shape the owner wants, or a nested one?
    The owner answers.
*   **Question 2.** Does `pan` belong in the language, or is a `zoom` between targets of the
    same size enough for milestone 1? The owner answers.
*   **Question 3.** Should a group's frame take padding from a token of the theme? The visual
    design answers once themes carry spacing for the canvas.

## 7. What the build changed

Nothing is built.
