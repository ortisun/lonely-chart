---
title: "Editing a presentation"
type: record
area: verification
date: 2026-12-12
---

# Editing a presentation

**Date:** 2026-12-12.

**What was run:** the tests of the branch `feature/edit-a-presentation`
(`packages/player/test/edit.test.ts`, `packages/player/test/browser.test.ts`, the unit
tests of `apps/cli/src/offline.rs` and `apps/cli/src/serve.rs`, and `apps/cli/tests/cli.rs`),
then the player of `lonely-chart serve` and the offline file of the OSI Model by hand.

**On what:** Google Chrome 158.0.8127.108 on macOS 26 (Darwin 25.6.0), the owner's laptop;
a copy of `examples/golden/osi-model/document.lcl` alone in a folder.

**The result: an edit of the title of scene 3 showed in the story at scene 3 and 1.5
seconds, paused, half a second after the last key, in `serve` and in the offline file. `serve`
wrote it to the file a second later, comments and the other bytes unchanged; the offline file
saved a copy that plays the edit. A copy is byte for byte the file `build --html` writes for
the same text. No violation of the content security policy was reported.**

**What it does not cover:** the browser's own dialog to save a file, which the test replaces
by a function with the same interface; the download of Firefox and Safari, tested only in a
simulated page; other browsers and phones; a screen reader.

## The figures

| What | Size | With gzip |
|---|---|---|
| The template `apps/cli/assets/offline-player.html` | 544,369 bytes (129,935 before) | |
| The offline file of the OSI Model, editable | 1,946,901 bytes | 636,547 bytes |
| The same, `--play-only` | 587,887 bytes | 170,371 bytes |
| The compiler's module, `lcl_wasm.wasm`, carried in base64 by the editable file | 1,007,932 bytes | 332,160 bytes |

| Check | Result |
|---|---|
| `edit.test.ts` and `browser.test.ts` | 18 tests passed, 7 of them in Chrome |
| A copy filled again with what it carries, against the bytes of `build --html` | Equal |
| A copy saved twice from a text holding `</script><script>alert(1)</script>` | Exactly the elements `lc-plan`, `lc-edit`, `lc-compiler` and the module script; the text inside `lc-edit` |
| A page whose script no longer has the hash of its policy | Refused: "no longer holds the script and the style sheet its policy allows" |
| `serve`, a document with an error | `422`, the player titled by the path, no plan, the source open; once `actions: []` was typed, the story "A draft" played and the file was saved |
| `serve`, the file changed on disk after the page read it | The banner of the conflict; **Take the file's version** loaded the file and played it |
| The offline file, leaving with changes not saved | The browser asked first |

## How it was done

*   **In the test.** `browser.test.ts` opens the offline file of the OSI Model from the disk
    in Chrome, with `showSaveFilePicker` replaced before the page loads by a function that
    records the name offered and the bytes written. It moves to the end of scene 2, presses
    E, changes the title of scene 3 through CodeMirror's view, and waits: the list of scenes
    reads "Down the sender, edited", the scene and time are those before the edit, the line
    of state reads "Not saved". It presses **Save a copy…**: the state reads "Saved to
    copy.html.", the name offered was `document.html`, and the page raised no exception and
    no violation. It writes the bytes into a new folder, opens them, and finds the edited
    title.
*   **By hand in `serve`.** `lonely-chart serve` on the folder; E on scene 3 at 1.5 seconds,
    ", layer by layer" typed after the title, then `grep -n "Down the sender"` on the file,
    which gave line 149 with the new title. An error typed, then undone with Command-Z. The
    file changed with `sed` while the page held an edit, to see the conflict. A second
    document, `draft.lcl`, with an action missing, opened from the list.
*   **By hand for the offline file.** The file served by `python3 -m http.server` on
    `127.0.0.1`, since the extension that drives Chrome does not open `file:` addresses; the
    hashes of its script and style sheet checked against its policy; an edit made, **Save a
    copy…** offered, and a navigation away stopped by the browser's question.

## What follows

[Edit a presentation](../guide/player/edit-a-presentation.md),
[Share a story as one file](../guide/player/share-a-story-as-one-file.md) and
[the player](../reference/player.md#the-editor-of-the-source) state these figures, and
[design 28](../architecture/designs/28-edit-a-presentation.md) records the build.
