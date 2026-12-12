---
title: "Design 6: Groups and pan"
type: design
area: architecture
number: 6
status: built
date: 2026-12-11
summary: "The two things milestone 1 names that the language lacked, a group of appearances that actions take as one and a pan of the camera at the same scale, approved with changes and built."
---

# Design 6: Groups and pan

*   **Status:** Drafted on 2026-12-11 by an agent, as a proposal, and approved the same day
    with the changes of section 8, by the owner's delegation of the pending decisions
    ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)), and built the same day
    (section 7). Where section 8 and the sections before it differ, section 8 decides.
*   **What works:** all of it, with section 8: `members`, the frame of a group, `pan`,
    the five diagnostics, a zoom and a pan that go to where their targets are when they end,
    and the OSI Model using both.
*   **Owner's request:** [the roadmap, milestone 1](../../project/roadmap.md#milestone-1-a-story-plays-from-text):
    "The player shows native shapes, text, connectors and groups, with reveal, fade, move,
    zoom, pan, spotlight and morph."
*   **The page for a user:** [Build a plan, "Group appearances and follow them with the
    camera"](../../guide/language/build-a-plan.md#group-appearances-and-follow-them-with-the-camera).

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

*   **2026-12-11.** Built with the changes of section 8, from six fixtures: the valid
    fixture 35 (a group without a frame, a group of groups, a pan with a move) and fixture
    40 (the warning), and the invalid fixtures 36 to 39
    ([groups and pan](../../verification/2026-12-11-groups-and-pan.md)). The codes of
    contract 4 are `LCL-S013`, `LCL-R007` and `LCL-V004`; section 8 adds `LCL-V005` for a
    member listed twice and the warning `LCL-L002`.
*   **The warning of change f is given only after a transition.** At the start of a scene
    the camera may come from the scene before, and differ from one path to another, so
    the compiler cannot know that it shows the whole view there.
*   **A zoom keeps its frame inside the view,** as a pan does. Building the OSI Model showed
    that a zoom to the bits near the bottom of the view framed space below it, so the pan
    after it moved down as well as along, and the receiver's stack never came into the
    frame. A test holds that the pan after the zoom moves only along.
*   **A frame is skipped by the outline and the keyboard cursor,** since its members are
    read and reached each in its place; the tests of navigation found it.
*   **The frame's padding is 20 units,** `FRAME_PADDING` of the runtime; question 3 stays
    open until the themes carry spacing for the canvas.

## 8. The changes of the approval

A review of language design read this design against design 3 and the runtime
([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). It is approved with these changes:

*   **a. The key of a group is `members`,** not `group`. On an item, `group: [a, b]` reads as
    "this item belongs to a and b", and the plan already calls the field `members`
    (contract 3).
*   **b. In `move` of a group, `to` is the top-left corner of the group's bounds,** read when
    the step starts, because contract 3 of design 3 defines a point as a top-left corner.
*   **c. A group lists the keys it may have:** `id`, `members`, `shape` (`rectangle` only),
    `stroke`, `stroke-width` and `fill`. `size` and `rotate` are refused, because the bounds
    come from the members.
*   **d. Visibility and order of the frame.** Revealing a group reveals its members and its
    frame. The frame is never drawn while all its members are hidden, as a connector is not
    drawn while an end is hidden. The frame is drawn at the group's place in the list of
    appearances. Without these, decision 10 of design 3 would leave the frame of a group not
    yet revealed visible around hidden members.
*   **e. A pan goes to where its target is when the pan ends,** and so does a `zoom`. Today a
    zoom reads the bounds at the current time and interpolates from the camera at its start
    (`packages/visual-runtime/src/state.ts`), which with this design's example puts the
    camera at x=625 at half time while the message is at 690. The end position tracks a
    target that moves with the same duration and easing exactly, and stays deterministic
    under seek and reverse.
*   **f. A pan that can do nothing is a warning:** one with no zoom before it in the view, or
    right after a transition, keeps the camera where it is, and "add no control that does
    nothing" applies to a document too.
*   **g. Contract 3's reason is corrected.** A new kind of step is not backward compatible
    for a reader of the plan; it is allowed because the plan's form is at version 0
    (`crates/lcl/src/lowering/json.rs`).
*   **h. Three rules stated:** an appearance may belong to several groups; a member listed
    twice in one group is an error; a frame never morphs, because the ids of groups are
    unique in a document, so it crossfades.

The open questions are answered: groups are flat, and `pan` stays, because the roadmap names
it and a zoom keeps the scale only when two targets happen to have the same size.
