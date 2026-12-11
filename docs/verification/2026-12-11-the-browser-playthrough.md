---
title: "The browser playthrough: the offline file of the OSI Model plays to its end and back in Google Chrome, measured by Chrome's layout, and found that the time slider did nothing"
type: record
area: verification
date: 2026-12-11
---

# The browser playthrough: the offline file of the OSI Model plays to its end and back in Google Chrome, measured by Chrome's layout, and found that the time slider did nothing

**Date:** 2026-12-11.

**What was run:** `packages/player/test/browser.test.ts`, on the branch
`feature/browser-playthrough`, with Google Chrome headless on the owner's Apple M3 Max
(macOS 26), driven over the Chrome DevTools Protocol by `packages/player/test/chrome.ts`, a
driver of about 200 lines on the WebSocket that Node carries, so no package was added.

**On what:** the offline file of the OSI Model, as `lonely-chart build --html` writes it from
`examples/golden/osi-model/document.lcl`, opened from the disk at 1280 by 800 pixels.

**The result: the file opens under its own policy with no request beyond itself and no
error, plays its six scenes to the end and back on Chrome's own animation frames, ends on
the canvas that a jump to the end draws, and returns to the canvas it opened with. Every
label fits its shape in Chrome's measure, and every text that is not dimmed reaches its
contrast, 203 texts in each theme. The first run found a fault of the player: the time
slider paused the story and left it where it was. It is corrected, with a test.**

**What it does not cover:** Firefox, Safari and a phone; the fonts of Linux and Windows,
which continuous integration checks on its own runner; a screen reader; the studio, which is
not built.

## What the test does

```mermaid
flowchart LR
    build["build --html<br/>the OSI Model"] --> file["document.html"]
    file --> chrome["Chrome headless,<br/>1280 × 800"]
    chrome --> policy["policy, requests,<br/>console"]
    chrome --> play["Play at 2×, then<br/>Reverse and Play"]
    chrome --> ends["the end of each<br/>scene, by its button<br/>and the slider"]
    ends --> labels["each label<br/>in its shape"]
    ends --> contrast["each text against<br/>what is behind it,<br/>light and dark"]
```

The diagram shows the five checks on the one file. The player's clock reads the time of each
animation frame times 5, so a story of 21.7 seconds plays in about 2.2 seconds at 2×; Chrome
still draws every frame.

| Check | What it found |
|---|---|
| Requests | One: the file itself |
| Errors and warnings in the console, exceptions | None |
| Forward at 2× | Scenes 1 to 6 in order, stopped at 5.2 of 5.2 seconds of scene 6 |
| Backward | Scenes 6 to 1 in order, stopped at 0 of scene 1 |
| The end, played and jumped to | The same canvas, element for element |
| The start, after coming back | The canvas the page opened with |
| Longest time between two frames while playing | 16.8 milliseconds |
| Widest label, against its shape | 73.1 percent: "Application: HTTP, DNS, TLS" in scene 6 |
| Width of a letter in the system font | 0.44 to 0.48 of the font size, against the 0.56 the renderer assumes |
| Lowest contrast of a text of the page | 6.05:1 in light (**Play**), 7.15:1 in dark (the scene counter) |
| Lowest contrast of a label of the canvas | 14.71:1 in light, 11.85:1 in dark |
| Lowest contrast of a dimmed label | 2.16:1 in light ("covers", at half opacity), 2.95:1 in dark |

The whole file takes about 5 seconds, Chrome's start included.

## The fault it found

The time slider's handler paused the player and then read the slider. Pausing draws the
controls, and drawing writes the time of the story into the slider, so the handler read the
old time back. Dragging the slider paused the story and left it where it was. jsdom has the
same behavior, but no test dragged the slider. The handler now reads the value first, and
`player.test.ts` drags the slider paused and playing; it failed before the correction, at
0 milliseconds instead of 2000.

## The test fails when it should

Three faults were made on purpose, one at a time, and each was put back:

| Fault | What failed |
|---|---|
| The renderer assumes letters 0.4 of their size wide instead of 0.56 | The labels: "tcp-ip-application" 3 units past its shape in scene 6 |
| The muted text of the light theme is `#a0a6b0` | The light contrast: the scene counter and the panel's headings in every scene |
| A wrong hash for the style sheet in the file's policy | The policy: Chrome's report that it refused the inline style, and the dark contrast of the unstyled page |

## Two observations for the owner

1.  **Dimmed labels are below 4.5:1.** The context behind a spotlight is drawn at half
    opacity, and its labels then reach 2.16:1 in the light theme. WCAG 2.2 gives no exception
    for text dimmed on purpose. The test leaves dimmed labels out and says so; raising the
    opacity of dimmed nodes, or dimming the shape and not its label, would make them pass.
    This is a choice of design 2.
2.  **A scene has no title in LCL 1.0,** so the player names a scene after its identifier:
    the last scene of the OSI Model reads "What tcp ip implements". A `title` key on a scene
    would let it read "What TCP/IP implements". The shape of the language is the owner's.
