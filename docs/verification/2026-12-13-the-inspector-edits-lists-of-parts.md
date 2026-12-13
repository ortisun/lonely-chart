---
title: "The inspector edits lists of parts"
type: record
area: verification
date: 2026-12-13
---

# The inspector edits lists of parts

**Date:** 2026-12-13.

**What was measured:** whether a key that holds parts of its own, such as the actions of a
scene, the actions of a `together` or the appearances of a view, can be changed from the
inspector in a document of XML and of YAML, item by item and as its text; whether the
transaction writes only the element it changes, in canonical XML that the XSD accepts, with
the comments and every other byte of the document kept; whether a short action written over
several lines takes a key; whether a text of several lines keeps its line breaks; and what
the change adds to the studio.

**What was run:** the test `parts_as_written` of the crate `lcl` (11 tests), with `xmllint`
of libxml 2.9.13 checking every XML result against `packages/contracts/lcl-1.0.xsd`, the unit
tests of `crates/lcl/src/schema/value.rs` and `crates/lcl/src/transaction/xml.rs`, and
`cargo test --workspace`. Then the tests of `apps/studio`, `packages/editor` and
`packages/design-system`, 269 tests in 33 files, among them new tests of the inspector on the
OSI Model in XML and of the panel in jsdom, and the showroom's tests of the studio. Then a
script of Playwright 1.64.1 drove Google Chrome 158.0.8127.108 through the studio served by a
debug build of `lonely-chart` from the branch `feature/inspector-nested-xml`, with the studio
built from the same tree.

**On what:** a copy of the OSI Model, `osi/document.lcl.xml`, whose spotlight of Down the
sender was written over three lines,

```xml
            <spotlight
                target="application
                        message"/>
```

at 1280 by 800 pixels for the figures and 1600 by 1000 for the pictures, in the light theme
and again in the dark theme. An Apple M3 Max.

**Which keys the inspector refused in XML before:** every key whose type is a list of parts,
an object, an action or extensions: `actions` and `choices` of a scene, `actions` of
`together` and `then`, `appearances` of a view, `entities`, `relations` and the other lists
of the model, `steps` and the parts of the other kinds of view, and the `data` of a plugin.
Each said "... holds elements of its own. Change it in the code." A text of several lines was
shown and written on one line, and a short action written over several lines showed its
target as `application                         message`.

**The result:**

*   Every list of parts reads as its items and takes its element back. For the choices of a
    scene, its actions, the actions of a `together`, the appearances of a view and the
    entities of the model, with a description over two lines, the element typed replaced
    only the bytes of the element of the file, read back as the same value, was the
    canonical form, passed `xmllint`, and its inverse gave the document back; the same edit
    typed as YAML in the twin document in YAML gave the same document.
*   Copy, move and remove are one operation each, by the item's path. A copy of a `wait`
    after itself, a choice added with a comment typed above it, a move of the `wait` before
    the `together`, and the removal of an action inside the `together` changed only the
    element of the list and passed `xmllint`; in YAML, the text of a choice added it again.
*   A text that does not read is refused with where and why: "Line 1, column 44:
    `</choices>` does not close `<choice>`, which is open since line 1. Close `<choice>`
    first."; another element, "`choices` is written as one element `<choices>`, and this
    text is `<actions>`."; an item of another kind, "Line 1, column 11: `<choices>` holds
    `<choice>` elements, and this is `<reveal>`."; two items for an `add`, "An item of
    `choices` is one element, and this text holds 2."
*   A document laid out in a form of its own, four spaces, attributes on several lines and
    a comment inside an element, keeps that form. Before, its first edit rewrote the whole
    document in the canonical form and moved the comment out of `<reveal>`; now only the
    element that holds the change is written in the canonical form, at its own indentation.
*   A short action over several lines takes a key. In XML, 300ms in the Duration of the
    spotlight wrote `<spotlight target="application message" duration="300ms"/>` in its
    place, and the file was byte for byte the original with those three lines replaced by
    that one. In YAML, `spotlight:` with `- web` and `- db` under it became
    `spotlight: {target: [web, db], duration: 300ms}`; with a comment inside, the edit was
    refused: "`stories/main/scenes/one/actions/#2/reveal` is written on several lines with a
    comment inside, which one line cannot keep, so `duration` is added to it in the code."
*   A text keeps its lines. A description typed over two lines wrote
    `<description>Delivery from one program to another.` and
    `It numbers the segments.</description>`, and `describe` gave the two lines back. In
    YAML, a block `description: |` was shown as `|` and its lines two spaces in, and a block
    typed back was written under its key as before.
*   In the browser, in both themes, the scene's Actions said "9 items", its rows read
    "Reveal The message", "Spotlight Application and The message", "Move The message to 560,
    270", "Move The message to 560, 380", "Together", "Checkpoint segment-built" and three
    "Together"; the first `together` opened on its own three actions 54 milliseconds after
    the click in the light theme and 71 in the dark. Move up on the fourth action was said
    63 milliseconds after the click in both, and the file then held the two moves the other
    way round. The spotlight showed `application message` in Target, and 300ms in Duration
    was said 30 milliseconds after Enter in both, the file changed in that element only. The
    inspector stayed 288 pixels wide, with nothing wider inside it, and the console held no
    error and no warning.

**What it adds:** the compiler's module grew by 21,364 bytes, 8,092 with gzip, for the items
of a list, the reader of one element, the placing of an element typed and the formatting of
one element. The studio's script grew by 8,120 bytes, 2,227 with gzip, and its styles by
1,968 bytes, 200 with gzip. The module is built on this machine; its bytes differ from one
platform to another ([the note](2026-12-12-the-module-across-platforms.md)).

**What it does not cover:** a screen reader on the rows of a list; a drag of a row, which
does not exist; a list of more than a few dozen items, whose rows are not virtualized; a
short action of YAML over several lines with a comment inside, which stays refused.

## The figures

| Measure | Result |
|---|---|
| Lists typed as their element, checked by `xmllint` and against their YAML twin | 5 cases, 0 failures |
| Click on a `together` to its own list shown | 54 ms light, 71 ms dark |
| Move up to the status line | 63 ms light, 63 ms dark |
| Enter on a duration of the spotlight over three lines to the status line | 30 ms light, 30 ms dark |
| The compiler's module | +21,364 bytes, +8,092 with gzip |
| The studio's script | +8,120 bytes, +2,227 with gzip |
| The studio's styles | +1,968 bytes, +200 with gzip |

## How it was done

The script opened the studio in a context of each color scheme, opened "Advanced" where the
list waited, read the count of the view's appearances, chose Down the sender in the
storyboard, read the rows of Actions, opened the fifth row and timed until its own rows
showed, opened the fourth and pressed Move up while timing until the status line said it,
waited for the save and read the file, undid, opened the spotlight, read its Target, filled
Duration and pressed Enter while timing until the status line said it, waited for the save
and compared the file with the original where the three lines of the spotlight were replaced
by one. The sizes compare the files of `apps/cli/assets/studio/` with those of the commit
the branch started from, `8aa7c11`, with gzip at level 9. The pictures of the guide come
from a second script that opened the same states and saved the page and the inspector.

## What follows

[Change properties in the inspector](../guide/studio/change-properties-in-the-inspector.md),
[the studio](../reference/studio.md#a-list-of-parts),
[the compiler in the browser](../reference/compiler.md#an-operation) and
[the compiler](../architecture/compiler.md) state these results.
